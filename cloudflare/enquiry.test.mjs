import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

const sessions = [];
let rejectedRecipient;

const socketModule = 'data:text/javascript,' + encodeURIComponent(
  'export const smtp = {}; export function connect() { return smtp.connect(); }',
);
const { smtp } = await import(socketModule);
smtp.connect = connect;
const sockets = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'cloudflare:sockets') {
      return { url: socketModule, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

function connect() {
  const session = { recipients: [], data: '' };
  sessions.push(session);
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let respond;
  let receivingData = false;
  const readable = new ReadableStream({
    start(controller) {
      respond = (line) => controller.enqueue(encoder.encode(line + '\r\n'));
      respond('220 Mock SMTP');
    },
  });
  const writable = new WritableStream({
    write(chunk) {
      const line = decoder.decode(chunk);
      if (receivingData) {
        session.data += line;
        if (session.data.endsWith('\r\n.\r\n')) respond('250 Accepted');
      } else if (line.startsWith('RCPT TO:')) {
        const recipient = /<([^>]+)>/.exec(line)[1];
        session.recipients.push(recipient);
        respond(recipient === rejectedRecipient ? '550 Rejected' : '250 Recipient OK');
      } else if (line.startsWith('AUTH PLAIN ')) {
        respond('235 Authenticated');
      } else if (line === 'DATA\r\n') {
        receivingData = true;
        respond('354 Send content');
      } else {
        respond('250 OK');
      }
    },
  });
  return { opened: Promise.resolve(), readable, writable, close: async () => {} };
}

const { default: worker } = await import('./enquiry.mjs');
sockets.deregister();

const origin = 'https://rcx-website.vercel.app';
const resume = Buffer.from('%PDF-1.7\nSynthetic test résumé.\n%%EOF\n');

function testEnvironment() {
  const objects = new Map();
  return {
    objects,
    ALLOWED_ORIGINS: origin,
    RCX_GMAIL_APP_PASSWORD: 'fake-password',
    RESUME_BUCKET_NAME: 'rcx-resumes',
    SUBMISSION_LIMIT: { limit: async () => ({ success: true }) },
    RESUMES: {
      head: async (key) => objects.get(key),
      async put(key, value, options) {
        const previous = objects.get(key);
        const onlyIf = options.onlyIf;
        if (onlyIf.get('If-None-Match') === '*' && previous) return null;
        if (onlyIf.has('If-Match') && onlyIf.get('If-Match') !== previous?.httpEtag) return null;
        const object = { value, customMetadata: options.customMetadata, httpEtag: crypto.randomUUID() };
        objects.set(key, object);
        return object;
      },
    },
  };
}

function submit(enquiry, env, id = crypto.randomUUID()) {
  const form = new FormData();
  for (const [key, value] of Object.entries({
    enquiry_type: enquiry, name: 'QA only', email: 'visitor@example.com',
    phone: '0000000000', message: 'Synthetic enquiry', submission_id: id,
  })) form.set(key, value);
  if (enquiry === 'Job Enquiry') form.set('attachment', new Blob([resume]), 'test.pdf');
  return worker.fetch(new Request('https://worker.example/api/enquiry', {
    method: 'POST', headers: { Origin: origin }, body: form,
  }), env);
}

const kent = 'kent.c@rcxgroup.com';
const thanuja = 'thanuja@rcxgroup.com';
const rcx = 'rcxgroup.rhombus@gmail.com';

for (const [enquiry, to, ...cc] of [
  ['General Enquiry', kent, rcx],
  ['Brand or Business Partnership', kent, rcx],
  ['Job Enquiry', thanuja, kent, rcx],
  ['Community Hiring Programme', thanuja, kent, rcx],
  ['Media or Press Enquiry', kent, rcx],
]) {
  test(`${enquiry} delivers to all To and CC mailboxes`, async () => {
    const env = testEnvironment();
    assert.equal((await submit(enquiry, env)).status, 200);
    const { recipients, data } = sessions.at(-1);
    assert.deepEqual(recipients, [to, ...cc]);
    const headers = data.split('\r\n\r\n')[0].split('\r\n');
    assert.ok(headers.includes(`To: ${to}`));
    assert.ok(headers.includes(`Cc: ${cc.join(', ')}`));
    assert.ok(headers.includes(`From: RCX Website <${rcx}>`));
    assert.ok(headers.includes('Reply-To: visitor@example.com'));
    assert.ok(data.includes('Content-Type: text/html; charset=UTF-8'));
    if (enquiry === 'Job Enquiry') {
      assert.ok(data.includes('Content-Disposition: attachment;'));
      assert.ok(data.includes(resume.toString('base64')));
      const copies = [...env.objects].filter(([key]) => key.startsWith('job-enquiries/'));
      assert.equal(copies.length, 1);
      assert.deepEqual(Buffer.from(copies[0][1].value), resume);
    }
  });
}

test('a rejected CC address aborts SMTP before any message is sent and the form can retry', async (t) => {
  t.mock.method(console, 'error', () => {});
  const env = testEnvironment();
  const id = crypto.randomUUID();
  rejectedRecipient = rcx;
  try {
    assert.equal((await submit('Job Enquiry', env, id)).status, 502);
    assert.equal(sessions.at(-1).data, '');
  } finally {
    rejectedRecipient = undefined;
  }
  assert.equal((await submit('Job Enquiry', env, id)).status, 200);
  assert.deepEqual(sessions.at(-1).recipients, [thanuja, kent, rcx]);
  const attempts = sessions.length;
  assert.equal((await submit('Job Enquiry', env, id)).status, 200);
  assert.equal(sessions.length, attempts);
  assert.equal([...env.objects.keys()].filter((key) => key.startsWith('job-enquiries/')).length, 1);
});
