"""Shared enquiry form for Contact Us and Join Us."""
from html import escape
from os import environ
from urllib.parse import urlsplit

OPTIONS = ("General Enquiry", "Brand or Business Partnership", "Job Enquiry", "Community Hiring Programme", "Media or Press Enquiry")
SUCCESS = "Thank you for reaching out. We have received your enquiry. The relevant RCX team will get back to you soon."


def enquiry_action(production=False):
    endpoint = environ.get("RCX_ENQUIRY_ENDPOINT", "").strip()
    if not endpoint and not production:
        return "/api/enquiry"
    url = urlsplit(endpoint)
    local = url.scheme == "http" and url.hostname in ("localhost", "127.0.0.1")
    if (
        not url.hostname or url.path != "/api/enquiry" or url.username or url.password
        or url.query or url.fragment or not (url.scheme == "https" or (local and not production))
    ):
        raise ValueError("Set RCX_ENQUIRY_ENDPOINT to the deployed Worker HTTPS URL ending in /api/enquiry.")
    return endpoint


def enquiry_section(prefix, default=""):
    options = '<option value="">Select an enquiry type</option>' + ''.join(
        f'<option value="{escape(value, quote=True)}"' + (' selected' if value == default else '') + f'>{escape(value)}</option>'
        for value in OPTIONS)
    attachment_visible = default == 'Job Enquiry'
    attachment_state = ' required' if attachment_visible else ' disabled'
    attachment_hidden = '' if attachment_visible else ' hidden'
    def field(name, label, kind='text', autocomplete='', wide=False):
        ident = f'{prefix}-{name}'
        attrs = f'id="{ident}" name="{name}" required aria-describedby="{ident}-error"'
        if autocomplete:
            attrs += f' autocomplete="{autocomplete}"'
        control = f'<textarea {attrs} rows="5"></textarea>' if kind == 'textarea' else f'<input type="{kind}" {attrs}>'
        return (f'<div class="rcx-field{" rcx-field--wide" if wide else ""}"><label for="{ident}">{label} <span aria-hidden="true">*</span></label>'
                f'{control}<p class="rcx-field__error" id="{ident}-error" hidden></p></div>')
    fields = (field('name', 'Name', autocomplete='name') + field('email', 'Email', 'email', 'email')
              + field('phone', 'Contact Number', 'tel', 'tel')
              + f'<div class="rcx-field"><label for="{prefix}-enquiry">Enquiry Type <span aria-hidden="true">*</span></label>'
                f'<select id="{prefix}-enquiry" name="enquiry_type" required aria-describedby="{prefix}-enquiry-error">{options}</select>'
                f'<p class="rcx-field__error" id="{prefix}-enquiry-error" hidden></p></div>'
              + field('message', 'Message', 'textarea', wide=True)
              + f'<div class="rcx-field rcx-field--wide rcx-field--attachment" data-attachment-field{attachment_hidden}>'
                f'<label for="{prefix}-attachment">Attach Resume <span aria-hidden="true">*</span></label>'
                f'<input id="{prefix}-attachment" type="file" name="attachment" accept=".pdf,.doc,.docx"{attachment_state} '
                f'aria-describedby="{prefix}-attachment-help {prefix}-attachment-error">'
                f'<p class="rcx-field__help" id="{prefix}-attachment-help">Accepted formats: PDF, DOC or DOCX. Maximum size: 5 MB.</p>'
                f'<p class="rcx-field__error" id="{prefix}-attachment-error" hidden></p></div>')
    return (f'<section class="rcx-enquiry" id="{ "apply" if prefix == "careers" else "contact" }" aria-labelledby="{prefix}-heading">'
            '<div class="rcx-enquiry__inner"><div class="rcx-enquiry__intro">'
            '<p class="rcx-enquiry__eyebrow">GET IN TOUCH</p>'
            f'<h2 id="{prefix}-heading">Let’s Build Something <em>Great Together</em></h2>'
            '<p class="rcx-enquiry__description">Whether you want to explore a partnership, build a career, connect with our community hiring programme or simply ask a question, we would love to hear from you.</p>'
            '<div class="rcx-enquiry__contacts"><div><span>Telephone</span><a href="tel:+60358820108">+603 5882 0108</a></div>'
            '<div><span>Email</span><a href="mailto:info@rcxgroup.com">info@rcxgroup.com</a></div></div></div>'
            '<div class="rcx-form-panel"><p class="rcx-form-panel__required">Fields marked * are required.</p>'
            f'<form class="rcx-form" action="{escape(enquiry_action(), quote=True)}" method="POST" enctype="multipart/form-data" aria-labelledby="{prefix}-heading" data-success="{SUCCESS}">'
            '<input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" hidden>'
            f'<div class="rcx-form__grid">{fields}</div><button class="rcx-form__submit" type="submit"><span>Send Enquiry</span>'
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button>'
            '<p class="rcx-form__status" role="status" aria-live="polite" aria-atomic="true" hidden></p>'
            '<p class="rcx-form__recovery" hidden>Need help? <a href="mailto:info@rcxgroup.com">Email our team</a>.</p>'
            '</form></div></div></section>')
