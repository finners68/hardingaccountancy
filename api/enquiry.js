/**
 * Enquiry endpoint: POST /api/enquiry
 *
 * Written as a Vercel serverless function (Node 18+). It validates the submission on the
 * server, applies basic spam protection and emails the enquiry through Resend
 * (https://resend.com). Secrets live only in environment variables:
 *
 *   RESEND_API_KEY      API key for Resend
 *   ENQUIRY_TO_EMAIL    Address that receives enquiries (the confirmed business email)
 *   ENQUIRY_FROM_EMAIL  Verified sender, e.g. "Harding website <website@your-domain>"
 *
 * To use a different provider (Postmark, SendGrid, SMTP), replace sendEmail() only.
 */

const LIMITS = { name: 120, email: 200, phone: 40, business: 160, service: 80, message: 3000 };
const SERVICES = new Set([
  "",
  "Accounts preparation",
  "Bookkeeping",
  "Tax returns and planning",
  "VAT support",
  "Payroll",
  "Business advice and consulting",
  "Something else",
]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[0-9+()\-\s]{7,20}$/;
const MIN_FILL_MS = 3000; // submissions faster than this are almost certainly automated

function clean(value) {
  return typeof value === "string" ? value.replace(/\r\n?/g, "\n").trim() : "";
}

export function validate(input) {
  const data = {};
  for (const key of Object.keys(LIMITS)) data[key] = clean(input[key]);

  const errors = {};
  if (!data.name) errors.name = "Enter your full name.";
  if (!data.email) errors.email = "Enter your email address.";
  else if (!EMAIL_RE.test(data.email)) errors.email = "Enter an email address in the correct format.";
  if (data.phone && !PHONE_RE.test(data.phone)) errors.phone = "Enter a valid phone number, or leave this field blank.";
  if (!data.message) errors.message = "Enter a message so we know how we can help.";
  else if (data.message.length < 10) errors.message = "Your message should be at least 10 characters.";
  if (!SERVICES.has(data.service)) data.service = "";

  for (const [key, max] of Object.entries(LIMITS)) {
    if (data[key].length > max && !errors[key]) errors[key] = `This field must be ${max} characters or fewer.`;
  }
  // Header injection guard for single-line fields.
  for (const key of ["name", "email", "phone", "business"]) {
    if (/\n/.test(data[key]) && !errors[key]) errors[key] = "This field must be on a single line.";
  }
  return { data, errors };
}

export function looksLikeSpam(input, now = Date.now()) {
  if (clean(input.website)) return true; // honeypot filled in
  const started = Number(input.started);
  if (!Number.isFinite(started) || started <= 0 || now - started < MIN_FILL_MS) return true;
  const links = (clean(input.message).match(/https?:\/\//gi) || []).length;
  return links > 3;
}

async function sendEmail(data) {
  const { RESEND_API_KEY, ENQUIRY_TO_EMAIL, ENQUIRY_FROM_EMAIL } = process.env;
  if (!RESEND_API_KEY || !ENQUIRY_TO_EMAIL || !ENQUIRY_FROM_EMAIL) {
    throw new Error("Enquiry email is not configured");
  }
  const text = [
    `Name: ${data.name}`,
    `Email: ${data.email}`,
    `Phone: ${data.phone || "Not given"}`,
    `Business: ${data.business || "Not given"}`,
    `Service: ${data.service || "Not specified"}`,
    "",
    data.message,
  ].join("\n");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: ENQUIRY_FROM_EMAIL,
      to: [ENQUIRY_TO_EMAIL],
      reply_to: data.email,
      subject: `Website enquiry from ${data.name}`,
      text,
    }),
  });
  if (!res.ok) throw new Error(`Email provider responded ${res.status}`);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== "object") {
    return res.status(400).json({ ok: false, error: "Invalid request" });
  }

  // Quietly accept likely spam so bots get no signal, but send nothing.
  if (looksLikeSpam(body)) return res.status(200).json({ ok: true });

  const { data, errors } = validate(body);
  if (Object.keys(errors).length) return res.status(422).json({ ok: false, errors });

  try {
    await sendEmail(data);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Enquiry failed:", err.message);
    return res.status(502).json({ ok: false, error: "Could not send enquiry" });
  }
}
