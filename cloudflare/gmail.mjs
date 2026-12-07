import { connect } from 'cloudflare:sockets';
import { Buffer } from 'node:buffer';

const SENDER = 'rcxgroup.rhombus@gmail.com';
const CRLF = '\r\n';

function base64Lines(value) {
  const encoded = Buffer.from(value).toString('base64');
  return encoded.replace(/.{76}(?=.)/g, '$&\r\n');
}

function encodeAttachment(bytes) {
  const source = Buffer.from(Buffer.from(bytes).toString('base64'), 'latin1');
  const lineBreaks = Math.floor((source.length - 1) / 76);
  const output = Buffer.allocUnsafe(source.length + 2 * lineBreaks);
  for (let line = 0; line < lineBreaks; line++) {
    const sourceOffset = line * 76;
    const outputOffset = line * 78;
    source.copy(output, outputOffset, sourceOffset, sourceOffset + 76);
    output[outputOffset + 76] = 13;
    output[outputOffset + 77] = 10;
  }
  source.copy(output, lineBreaks * 78, lineBreaks * 76);
  return output;
}

function attachmentHeaders(resume) {
  const encoded = encodeURIComponent(resume.name.toWellFormed()).replace(/[!'()*]/g, (char) => {
    return '%' + char.charCodeAt(0).toString(16).toUpperCase();
  });
  const parts = encoded.match(/(?:%[0-9A-F]{2}|[^%]){1,20}/g);
  const filename = parts.map((part, index) => {
    return ` filename*${index}*=${index === 0 ? "UTF-8''" : ''}${part}`;
  }).join(';' + CRLF);
  return [
    `Content-Type: ${resume.contentType}`,
    'Content-Transfer-Encoding: base64',
    'Content-Disposition: attachment;',
    filename,
    '',
  ];
}

function mimeTextPart(type, content) {
  return [`Content-Type: text/${type}; charset=UTF-8`, 'Content-Transfer-Encoding: base64', '', base64Lines(content)];
}

function formatEmail({ to, cc, replyTo, enquiry, text, html, resume, fingerprint }) {
  const headers = [
    `From: RCX Website <${SENDER}>`,
    `To: ${to}`,
    `Cc: ${cc.join(', ')}`,
    `Reply-To: ${replyTo}`,
    `Subject: RCX website: ${enquiry}`,
    `Date: ${new Date().toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <rcx-${fingerprint}@gmail.com>`,
    'MIME-Version: 1.0',
  ];
  const alternative = `rcx-alt-${crypto.randomUUID()}`;
  const body = [
    `Content-Type: multipart/alternative; boundary="${alternative}"`,
    '',
    `--${alternative}`,
    ...mimeTextPart('plain', text),
    `--${alternative}`,
    ...mimeTextPart('html', html),
    `--${alternative}--`,
  ];
  if (!resume) return [Buffer.from([...headers, ...body, '.', ''].join(CRLF))];

  const boundary = `rcx-${crypto.randomUUID()}`;
  const start = [
    ...headers,
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    ...body,
    `--${boundary}`,
    ...attachmentHeaders(resume),
    '',
  ].join(CRLF);
  return [
    Buffer.from(start),
    encodeAttachment(resume.bytes),
    Buffer.from(`\r\n--${boundary}--\r\n.\r\n`),
  ];
}

class SmtpError extends Error {
  constructor(command, responseCode) {
    super('Gmail SMTP request failed');
    this.command = command;
    this.responseCode = responseCode;
  }
}

export async function sendEnquiryEmail(message) {
  const socket = connect({ hostname: 'smtp.gmail.com', port: 465 }, { secureTransport: 'on' });
  const reader = socket.readable.getReader();
  const writer = socket.writable.getWriter();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let pending = '';
  let command = 'CONNECT';

  async function expect(...codes) {
    while (true) {
      const end = pending.indexOf(CRLF);
      if (end !== -1) {
        const line = /^(\d{3})([ -]|$)/.exec(pending.slice(0, end));
        pending = pending.slice(end + CRLF.length);
        if (!line) throw new SmtpError(command);
        const code = Number(line[1]);
        if (!codes.includes(code)) throw new SmtpError(command, code);
        if (line[2] !== '-') return;
        continue;
      }
      const { done, value } = await reader.read();
      if (done || pending.length > 32768) throw new SmtpError(command);
      pending += decoder.decode(value, { stream: true });
    }
  }

  async function send(stage, line, ...codes) {
    command = stage;
    await writer.write(encoder.encode(line + CRLF));
    await expect(...codes);
  }

  async function deliver() {
    await socket.opened;
    await expect(220);
    await send('EHLO', 'EHLO rcxgroup.com', 250);
    const auth = Buffer.from(`\0${SENDER}\0${message.appPassword}`).toString('base64');
    await send('AUTH', `AUTH PLAIN ${auth}`, 235);
    await send('MAIL', `MAIL FROM:<${SENDER}>`, 250);
    for (const recipient of [message.to, ...message.cc]) {
      await send('RCPT', `RCPT TO:<${recipient}>`, 250, 251);
    }
    await send('DATA command', 'DATA', 354);
    command = 'DATA';
    for (const chunk of formatEmail(message)) await writer.write(chunk);
    await expect(250);
  }

  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new SmtpError(command)), 15000);
    });
    await Promise.race([deliver(), timeout]);
  } catch (error) {
    if (error instanceof SmtpError) throw error;
    throw new SmtpError(command);
  } finally {
    clearTimeout(timer);
    void socket.close().catch(() => {});
  }
}
