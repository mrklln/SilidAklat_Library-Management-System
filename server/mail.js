const BREVO_API_URL = process.env.BREVO_API_URL || "https://api.brevo.com/v3/smtp/email";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isEmailConfigured() {
  return Boolean(process.env.BREVO_API_KEY && process.env.MAIL_FROM);
}

export async function sendPasswordResetEmail({ to, name, link, expiresMinutes = 30 }) {
  if (!isEmailConfigured()) {
    throw new Error("Email provider is not configured.");
  }

  const senderName = process.env.MAIL_FROM_NAME || "Library Management System";
  const safeName = escapeHtml(name || to);
  const safeLink = escapeHtml(link);

  const response = await fetch(BREVO_API_URL, {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: senderName, email: process.env.MAIL_FROM },
      to: [{ email: to, name: name || to }],
      subject: "Reset your Library password",
      htmlContent: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1e293b;">
          <h2 style="color: #0f172a;">Reset your password</h2>
          <p>Hi ${safeName},</p>
          <p>We received a request to reset the password for your Library Management System account.</p>
          <p style="margin: 28px 0;">
            <a href="${safeLink}" style="background: #1e293b; color: #ffffff; padding: 12px 22px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              Reset password
            </a>
          </p>
          <p>This link expires in ${expiresMinutes} minutes and can only be used once.</p>
          <p>If you did not request this, you can safely ignore this email.</p>
          <p style="color: #64748b; font-size: 13px; word-break: break-all;">If the button does not work, copy this link into your browser:<br />${safeLink}</p>
        </div>
      `,
      textContent: [
        `Hi ${name || to},`,
        "",
        "We received a request to reset the password for your Library Management System account.",
        "",
        `Reset your password: ${link}`,
        "",
        `This link expires in ${expiresMinutes} minutes and can only be used once.`,
        "If you did not request this, you can safely ignore this email.",
      ].join("\n"),
    }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Email provider returned ${response.status}: ${detail.slice(0, 500)}`);
  }
}
