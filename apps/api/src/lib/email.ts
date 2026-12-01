import { Resend } from "resend";
import { env, isTest } from "../config/env";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/**
 * Send a transactional email. Without RESEND_API_KEY (local dev), the message
 * is printed to the console so links can still be clicked.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  if (!resend) {
    if (!isTest) {
      console.info(`\n[email] To: ${message.to}\n[email] ${message.subject}\n${message.text}\n`);
    }
    return;
  }
  const { error } = await resend.emails.send({ from: env.EMAIL_FROM, ...message });
  if (error) throw new Error(`Resend: ${error.message}`);
}

// ─────────────────────────────── Templates ───────────────────────────────

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

function layout({ heading, body, cta, url, footer }: Record<string, string>) {
  return `<!doctype html>
<html><body style="margin:0;background:#0b0b12;font-family:Arial,Helvetica,sans-serif;color:#e5e5ef">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px">
    <tr><td align="center">
      <table role="presentation" width="100%" style="max-width:480px;background:#16161f;border-radius:12px;padding:32px">
        <tr><td>
          <p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#fff">🍿 RateFlix</p>
          <h1 style="margin:0 0 12px;font-size:22px;color:#fff">${heading}</h1>
          <p style="margin:0 0 24px;line-height:1.6">${body}</p>
          <a href="${url}" style="display:inline-block;background:#7c5cff;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold">${cta}</a>
          <p style="margin:24px 0 0;font-size:12px;color:#9a9ab0;line-height:1.6">${footer}<br>Or paste this link into your browser:<br><span style="word-break:break-all">${url}</span></p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

export function verifyEmailMessage(to: string, name: string, url: string): EmailMessage {
  return {
    to,
    subject: "Confirm your RateFlix email",
    text: `Hi ${name}, confirm your email for RateFlix: ${url}\n\nThis link expires in 24 hours.`,
    html: layout({
      heading: `Welcome, ${escapeHtml(name)}!`,
      body: "Confirm your email address to finish setting up your RateFlix account.",
      cta: "Confirm email",
      url,
      footer: "This link expires in 24 hours. If you didn't sign up, you can ignore this email.",
    }),
  };
}

export function resetPasswordMessage(to: string, name: string, url: string): EmailMessage {
  return {
    to,
    subject: "Reset your RateFlix password",
    text: `Hi ${name}, reset your RateFlix password: ${url}\n\nThis link expires in 1 hour. If you didn't ask for this, ignore this email.`,
    html: layout({
      heading: "Reset your password",
      body: `Hi ${escapeHtml(name)}, we got a request to reset your password. The button below lets you choose a new one.`,
      cta: "Choose a new password",
      url,
      footer:
        "This link expires in 1 hour. If you didn't ask for a reset, ignore this email — your password won't change.",
    }),
  };
}
