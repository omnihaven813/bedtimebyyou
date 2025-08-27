import sgMail from "@sendgrid/mail";

const FROM_EMAIL = process.env.FROM_EMAIL;
const FROM_NAME  = process.env.FROM_NAME || "Bedtime By You";
const REPLY_TO   = process.env.REPLY_TO_EMAIL || FROM_EMAIL;

export function initEmail() {
  if (!process.env.SENDGRID_API_KEY) {
    console.warn("WARN: SENDGRID_API_KEY missing; emails will be NO-OP.");
    return;
  }
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

export async function sendEmail({ to, subject, html, text }) {
  if (!process.env.SENDGRID_API_KEY) return;
  const msg = {
    to,
    from: { email: FROM_EMAIL, name: FROM_NAME },
    replyTo: REPLY_TO,
    subject,
    html,
    text: text || stripHtml(html),
    mailSettings: { sandboxMode: { enable: false } }
  };
  try {
    await sgMail.send(msg);
  } catch (err) {
    console.error("SendGrid error:", err?.response?.body || err);
  }
}

function stripHtml(s = "") {
  return s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}