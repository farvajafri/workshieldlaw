import 'server-only';
import { absoluteUrl } from './config';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export type EmailContent = { subject: string; heading: string; body?: string | null; href: string; cta?: string };

export function renderEmail({ heading, body, href, cta = 'Open LexBridge' }: EmailContent) {
  const link = absoluteUrl(href);
  const settings = absoluteUrl('/profile#notifications');
  const paragraphs = (body ?? '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="margin:0 0 12px;font-size:15px;line-height:22px;color:#334155">${esc(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
  const html = `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px">
<tr><td style="padding:0 4px 16px;font-size:16px;font-weight:600;color:#0f172a">LexBridge</td></tr>
<tr><td style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:28px">
<h1 style="margin:0 0 12px;font-size:19px;line-height:26px;color:#0f172a">${esc(heading)}</h1>
${paragraphs}
<a href="${esc(link)}" style="display:inline-block;margin-top:8px;background:#4f46e5;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:10px 18px;border-radius:8px">${esc(cta)}</a>
</td></tr>
<tr><td style="padding:16px 4px;font-size:12px;line-height:18px;color:#94a3b8">You are getting this because you have a LexBridge account. <a href="${esc(settings)}" style="color:#64748b">Email settings</a></td></tr>
</table></td></tr></table></body></html>`;
  const text = [heading, body ?? '', `${cta}: ${link}`, '', `Email settings: ${settings}`].filter((l) => l !== null).join('\n\n');
  return { html, text };
}

/** Sends through Resend. Throws on failure so the caller can record and retry. */
export async function sendEmail(to: string, content: EmailContent, idempotencyKey: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) throw new Error('Email is not configured');
  const { html, text } = renderEmail(content);
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ from, to: [to], subject: content.subject, html, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}: ${(await res.text()).slice(0, 300)}`);
}
