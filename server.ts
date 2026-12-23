import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';
import { fileURLToPath } from 'node:url';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isProd = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = 'forgiveme0999@gmail.com';

const EVENT_INFO = {
  title: 'GVS UNOFFICIAL FAREWELL',
  heading: 'UNOFF FAREWELL REGISTRATION 2027 GVS',
  dateDisplay: '9 January 2027 (9/1/2027)',
  timeDisplay: '6:00 PM – 11:00 PM',
  venue: 'Vijay Vilas, Rewa',
  dressCode: 'Formal Black & Gold',
  passAmountInr: 1,
  taxDeductionInr: 0,
} as const;

// Initialize firebase-admin strictly with projectId for zero-IAM verifyIdToken()
const adminApp =
  firebaseConfig.projectId && firebaseConfig.projectId !== 'remixed-project-id'
    ? getApps().length
      ? getApp()
      : initializeApp({ projectId: firebaseConfig.projectId })
    : null;

const adminAuth = adminApp ? getAuth(adminApp) : null;

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getSafeGatewayUrl(raw: string | undefined): string {
  if (!raw || !raw.trim()) return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') {
      return '';
    }
    const hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname.replace(/\/+$/, '');
    const lowerPath = pathname.toLowerCase();
    // Reject raw API base endpoints and JS SDK files that aren't clickable checkout pages.
    if (hostname === 'api.razorpay.com' && (pathname === '' || pathname === '/v1')) {
      return '';
    }
    if (lowerPath.endsWith('.js')) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function getSmtpConfig() {
  const host = cleanEnvValue(process.env.SMTP_HOST);
  const rawPort = Number(cleanEnvValue(process.env.SMTP_PORT) || 587);
  const port = Number.isFinite(rawPort) && rawPort > 0 ? rawPort : 587;
  const user = cleanEnvValue(process.env.SMTP_USER);
  const rawPass = cleanEnvValue(process.env.SMTP_PASS);
  const isGmail = host.toLowerCase().includes('gmail.com');
  // Google displays 16-character App Passwords with spaces; strip whitespace for Gmail SMTP auth.
  const pass = isGmail ? rawPass.replace(/\s+/g, '') : rawPass;
  const fromName = (cleanEnvValue(process.env.SMTP_FROM_NAME) || EVENT_INFO.title).replace(/["\r\n]/g, '');
  const fromEmail = cleanEnvValue(process.env.SMTP_FROM_EMAIL) || user;

  return { host, port, user, pass, fromName, fromEmail, isGmail };
}

function isSmtpConfigured(): boolean {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

interface EmailRequestPayload {
  fullName: string;
  email: string;
  phone: string;
  invoiceNumber: string;
  uniqueCode: string;
  utrReference: string;
  paymentMethod: string;
  amount: number;
  taxDeduction: number;
}

function validateEmailPayload(body: unknown): EmailRequestPayload | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;

  const fullName = typeof b.fullName === 'string' ? b.fullName.trim() : '';
  const email = typeof b.email === 'string' ? b.email.trim() : '';
  const phone = typeof b.phone === 'string' ? b.phone.trim() : '';
  const invoiceNumber = typeof b.invoiceNumber === 'string' ? b.invoiceNumber.trim() : '';
  const uniqueCode = typeof b.uniqueCode === 'string' ? b.uniqueCode.trim() : '';
  const utrReference = typeof b.utrReference === 'string' ? b.utrReference.trim() : '';
  const paymentMethod = typeof b.paymentMethod === 'string' ? b.paymentMethod.trim() : '';
  const amount = typeof b.amount === 'number' ? b.amount : NaN;
  const taxDeduction = typeof b.taxDeduction === 'number' ? b.taxDeduction : NaN;

  if (fullName.length < 2 || fullName.length > 80) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return null;
  if (!/^[6-9][0-9]{9}$/.test(phone)) return null;
  if (!/^GVS-2027-[0-9]{4}$/.test(invoiceNumber)) return null;
  if (!/^[0-9]{4}$/.test(uniqueCode)) return null;
  if (utrReference.length < 4 || utrReference.length > 48) return null;
  if (!['upi_qr', 'upi_redirect', 'gateway'].includes(paymentMethod)) return null;
  if (amount !== 1 || taxDeduction !== 0) return null;

  return {
    fullName,
    email,
    phone,
    invoiceNumber,
    uniqueCode,
    utrReference,
    paymentMethod,
    amount,
    taxDeduction,
  };
}

function buildConfirmationEmailHtml(data: EmailRequestPayload): string {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(EVENT_INFO.title)} — Confirmed Pass</title>
  </head>
  <body style="margin:0;padding:32px 16px;background-color:#F5F5F7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1D1D1F;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E5EA;border-radius:20px;overflow:hidden;">
      <tr>
        <td style="padding:32px 32px 24px 32px;border-bottom:1px solid #F0F0F2;">
          <div style="font-size:12px;font-weight:600;letter-spacing:0.12em;color:#6E6E73;margin-bottom:8px;">
            ${escapeHtml(EVENT_INFO.title)}
          </div>
          <h1 style="margin:0;font-size:26px;line-height:1.2;font-weight:700;letter-spacing:-0.02em;color:#1D1D1F;">
            Your Farewell Pass Is Confirmed
          </h1>
          <p style="margin:10px 0 0 0;font-size:15px;line-height:1.5;color:#515154;">
            Hello ${escapeHtml(data.fullName)}, thank you for registering. Present the 4-digit entry code below at the venue gate.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:28px 32px;text-align:center;background:#FAFAFC;border-bottom:1px solid #F0F0F2;">
          <div style="font-size:12px;font-weight:600;letter-spacing:0.08em;color:#6E6E73;margin-bottom:8px;">
            UNIQUE 4-DIGIT ENTRY CODE
          </div>
          <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:44px;font-weight:700;letter-spacing:0.22em;color:#1D1D1F;">
            ${escapeHtml(data.uniqueCode)}
          </div>
          <div style="font-size:12px;color:#6E6E73;margin-top:8px;">
            One-time check-in · Locked permanently upon gate verification
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 32px;border-bottom:1px solid #F0F0F2;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="6" style="font-size:14px;">
            <tr>
              <td style="color:#6E6E73;width:38%;">Date</td>
              <td style="color:#1D1D1F;font-weight:600;">${escapeHtml(EVENT_INFO.dateDisplay)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Time</td>
              <td style="color:#1D1D1F;font-weight:600;">${escapeHtml(EVENT_INFO.timeDisplay)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Venue</td>
              <td style="color:#1D1D1F;font-weight:600;">${escapeHtml(EVENT_INFO.venue)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Dress Code</td>
              <td style="color:#1D1D1F;font-weight:600;">${escapeHtml(EVENT_INFO.dressCode)}</td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 32px;">
          <div style="font-size:12px;font-weight:600;letter-spacing:0.08em;color:#6E6E73;margin-bottom:12px;">
            PAYMENT INVOICE · ${escapeHtml(data.invoiceNumber)}
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="6" style="font-size:14px;border-top:1px solid #F0F0F2;">
            <tr>
              <td style="color:#6E6E73;padding-top:10px;">Attendee</td>
              <td style="color:#1D1D1F;text-align:right;padding-top:10px;">${escapeHtml(data.fullName)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Phone</td>
              <td style="color:#1D1D1F;text-align:right;">+91 ${escapeHtml(data.phone)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Transaction Reference</td>
              <td style="color:#1D1D1F;text-align:right;font-family:'SFMono-Regular',Consolas,monospace;">${escapeHtml(data.utrReference)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;border-top:1px solid #F0F0F2;padding-top:10px;">Official Farewell Pass</td>
              <td style="color:#1D1D1F;text-align:right;border-top:1px solid #F0F0F2;padding-top:10px;">₹1.00</td>
            </tr>
            <tr>
              <td style="color:#1D1D1F;font-weight:700;border-top:1px solid #1D1D1F;padding-top:10px;">Total Paid</td>
              <td style="color:#1D1D1F;font-weight:700;text-align:right;border-top:1px solid #1D1D1F;padding-top:10px;">₹1.00</td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:18px 32px;background:#FAFAFC;font-size:12px;color:#6E6E73;border-top:1px solid #F0F0F2;">
          ${escapeHtml(EVENT_INFO.title)} · ${escapeHtml(EVENT_INFO.venue)} · ${escapeHtml(EVENT_INFO.dateDisplay)}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function buildConfirmationEmailText(data: EmailRequestPayload): string {
  return [
    EVENT_INFO.title,
    'Your Farewell Pass Is Confirmed',
    '',
    `Unique 4-Digit Entry Code: ${data.uniqueCode}`,
    `Date: ${EVENT_INFO.dateDisplay}`,
    `Time: ${EVENT_INFO.timeDisplay}`,
    `Venue: ${EVENT_INFO.venue}`,
    `Dress Code: ${EVENT_INFO.dressCode}`,
    '',
    `Invoice: ${data.invoiceNumber}`,
    `Attendee: ${data.fullName}`,
    `Phone: +91 ${data.phone}`,
    `Transaction Reference: ${data.utrReference}`,
    'Official Farewell Pass: INR 1.00',
    'Total Paid: INR 1.00',
    '',
    'Please carry this 4-digit code to the venue gate. Once approved at entry, it is permanently locked.',
  ].join('\n');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/config', (_req: Request, res: Response) => {
    const upiId = process.env.PAYMENT_UPI_ID?.trim() || '';
    const payeeName = process.env.PAYMENT_PAYEE_NAME?.trim() || EVENT_INFO.title;
    const gatewayUrl = getSafeGatewayUrl(process.env.PAYMENT_GATEWAY_URL);

    res.json({
      event: EVENT_INFO,
      payment: {
        upiId,
        payeeName,
        gatewayUrl,
        amount: EVENT_INFO.passAmountInr,
        taxDeduction: EVENT_INFO.taxDeductionInr,
      },
      emailConfigured: isSmtpConfigured(),
    });
  });

const emailRateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkEmailRateLimit(ip: string): boolean {
  const now = Date.now();
  const bucket = emailRateBuckets.get(ip);
  if (!bucket || now > bucket.resetAt) {
    emailRateBuckets.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    return true;
  }
  if (bucket.count >= 12) return false;
  bucket.count += 1;
  return true;
}

  app.post('/api/send-confirmation-email', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkEmailRateLimit(clientIp)) {
      res.status(429).json({
        delivered: false,
        reason: 'RATE_LIMITED',
        message: 'Too many email requests. Please try again in a few minutes.',
      });
      return;
    }

    const payload = validateEmailPayload(req.body);
    if (!payload) {
      res.status(400).json({ delivered: false, reason: 'INVALID_PAYLOAD' });
      return;
    }

    if (adminAuth && req.headers.authorization?.startsWith('Bearer ')) {
      const idToken = req.headers.authorization.slice(7).trim();
      if (idToken) {
        try {
          const decoded = await adminAuth.verifyIdToken(idToken);
          const decodedEmail = (decoded.email || '').toLowerCase();
          if (
            decodedEmail &&
            decodedEmail !== ADMIN_EMAIL.toLowerCase() &&
            decodedEmail !== payload.email.toLowerCase()
          ) {
            res.status(403).json({ delivered: false, reason: 'RECIPIENT_MISMATCH' });
            return;
          }
        } catch {
          // Ignore expired optional token for guest checkout
        }
      }
    }

    if (!isSmtpConfigured()) {
      res.status(200).json({
        delivered: false,
        reason: 'SMTP_NOT_CONFIGURED',
        message:
          'Confirmation receipt is ready below. Configure SMTP_HOST, SMTP_USER, and SMTP_PASS in Settings → Secrets to dispatch live emails automatically.',
      });
      return;
    }

    try {
      const smtp = getSmtpConfig();

      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.port === 465,
        requireTLS: smtp.port === 587,
        auth: {
          user: smtp.user,
          pass: smtp.pass,
        },
      });

      await transporter.sendMail({
        from: `"${smtp.fromName}" <${smtp.fromEmail}>`,
        to: payload.email,
        subject: `${EVENT_INFO.title} — Pass Confirmed (${payload.uniqueCode})`,
        text: buildConfirmationEmailText(payload),
        html: buildConfirmationEmailHtml(payload),
      });

      res.json({ delivered: true, reason: 'SENT' });
    } catch (error) {
      const smtpErr = error as { code?: string; responseCode?: number; message?: string };
      const messageText = String(smtpErr?.message || '');
      const isAuthError =
        smtpErr?.code === 'EAUTH' ||
        smtpErr?.responseCode === 535 ||
        messageText.includes('535-5.7.8') ||
        messageText.toLowerCase().includes('username and password not accepted');

      console.warn(
        `Email dispatch skipped (${isAuthError ? 'SMTP_AUTH_FAILED' : smtpErr?.code || 'SMTP_ERROR'})`
      );

      res.status(200).json({
        delivered: false,
        reason: isAuthError ? 'SMTP_AUTH_FAILED' : 'SMTP_ERROR',
        message: isAuthError
          ? 'Email login was rejected by the mail server. For Gmail, enable 2-Step Verification and set SMTP_PASS to a 16-character Google App Password (not your regular password). Your pass is safely saved below.'
          : 'Could not send email via the configured mail server. Your digital pass is safely saved below.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
