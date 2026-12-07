const INTRO = 'A new enquiry was submitted through the RCX Group website.';
const LINK_STYLE = 'color:#2044bd;text-decoration:underline;';

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function formatEnquiryBody({ name, email, phone, enquiry, message, storedResume }) {
  const addressSeparator = email.lastIndexOf('@');
  const mailto = `mailto:${encodeURIComponent(email.slice(0, addressSeparator))}${email.slice(addressSeparator)}`;
  const normalizedPhone = phone.replace(/[\r\n]+/g, ' ');
  const phoneNumber = normalizedPhone.replace(/[ ().-]/g, '');
  const rows = [
    { label: 'Name', value: name.replace(/[\r\n]+/g, ' ') },
    { label: 'Email', value: email, href: mailto },
    { label: 'Phone', value: normalizedPhone, href: /^\+?\d{3,}$/.test(phoneNumber) ? `tel:${phoneNumber}` : null },
    { label: 'Enquiry type', value: enquiry },
    { label: 'Message', value: message },
  ];
  if (storedResume) {
    rows.push(
      { label: 'Résumé', value: storedResume.name },
      { label: 'Private R2 bucket', value: storedResume.bucket },
      { label: 'Object key', value: storedResume.key },
    );
  }

  const text = ['Hello,', INTRO, ...rows.map(({ label, value }) => `${label}:\n${value}`), 'RCX Group website'].join('\n\n');
  const fields = rows.map(({ label, value, href }) => {
    const content = escapeHtml(value).replace(/\r\n|\r|\n/g, '<br>');
    const valueHtml = href ? `<a href="${escapeHtml(href)}" style="${LINK_STYLE}">${content}</a>` : content;
    return `
      <div style="margin:0 0 18px;">
        <div style="margin:0 0 4px;color:#2844b8;font-size:13px;font-weight:700;">${label}</div>
        <div style="overflow-wrap:anywhere;word-wrap:break-word;">${valueHtml}</div>
      </div>`;
  }).join('');
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f6f8;color:#20242b;font-family:Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f6f8;">
  <tr><td align="center" style="padding:28px 16px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;table-layout:fixed;">
      <tr><td align="left" style="padding:22px 24px 8px;background:#ffffff;border:1px solid #dfe2e8;border-radius:8px;font-size:16px;line-height:1.5;">
        <p style="margin:0 0 8px;">Hello,</p>
        <p style="margin:0 0 22px;">${INTRO}</p>
        ${fields}
      </td></tr>
      <tr><td align="center" style="padding:12px 0 0;font-size:13px;line-height:1.5;">
        <a href="https://rcx-website.vercel.app/" style="color:#505866;text-decoration:underline;">RCX Group website</a>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
  return { text, html };
}
