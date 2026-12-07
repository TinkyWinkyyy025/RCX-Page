import { sendEnquiryEmail } from './gmail.mjs';
import { formatEnquiryBody } from './enquiry-email.mjs';

const KENT_EMAIL = 'kent.c@rcxgroup.com';
const RCX_INBOX = 'rcxgroup.rhombus@gmail.com';
const BUSINESS_ROUTE = { to: KENT_EMAIL, cc: [RCX_INBOX] };
const HIRING_ROUTE = { to: 'thanuja@rcxgroup.com', cc: [KENT_EMAIL, RCX_INBOX] };
const ROUTES = new Map([
  ['General Enquiry', BUSINESS_ROUTE],
  ['Brand or Business Partnership', BUSINESS_ROUTE],
  ['Job Enquiry', HIRING_ROUTE],
  ['Community Hiring Programme', HIRING_ROUTE],
  ['Media or Press Enquiry', BUSINESS_ROUTE],
]);
const RESUME_TYPES = {
  pdf: { prefix: [0x25, 0x50, 0x44, 0x46, 0x2d], contentType: 'application/pdf' },
  doc: { prefix: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], contentType: 'application/msword' },
  docx: {
    prefix: [0x50, 0x4b, 0x03, 0x04],
    contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  },
};
const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_RESUME_BYTES + 64 * 1024;
const EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const DELIVERY_LEASE_MS = 120000;

function writeDeliveryState(bucket, key, state, previous) {
  const onlyIf = previous
    ? new Headers({ 'If-Match': previous.httpEtag })
    : new Headers({ 'If-None-Match': '*' });
  return bucket.put(key, crypto.randomUUID(), { onlyIf, customMetadata: { state } });
}

class InvalidSubmission extends Error {
  constructor(status) {
    super('Invalid enquiry submission');
    this.status = status;
  }
}

async function readForm(request) {
  const contentType = request.headers.get('Content-Type') ?? '';
  if (!/^multipart\/form-data\s*;/i.test(contentType) || !request.body) {
    throw new InvalidSubmission(415);
  }
  if (Number(request.headers.get('Content-Length')) > MAX_REQUEST_BYTES) {
    throw new InvalidSubmission(413);
  }
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_REQUEST_BYTES) {
        await reader.cancel().catch(() => {});
        throw new InvalidSubmission(413);
      }
      chunks.push(value);
    }
    return await new Response(new Blob(chunks), {
      headers: { 'Content-Type': contentType },
    }).formData();
  } catch (error) {
    if (error instanceof InvalidSubmission) throw error;
    throw new InvalidSubmission(400);
  } finally {
    reader.releaseLock();
  }
}

function textField(form, name, maxLength) {
  const values = form.getAll(name);
  const value = typeof values[0] === 'string' ? values[0].trim() : '';
  if (values.length !== 1 || !value || value.length > maxLength) throw new InvalidSubmission(400);
  return value;
}

async function readResume(form, enquiry) {
  const files = form.getAll('attachment');
  if (enquiry !== 'Job Enquiry' && files.length === 0) return null;

  const file = files[0];
  if (enquiry !== 'Job Enquiry' || files.length !== 1 || typeof file === 'string' || !file.size) {
    throw new InvalidSubmission(400);
  }
  if (file.size > MAX_RESUME_BYTES) throw new InvalidSubmission(413);

  const extension = /\.(pdf|doc|docx)$/i.exec(file.name)?.[1].toLowerCase();
  if (!extension) throw new InvalidSubmission(400);
  const { prefix, contentType } = RESUME_TYPES[extension];
  const header = new Uint8Array(await file.slice(0, prefix.length).arrayBuffer());
  if (!prefix.every((byte, index) => header[index] === byte)) throw new InvalidSubmission(400);
  return {
    extension,
    contentType,
    name: file.name.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 200),
    bytes: await file.arrayBuffer(),
  };
}

async function sha256(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowedOrigins = (env.ALLOWED_ORIGINS ?? '').split(',').map((value) => value.trim());
    const headers = { 'Cache-Control': 'no-store', Vary: 'Origin' };
    const respond = (status) => Response.json({ success: status === 200 }, { status, headers });

    if (new URL(request.url).pathname !== '/api/enquiry') return respond(404);
    if (!origin || !allowedOrigins.includes(origin)) return respond(403);
    headers['Access-Control-Allow-Origin'] = origin;
    if (request.method !== 'POST') {
      headers.Allow = 'POST';
      return respond(405);
    }

    let stage = 'rate limit';
    try {
      const rate = await env.SUBMISSION_LIMIT.limit({
        key: request.headers.get('CF-Connecting-IP') ?? 'unknown',
      });
      if (!rate.success) {
        headers['Retry-After'] = '60';
        return respond(429);
      }

      stage = 'read form';
      const form = await readForm(request);
      if (form.get('botcheck')) return respond(400);
      const enquiry = textField(form, 'enquiry_type', 80);
      const route = ROUTES.get(enquiry);
      if (!route) return respond(400);
      const name = textField(form, 'name', 200);
      const email = textField(form, 'email', 254);
      if (!EMAIL.test(email)) return respond(400);
      const phone = textField(form, 'phone', 80);
      const message = textField(form, 'message', 8000);
      const resume = await readResume(form, enquiry);
      const appPassword = env.RCX_GMAIL_APP_PASSWORD?.replace(/\s/g, '');
      if (!appPassword) return respond(503);

      const requestedId = form.get('submission_id');
      const id = typeof requestedId === 'string' && UUID.test(requestedId) ? requestedId : crypto.randomUUID();
      const fileHash = resume ? await sha256(resume.bytes) : null;
      const fingerprint = await sha256(new TextEncoder().encode(
        JSON.stringify([id, enquiry, name, email, phone, message, resume?.name, fileHash])
      ));
      stage = 'claim notification';
      const deliveryKey = `delivery-state/gmail/${fingerprint}`;
      const previous = await env.RESUMES.head(deliveryKey);
      if (previous?.customMetadata?.state === 'sent') return respond(200);
      if (previous?.customMetadata?.state === 'sending' && Date.now() - previous.uploaded.getTime() < DELIVERY_LEASE_MS) {
        return respond(409);
      }
      const claim = await writeDeliveryState(env.RESUMES, deliveryKey, 'sending', previous);
      if (!claim) return respond(409);

      try {
        let storedResume;
        if (resume) {
          stage = 'store résumé';
          const key = `job-enquiries/${fingerprint}.${resume.extension}`;
          await env.RESUMES.put(key, resume.bytes, {
            onlyIf: new Headers({ 'If-None-Match': '*' }),
            httpMetadata: { contentType: resume.contentType, contentDisposition: 'attachment' },
          });
          storedResume = { name: resume.name, bucket: env.RESUME_BUCKET_NAME, key };
        }

        const body = formatEnquiryBody({ name, email, phone, enquiry, message, storedResume });
        stage = 'send Gmail notification';
        await sendEnquiryEmail({
          appPassword, ...route, replyTo: email, enquiry, ...body, resume, fingerprint,
        });
      } catch (error) {
        // A lost connection during DATA can mean Gmail already accepted the message.
        // Keep the lease in that case so an immediate retry won't send it again.
        if (stage !== 'send Gmail notification' || error.command !== 'DATA' || error.responseCode) {
          await writeDeliveryState(env.RESUMES, deliveryKey, 'failed', claim);
        }
        throw error;
      }

      stage = 'record Gmail delivery';
      // Gmail has already accepted the message. Return success even if this write
      // fails, so the form doesn't prompt the visitor to send it again.
      await writeDeliveryState(env.RESUMES, deliveryKey, 'sent', claim).catch(() => {
        console.error('RCX enquiry could not record accepted Gmail delivery');
      });
      return respond(200);
    } catch (error) {
      if (error instanceof InvalidSubmission) return respond(error.status);
      console.error('RCX enquiry failed', stage, Number.isInteger(error.responseCode) ? error.responseCode : undefined);
      return respond(502);
    }
  },
};
