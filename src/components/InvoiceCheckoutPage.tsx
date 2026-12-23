import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  Mail,
  Printer,
  QrCode,
} from 'lucide-react';
import {
  EVENT_DETAILS,
  VALIDATION,
  type PaymentMethod,
  type PublicAppConfig,
  type RegistrationRecord,
} from '../types';
import {
  confirmRegistrationPayment,
  updateEmailDispatchStatus,
} from '../lib/registrations';
import { GmailSendModal } from './GmailSendModal';

interface InvoiceCheckoutPageProps {
  user: User | null;
  record: RegistrationRecord;
  config: PublicAppConfig;
  onRecordUpdated: (next: RegistrationRecord) => void;
  onStartNewRegistration: () => void;
}

function buildReceiptHtml(record: RegistrationRecord): string {
  const esc = (v: string) =>
    v
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');

  return `<!doctype html>
<html lang="en">
<head><meta charset="UTF-8"><title>${esc(EVENT_DETAILS.emailTitle)} — ${esc(record.invoiceNumber)}</title></head>
<body style="margin:0;padding:32px;background:#F5F5F7;font-family:-apple-system,BlinkMacSystemFont,sans-serif;color:#1D1D1F;">
  <div style="max-width:600px;margin:0 auto;background:#fff;border:1px solid #E5E5EA;border-radius:20px;padding:32px;">
    <div style="font-size:12px;font-weight:600;letter-spacing:0.12em;color:#6E6E73;">${esc(EVENT_DETAILS.emailTitle)}</div>
    <h1 style="margin:8px 0 4px 0;font-size:26px;">Confirmed Pass & Invoice</h1>
    <p style="margin:0 0 24px 0;color:#515154;font-size:14px;">Present your 4-digit code at the venue entrance.</p>
    <div style="text-align:center;padding:24px;background:#F5F5F7;border-radius:14px;margin-bottom:24px;">
      <div style="font-size:11px;font-weight:600;letter-spacing:0.1em;color:#6E6E73;">UNIQUE 4-DIGIT ENTRY CODE</div>
      <div style="font-family:monospace;font-size:44px;font-weight:700;letter-spacing:0.22em;margin-top:6px;">${esc(record.uniqueCode)}</div>
    </div>
    <table width="100%" cellspacing="0" cellpadding="6" style="font-size:14px;border-collapse:collapse;">
      <tr><td style="color:#6E6E73;">Date</td><td style="text-align:right;font-weight:600;">${esc(EVENT_DETAILS.dateDisplay)} (${esc(EVENT_DETAILS.dateShort)})</td></tr>
      <tr><td style="color:#6E6E73;">Time</td><td style="text-align:right;font-weight:600;">${esc(EVENT_DETAILS.timeDisplay)}</td></tr>
      <tr><td style="color:#6E6E73;">Venue</td><td style="text-align:right;font-weight:600;">${esc(EVENT_DETAILS.venue)}</td></tr>
      <tr><td style="color:#6E6E73;">Dress Code</td><td style="text-align:right;font-weight:600;">${esc(EVENT_DETAILS.dressCode)}</td></tr>
      <tr><td colspan="2" style="border-top:1px solid #E5E5EA;padding-top:12px;"></td></tr>
      <tr><td style="color:#6E6E73;">Invoice</td><td style="text-align:right;font-family:monospace;">${esc(record.invoiceNumber)}</td></tr>
      <tr><td style="color:#6E6E73;">Attendee</td><td style="text-align:right;">${esc(record.fullName)}</td></tr>
      <tr><td style="color:#6E6E73;">Phone</td><td style="text-align:right;">+91 ${esc(record.phone)}</td></tr>
      <tr><td style="color:#6E6E73;">Transaction Ref</td><td style="text-align:right;font-family:monospace;">${esc(record.utrReference)}</td></tr>
      <tr><td style="color:#6E6E73;border-top:1px solid #E5E5EA;padding-top:10px;">Farewell Pass</td><td style="text-align:right;border-top:1px solid #E5E5EA;padding-top:10px;">₹1.00</td></tr>
      <tr><td style="font-weight:700;border-top:1px solid #1D1D1F;padding-top:10px;">Total Paid</td><td style="text-align:right;font-weight:700;border-top:1px solid #1D1D1F;padding-top:10px;">₹1.00</td></tr>
    </table>
  </div>
</body>
</html>`;
}

export function InvoiceCheckoutPage({
  user,
  record,
  config,
  onRecordUpdated,
  onStartNewRegistration,
}: InvoiceCheckoutPageProps) {
  const [payTab, setPayTab] = useState<'redirect' | 'qr'>('redirect');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [utrInput, setUtrInput] = useState(record.utrReference || '');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [redirectTriggered, setRedirectTriggered] = useState(false);
  const [emailStatusNote, setEmailStatusNote] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [showGmailModal, setShowGmailModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const upiUri = useMemo(() => {
    const payeeAddress = config.payment.upiId || 'gvsfarewell2027@upi';
    const payeeName = encodeURIComponent(config.payment.payeeName || EVENT_DETAILS.emailTitle);
    const note = encodeURIComponent(`GVS Farewell Pass ${record.invoiceNumber}`);
    return `upi://pay?pa=${encodeURIComponent(payeeAddress)}&pn=${payeeName}&am=1.00&cu=INR&tn=${note}`;
  }, [config.payment.payeeName, config.payment.upiId, record.invoiceNumber]);

  const isCustomUpiConfigured = Boolean(config.payment.upiId);
  const hasGatewayUrl = Boolean(config.payment.gatewayUrl);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 280,
      margin: 2,
      color: {
        dark: '#1D1D1F',
        light: '#FFFFFF',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [upiUri]);

  async function dispatchConfirmationEmail(targetRecord: RegistrationRecord) {
    setSendingEmail(true);
    setEmailStatusNote('');
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (user) {
        const idToken = await user.getIdToken();
        headers.Authorization = `Bearer ${idToken}`;
      }
      const response = await fetch('/api/send-confirmation-email', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          fullName: targetRecord.fullName,
          email: targetRecord.email,
          phone: targetRecord.phone,
          invoiceNumber: targetRecord.invoiceNumber,
          uniqueCode: targetRecord.uniqueCode,
          utrReference: targetRecord.utrReference,
          paymentMethod: targetRecord.paymentMethod,
          amount: 1,
          taxDeduction: 0,
        }),
      });

      const data = (await response.json()) as {
        delivered?: boolean;
        reason?: string;
        message?: string;
      };

      if (data.delivered) {
        if (!targetRecord.entryApproved) {
          await updateEmailDispatchStatus(targetRecord.id, 'sent');
        }
        onRecordUpdated({ ...targetRecord, emailDispatchStatus: 'sent' });
        setEmailStatusNote(
          `Confirmation email sent to ${targetRecord.email} from ${EVENT_DETAILS.emailTitle}.`
        );
      } else {
        if (!targetRecord.entryApproved) {
          await updateEmailDispatchStatus(targetRecord.id, 'manual_receipt');
        }
        onRecordUpdated({ ...targetRecord, emailDispatchStatus: 'manual_receipt' });
        setEmailStatusNote(
          data.message ||
            'Digital pass and invoice receipt are ready below. You can send it via Gmail or download your copy anytime.'
        );
      }
    } catch {
      setEmailStatusNote(
        'Pass saved successfully. You can print or download your confirmation email receipt below.'
      );
    } finally {
      setSendingEmail(false);
    }
  }

  function handlePayRedirect() {
    setRedirectTriggered(true);
    setError('');
    const targetUrl = hasGatewayUrl ? config.payment.gatewayUrl : upiUri;
    try {
      const link = document.createElement('a');
      link.href = targetUrl;
      if (hasGatewayUrl) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setPayTab('qr');
      setError('Could not open payment app automatically. Please scan the QR code to pay ₹1.');
    }
  }

  function handleCopyUpi() {
    const upi = config.payment.upiId;
    if (!upi) return;
    void navigator.clipboard.writeText(upi);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 1800);
  }

  async function handleConfirmPayment() {
    const cleanedUtr = utrInput.trim().slice(0, VALIDATION.utrMax);
    if (cleanedUtr.length < 4) {
      setError('Enter your UPI UTR or payment transaction reference (at least 4 characters).');
      return;
    }

    setConfirming(true);
    setError('');
    const method: Exclude<PaymentMethod, 'none'> =
      payTab === 'qr' ? 'upi_qr' : hasGatewayUrl ? 'gateway' : 'upi_redirect';

    try {
      await confirmRegistrationPayment(record.id, method, cleanedUtr);
      const updated: RegistrationRecord = {
        ...record,
        paymentStatus: 'paid',
        paymentMethod: method,
        utrReference: cleanedUtr,
      };
      onRecordUpdated(updated);
      await dispatchConfirmationEmail(updated);
    } catch (err) {
      console.warn('Payment confirmation error:', err);
      setError(
        'Could not save your payment reference right now. Please check your internet connection and try again.'
      );
    } finally {
      setConfirming(false);
    }
  }

  function handleCopyCode() {
    void navigator.clipboard.writeText(record.uniqueCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  }

  function handleDownloadReceipt() {
    const html = buildReceiptHtml(record);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GVS-Farewell-Pass-${record.uniqueCode}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  if (record.paymentStatus === 'paid') {
    return (
      <main className="max-w-3xl mx-auto safe-px pt-7 sm:pt-14 pb-16 sm:pb-20">
        <div className="print-card clay-card rounded-[24px] sm:rounded-[28px] overflow-hidden">
          {/* Header Confirmation */}
          <div className="p-5 sm:p-10 border-b border-black/[0.06] text-center">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              <span>Payment Confirmed · ₹1.00 Received</span>
            </div>
            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#1D1D1F]">
              {EVENT_DETAILS.emailTitle}
            </h1>
            <p className="mt-2 text-sm text-[#515154]">
              Present this unique 4-digit code at {EVENT_DETAILS.venue} on {EVENT_DETAILS.dateShort}.
            </p>
          </div>

          {/* 4-Digit Unique Entry Code */}
          <div className="py-7 sm:py-9 px-4 sm:px-6 bg-[#FAFAFC] border-b border-black/[0.06] text-center">
            <p className="text-xs font-semibold tracking-wider text-[#6E6E73]">
              UNIQUE 4-DIGIT ENTRY CODE
            </p>
            <div className="mt-2 flex items-center justify-center gap-3 sm:gap-4">
              <span className="font-mono tabular-nums text-4xl sm:text-6xl font-bold tracking-[0.16em] sm:tracking-[0.22em] text-[#1D1D1F]">
                {record.uniqueCode}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copy 4-digit code"
                className="no-print p-2.5 rounded-full border border-black/[0.1] bg-white hover:bg-[#F5F5F7] transition-colors cursor-pointer"
              >
                {copiedCode ? (
                  <Check className="w-4 h-4 text-emerald-700" />
                ) : (
                  <Copy className="w-4 h-4 text-[#1D1D1F]" />
                )}
              </button>
            </div>
            <p className="mt-3 text-xs text-[#6E6E73] inline-flex items-center gap-1.5">
              <Lock className="w-3 h-3" />
              <span>
                {record.entryApproved
                  ? 'Entry Approved · Permanently Locked'
                  : 'Awaiting gate verification · Locks permanently once approved'}
              </span>
            </p>
          </div>

          {/* Event & Invoice Details */}
          <div className="p-5 sm:p-10 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 text-sm pb-6 border-b border-black/[0.06]">
              <div>
                <p className="text-xs text-[#6E6E73]">Date</p>
                <p className="mt-1 font-semibold text-[#1D1D1F] tabular-nums">
                  {EVENT_DETAILS.dateShort}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6E6E73]">Time</p>
                <p className="mt-1 font-semibold text-[#1D1D1F] tabular-nums">6:00 PM</p>
              </div>
              <div>
                <p className="text-xs text-[#6E6E73]">Venue</p>
                <p className="mt-1 font-semibold text-[#1D1D1F]">{EVENT_DETAILS.venue}</p>
              </div>
              <div>
                <p className="text-xs text-[#6E6E73]">Dress Code</p>
                <p className="mt-1 font-semibold text-[#1D1D1F]">{EVENT_DETAILS.dressCode}</p>
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-[#6E6E73]">Invoice Number</span>
                <span className="font-mono tabular-nums font-medium text-[#1D1D1F]">
                  {record.invoiceNumber}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6E6E73]">Attendee</span>
                <span className="font-medium text-[#1D1D1F] text-right">{record.fullName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6E6E73]">Email</span>
                <span className="text-[#1D1D1F] text-right">{record.email}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6E6E73]">Mobile</span>
                <span className="text-[#1D1D1F] tabular-nums">+91 {record.phone}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6E6E73]">Transaction Ref / UTR</span>
                <span className="font-mono tabular-nums text-[#1D1D1F]">
                  {record.utrReference}
                </span>
              </div>

              <div className="pt-4 mt-4 border-t border-black/[0.06] space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#6E6E73]">Official Farewell Pass</span>
                  <span className="font-mono tabular-nums text-[#1D1D1F]">₹1.00</span>
                </div>
                <div className="flex justify-between pt-3 border-t border-[#1D1D1F] font-semibold">
                  <span className="text-[#1D1D1F]">Total Amount Paid</span>
                  <span className="font-mono tabular-nums text-[#1D1D1F]">₹1.00</span>
                </div>
              </div>
            </div>

            {/* Email Confirmation Notice */}
            <div className="no-print rounded-2xl bg-[#F5F5F7] px-4 py-3.5 text-xs text-[#515154] flex flex-col sm:flex-row sm:items-start gap-3">
              <div className="flex items-start gap-3 flex-1">
                <Mail className="w-4 h-4 text-[#1D1D1F] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-[#1D1D1F]">
                    {record.emailDispatchStatus === 'sent'
                      ? `Email sent to ${record.email}`
                      : `Receipt issued for ${record.email}`}
                  </p>
                  <p className="mt-0.5 leading-relaxed">
                    {emailStatusNote ||
                      (record.emailDispatchStatus === 'sent'
                        ? `Check your inbox for "${EVENT_DETAILS.emailTitle}" containing your dress code, venue details, invoice, and 4-digit code.`
                        : 'Send this confirmation directly through Gmail or download your receipt below.')}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:shrink-0 pl-7 sm:pl-0">
                <button
                  type="button"
                  onClick={() => setShowGmailModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black/85 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Send via Gmail</span>
                </button>
                {config.emailConfigured && (
                  <button
                    type="button"
                    disabled={sendingEmail}
                    onClick={() => void dispatchConfirmationEmail(record)}
                    className="text-xs font-semibold text-[#1D1D1F] underline underline-offset-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {sendingEmail ? 'Sending…' : 'Retry Server'}
                  </button>
                )}
              </div>
            </div>

            <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black/85 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReceipt}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-black/[0.14] text-[#1D1D1F] text-xs font-semibold hover:bg-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Receipt</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onStartNewRegistration}
                className="text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] transition-colors cursor-pointer"
              >
                Register another attendee
              </button>
            </div>
          </div>
        </div>

        {showGmailModal && (
          <GmailSendModal
            record={record}
            user={user}
            onClose={() => setShowGmailModal(false)}
            onSent={async (senderEmail) => {
              if (!record.entryApproved && record.paymentStatus === 'paid') {
                await updateEmailDispatchStatus(record.id, 'sent');
              }
              onRecordUpdated({ ...record, emailDispatchStatus: 'sent' });
              setEmailStatusNote(
                `Confirmation email sent to ${record.email}${senderEmail ? ` via Gmail (${senderEmail})` : ' via Gmail'}.`
              );
            }}
          />
        )}
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto safe-px pt-7 sm:pt-14 pb-16 sm:pb-20">
      <div className="mb-6 sm:mb-8">
        <p className="text-xs font-medium text-[#6E6E73]">
          Step 2 of 2 · Invoice & Checkout
        </p>
        <h1 className="mt-2 font-display text-2xl sm:text-4xl font-bold tracking-[-0.03em] text-[#1D1D1F]">
          Confirm & Pay ₹1
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left: Official Invoice */}
        <section className="md:col-span-6 lg:col-span-7 clay-card rounded-[24px] sm:rounded-[28px] p-5 sm:p-9 space-y-5 sm:space-y-6">
          <div className="flex items-start justify-between gap-4 pb-5 border-b border-black/[0.06]">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#6E6E73]">
                {EVENT_DETAILS.emailTitle}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-[#1D1D1F]">
                Official Invoice
              </h2>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#6E6E73]">Invoice No.</p>
              <p className="font-mono tabular-nums text-sm font-semibold text-[#1D1D1F] mt-0.5">
                {record.invoiceNumber}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm pb-5 border-b border-black/[0.06]">
            <div>
              <p className="text-xs text-[#6E6E73]">Issued To</p>
              <p className="mt-1 font-semibold text-[#1D1D1F]">{record.fullName}</p>
              <p className="text-[#515154] text-xs mt-0.5">{record.email}</p>
              <p className="text-[#515154] text-xs tabular-nums">+91 {record.phone}</p>
            </div>
            <div>
              <p className="text-xs text-[#6E6E73]">Emergency Contact</p>
              <p className="mt-1 font-medium text-[#1D1D1F]">{record.emergencyContactName}</p>
              <p className="text-[#515154] text-xs mt-0.5 tabular-nums">
                +91 {record.emergencyContactPhone}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs pb-5 border-b border-black/[0.06]">
            <div>
              <span className="text-[#6E6E73]">Date & Time</span>
              <p className="mt-1 font-semibold text-[#1D1D1F] tabular-nums">
                {EVENT_DETAILS.dateShort} · {EVENT_DETAILS.timeDisplay}
              </p>
            </div>
            <div>
              <span className="text-[#6E6E73]">Venue & Dress Code</span>
              <p className="mt-1 font-semibold text-[#1D1D1F]">
                {EVENT_DETAILS.venue} · {EVENT_DETAILS.dressCode}
              </p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[#515154]">GVS Unofficial Farewell 2027 Entry Pass</span>
              <span className="font-mono tabular-nums text-[#1D1D1F]">₹1.00</span>
            </div>
            <div className="flex justify-between pt-4 border-t border-[#1D1D1F] text-base font-bold">
              <span className="text-[#1D1D1F]">Total Payable</span>
              <span className="font-mono tabular-nums text-[#1D1D1F]">₹1.00</span>
            </div>
            <p className="text-xs text-[#6E6E73] pt-1">
              Your unique 4-digit pass code is unlocked immediately upon payment confirmation.
            </p>
          </div>
        </section>

        {/* Right: Payment Gateway Redirect / UPI QR + Confirmation */}
        <section className="md:col-span-6 lg:col-span-5 glass-card rounded-[24px] sm:rounded-[28px] p-5 sm:p-8 space-y-5 sm:space-y-6">
          <div className="flex p-1 rounded-xl bg-[#F5F5F7] gap-1">
            <button
              type="button"
              onClick={() => setPayTab('redirect')}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                payTab === 'redirect'
                  ? 'bg-white text-[#1D1D1F] shadow-sm'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              Pay ₹1
            </button>
            <button
              type="button"
              onClick={() => setPayTab('qr')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                payTab === 'qr'
                  ? 'bg-white text-[#1D1D1F] shadow-sm'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Pay via QR Code</span>
            </button>
          </div>

          {payTab === 'redirect' ? (
            <div className="space-y-4">
              <p className="text-sm text-[#515154] leading-relaxed">
                {hasGatewayUrl
                  ? 'Redirect to the payment gateway to complete your ₹1.00 entry pass payment.'
                  : 'Launch your UPI payment app directly with ₹1.00 pre-filled.'}
              </p>

              <button
                type="button"
                onClick={handlePayRedirect}
                className="clay-btn w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full text-sm font-semibold cursor-pointer"
              >
                <span>Pay ₹1 Now</span>
                <ExternalLink className="w-4 h-4" />
              </button>

              {!isCustomUpiConfigured && !hasGatewayUrl && (
                <p className="text-xs text-[#6E6E73] leading-relaxed">
                  Organizer setup note: add <span className="font-mono">PAYMENT_UPI_ID</span> or{' '}
                  <span className="font-mono">PAYMENT_GATEWAY_URL</span> in Settings → Secrets to
                  point this button to your live merchant account.
                </p>
              )}

              {redirectTriggered && (
                <p className="text-xs text-emerald-700">
                  Payment redirect opened. After completing ₹1.00 payment, enter your UTR /
                  transaction reference below to unlock your 4-digit code.
                </p>
              )}
            </div>
          ) : (
            <div className="text-center space-y-4">
              <div className="inline-block p-3 sm:p-4 rounded-2xl bg-white border border-black/[0.08]">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="UPI Payment QR Code for ₹1 GVS Unofficial Farewell 2027"
                    className="w-44 h-44 sm:w-52 sm:h-52 object-contain mx-auto"
                  />
                ) : (
                  <div className="w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center text-xs text-[#6E6E73]">
                    Generating QR…
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#1D1D1F] font-mono tabular-nums">
                  ₹1.00
                </p>
                <p className="text-xs text-[#6E6E73]">
                  Scan with any UPI app · Payee: {config.payment.payeeName || EVENT_DETAILS.emailTitle}
                </p>
                {config.payment.upiId && (
                  <div className="inline-flex items-center justify-center gap-2 pt-0.5">
                    <p className="text-xs font-mono text-[#515154] break-all">
                      {config.payment.upiId}
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      aria-label="Copy UPI ID"
                      className="p-1 rounded-md hover:bg-black/[0.06] text-[#515154] transition-colors cursor-pointer shrink-0"
                    >
                      {copiedUpi ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Transaction Confirmation Box */}
          <div className="pt-5 border-t border-black/[0.06] space-y-3">
            <label htmlFor="utrRef" className="block text-xs font-semibold text-[#1D1D1F]">
              Payment Confirmation Reference (UTR / Transaction ID)
            </label>
            <input
              id="utrRef"
              type="text"
              value={utrInput}
              onChange={(e) => {
                setUtrInput(e.target.value);
                setError('');
              }}
              placeholder="e.g., 432198765432"
              className="w-full px-4 py-3 rounded-xl bg-[#F5F5F7] border border-transparent text-base sm:text-sm font-mono tabular-nums text-[#1D1D1F] placeholder:text-[#86868B] focus:outline-none focus:bg-white focus:border-[#1D1D1F] transition-colors"
            />
            {error && <p className="text-xs text-red-600">{error}</p>}

            <button
              type="button"
              disabled={confirming}
              onClick={handleConfirmPayment}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-[#1D1D1F] text-[#1D1D1F] text-sm font-semibold hover:bg-[#1D1D1F] hover:text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              {confirming ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Confirming Payment…</span>
                </>
              ) : (
                <span>Confirm Payment & Get Code</span>
              )}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
