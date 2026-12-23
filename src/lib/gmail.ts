import { GoogleAuthProvider, signInWithPopup, type User } from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { EVENT_DETAILS, type RegistrationRecord } from '../types';

export const SCOPES = ['https://www.googleapis.com/auth/gmail.send'] as const;

// In-memory only: never persist OAuth access tokens to localStorage or sessionStorage.
let cachedGmailAccessToken: string | null = null;
let isGmailSigningIn = false;

export function getCachedGmailToken(): string | null {
  return cachedGmailAccessToken;
}

export function clearCachedGmailToken(): void {
  cachedGmailAccessToken = null;
}

export function isCurrentlySigningInForGmail(): boolean {
  return isGmailSigningIn;
}

export async function connectGmailAccount(): Promise<{ user: User; accessToken: string }> {
  try {
    isGmailSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Gmail sending permission. Please try again.');
    }
    cachedGmailAccessToken = credential.accessToken;
    return { user: result.user, accessToken: credential.accessToken };
  } finally {
    isGmailSigningIn = false;
  }
}

export class GmailAuthError extends Error {
  constructor(message = 'Your Gmail session expired. Please reconnect with Google.') {
    super(message);
    this.name = 'GmailAuthError';
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function encodeBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function encodeMimeHeader(value: string): string {
  const sanitized = value.replace(/[\r\n]+/g, ' ').trim();
  const hasNonAscii = /[^\x20-\x7E]/.test(sanitized);
  if (!hasNonAscii) return sanitized;
  const bytes = new TextEncoder().encode(sanitized);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `=?UTF-8?B?${btoa(binary)}?=`;
}

function formatAmount(amount: number): string {
  return `₹${Number(amount || EVENT_DETAILS.passAmountInr).toFixed(2)}`;
}

export function buildFarewellEmailSubject(record: RegistrationRecord): string {
  return `${EVENT_DETAILS.emailTitle} — Pass Confirmed (${record.uniqueCode})`;
}

export function buildFarewellEmailText(record: RegistrationRecord): string {
  const amountLabel = `INR ${Number(record.amount || EVENT_DETAILS.passAmountInr).toFixed(2)}`;
  return [
    EVENT_DETAILS.emailTitle,
    'Your Farewell Pass Is Confirmed',
    '',
    `Unique 4-Digit Entry Code: ${record.uniqueCode}`,
    `Date: ${EVENT_DETAILS.dateDisplay}`,
    `Time: ${EVENT_DETAILS.timeDisplay}`,
    `Venue: ${EVENT_DETAILS.venue}`,
    `Dress Code: ${EVENT_DETAILS.dressCode}`,
    '',
    `Invoice: ${record.invoiceNumber}`,
    `Attendee: ${record.fullName}`,
    `Phone: +91 ${record.phone}`,
    `Transaction Reference: ${record.utrReference || 'Verified'}`,
    `Official Farewell Pass: ${amountLabel}`,
    `Total Paid: ${amountLabel}`,
    '',
    'Please carry this 4-digit code to the venue gate. Once approved at entry, it is permanently locked.',
  ].join('\n');
}

export function buildFarewellEmailHtml(record: RegistrationRecord): string {
  const amountDisplay = formatAmount(record.amount);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(EVENT_DETAILS.emailTitle)} — Confirmed Pass</title>
  </head>
  <body style="margin:0;padding:32px 16px;background-color:#F5F5F7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1D1D1F;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E5EA;border-radius:20px;overflow:hidden;">
      <tr>
        <td style="padding:32px 32px 24px 32px;border-bottom:1px solid #F0F0F2;">
          <div style="font-size:12px;font-weight:600;letter-spacing:0.12em;color:#6E6E73;margin-bottom:8px;">
            ${escapeHtml(EVENT_DETAILS.emailTitle)}
          </div>
          <h1 style="margin:0;font-size:26px;line-height:1.2;font-weight:700;letter-spacing:-0.02em;color:#1D1D1F;">
            Your Farewell Pass Is Confirmed
          </h1>
          <p style="margin:10px 0 0 0;font-size:15px;line-height:1.5;color:#515154;">
            Hello ${escapeHtml(record.fullName)}, thank you for registering. Present the 4-digit entry code below at the venue gate.
          </p>
        </td>
      </tr>
      <tr>
        <td style="padding:28px 32px;text-align:center;background:#FAFAFC;border-bottom:1px solid #F0F0F2;">
          <div style="font-size:12px;font-weight:600;letter-spacing:0.08em;color:#6E6E73;margin-bottom:8px;">
            UNIQUE 4-DIGIT ENTRY CODE
          </div>
          <div style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:44px;font-weight:700;letter-spacing:0.22em;color:#1D1D1F;">
            ${escapeHtml(record.uniqueCode)}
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
              <td style="color:#1D1D1F;font-weight:600;">${escapeHtml(EVENT_DETAILS.dateDisplay)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Time</td>
              <td style="color:#1D1D1F;font-weight:600;">${escapeHtml(EVENT_DETAILS.timeDisplay)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Venue</td>
              <td style="color:#1D1D1F;font-weight:600;">${escapeHtml(EVENT_DETAILS.venue)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Dress Code</td>
              <td style="color:#1D1D1F;font-weight:600;">${escapeHtml(EVENT_DETAILS.dressCode)}</td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 32px;">
          <div style="font-size:12px;font-weight:600;letter-spacing:0.08em;color:#6E6E73;margin-bottom:12px;">
            PAYMENT INVOICE · ${escapeHtml(record.invoiceNumber)}
          </div>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="6" style="font-size:14px;border-top:1px solid #F0F0F2;">
            <tr>
              <td style="color:#6E6E73;padding-top:10px;">Attendee</td>
              <td style="color:#1D1D1F;text-align:right;padding-top:10px;">${escapeHtml(record.fullName)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Phone</td>
              <td style="color:#1D1D1F;text-align:right;">+91 ${escapeHtml(record.phone)}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;">Transaction Reference</td>
              <td style="color:#1D1D1F;text-align:right;font-family:'SFMono-Regular',Consolas,monospace;">${escapeHtml(record.utrReference || 'Verified')}</td>
            </tr>
            <tr>
              <td style="color:#6E6E73;border-top:1px solid #F0F0F2;padding-top:10px;">Official Farewell Pass</td>
              <td style="color:#1D1D1F;text-align:right;border-top:1px solid #F0F0F2;padding-top:10px;">${escapeHtml(amountDisplay)}</td>
            </tr>
            <tr>
              <td style="color:#1D1D1F;font-weight:700;border-top:1px solid #1D1D1F;padding-top:10px;">Total Paid</td>
              <td style="color:#1D1D1F;font-weight:700;text-align:right;border-top:1px solid #1D1D1F;padding-top:10px;">${escapeHtml(amountDisplay)}</td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:18px 32px;background:#FAFAFC;font-size:12px;color:#6E6E73;border-top:1px solid #F0F0F2;">
          ${escapeHtml(EVENT_DETAILS.emailTitle)} · ${escapeHtml(EVENT_DETAILS.venue)} · ${escapeHtml(EVENT_DETAILS.dateDisplay)}
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function sendPassConfirmationViaGmail(
  record: RegistrationRecord,
  accessToken: string,
  senderEmail?: string | null
): Promise<{ id?: string }> {
  const boundary = `gvs_farewell_${Date.now()}`;
  const recipient = record.email.replace(/[\r\n]+/g, '').trim();
  const subject = buildFarewellEmailSubject(record);
  const textBody = buildFarewellEmailText(record);
  const htmlBody = buildFarewellEmailHtml(record);

  const headers = [
    senderEmail ? `From: ${encodeMimeHeader(EVENT_DETAILS.emailTitle)} <${senderEmail}>` : null,
    `To: ${recipient}`,
    `Subject: ${encodeMimeHeader(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ].filter(Boolean) as string[];

  const mimeMessage = [
    ...headers,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    textBody,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    htmlBody,
    '',
    `--${boundary}--`,
  ].join('\r\n');

  const raw = encodeBase64Url(mimeMessage);

  const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw }),
  });

  if (response.status === 401) {
    clearCachedGmailToken();
    throw new GmailAuthError();
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(
      errText.includes('insufficient') || response.status === 403
        ? 'Gmail permission was not granted. Please reconnect with Google and allow sending emails.'
        : 'Could not send email via Gmail. Please try again.'
    );
  }

  return (await response.json()) as { id?: string };
}
