import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import {
  VALIDATION,
  type EmailDispatchStatus,
  type PaymentMethod,
  type RegistrationFormInput,
  type RegistrationRecord,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

function mapDocToRegistration(id: string, data: DocumentData): RegistrationRecord {
  return {
    id,
    ownerUid: String(data.ownerUid || ''),
    fullName: String(data.fullName || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    emergencyContactName: String(data.emergencyContactName || ''),
    emergencyContactPhone: String(data.emergencyContactPhone || ''),
    invoiceNumber: String(data.invoiceNumber || ''),
    amount: Number(data.amount ?? VALIDATION.passAmountInr),
    taxDeduction: Number(data.taxDeduction ?? VALIDATION.taxDeductionInr),
    uniqueCode: String(data.uniqueCode || ''),
    paymentStatus: data.paymentStatus === 'paid' ? 'paid' : 'pending',
    paymentMethod:
      data.paymentMethod === 'upi_qr' ||
      data.paymentMethod === 'upi_redirect' ||
      data.paymentMethod === 'gateway'
        ? data.paymentMethod
        : 'none',
    utrReference: String(data.utrReference || ''),
    entryApproved: Boolean(data.entryApproved),
    approvedByUid: data.approvedByUid ? String(data.approvedByUid) : undefined,
    approvedByEmail: data.approvedByEmail ? String(data.approvedByEmail) : undefined,
    approvedAt: data.approvedAt ?? null,
    emailDispatchStatus:
      data.emailDispatchStatus === 'sent' || data.emailDispatchStatus === 'manual_receipt'
        ? data.emailDispatchStatus
        : 'pending',
    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

function generateFourDigitCode(): string {
  const randomBuffer = new Uint32Array(1);
  crypto.getRandomValues(randomBuffer);
  const codeNum = 1000 + (randomBuffer[0] % 9000);
  return String(codeNum);
}

function generateRegistrationId(): string {
  const bytes = new Uint8Array(10);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `reg_${hex}`;
}

const GUEST_ID_KEY = 'gvs2027_guest_id';
const SAVED_CODES_KEY = 'gvs2027_saved_codes';

export function getOrCreateGuestOwnerId(): string {
  try {
    const existing = localStorage.getItem(GUEST_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
      return existing;
    }
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    const id = `guest_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
    localStorage.setItem(GUEST_ID_KEY, id);
    return id;
  } catch {
    return 'guest_device';
  }
}

export function savePassCodeLocally(code: string): void {
  try {
    const current = getLocalPassCodes();
    const next = [code, ...current.filter((c) => c !== code)].slice(0, 10);
    localStorage.setItem(SAVED_CODES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function getLocalPassCodes(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_CODES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((c): c is string => typeof c === 'string' && VALIDATION.codeRegex.test(c));
  } catch {
    return [];
  }
}

export async function createRegistrationWithUniqueCode(
  ownerUid: string,
  input: RegistrationFormInput
): Promise<RegistrationRecord> {
  const sanitized = {
    fullName: input.fullName.trim().slice(0, VALIDATION.fullNameMax),
    email: input.email.trim().toLowerCase().slice(0, VALIDATION.emailMax),
    phone: input.phone.replace(/\D/g, '').slice(0, 10),
    emergencyContactName: input.emergencyContactName.trim().slice(0, VALIDATION.fullNameMax),
    emergencyContactPhone: input.emergencyContactPhone.replace(/\D/g, '').slice(0, 10),
  };

  for (let attempt = 0; attempt < 20; attempt++) {
    const code = generateFourDigitCode();
    const registrationId = generateRegistrationId();
    const regRef = doc(db, 'registrations', registrationId);
    const codeRef = doc(db, 'codes', code);
    const invoiceNumber = `GVS-2027-${code}`;

    try {
      await runTransaction(db, async (transaction) => {
        const existingCode = await transaction.get(codeRef);
        if (existingCode.exists()) {
          throw new Error('CODE_COLLISION');
        }

        transaction.set(regRef, {
          ownerUid,
          fullName: sanitized.fullName,
          email: sanitized.email,
          phone: sanitized.phone,
          emergencyContactName: sanitized.emergencyContactName,
          emergencyContactPhone: sanitized.emergencyContactPhone,
          invoiceNumber,
          amount: VALIDATION.passAmountInr,
          taxDeduction: VALIDATION.taxDeductionInr,
          uniqueCode: code,
          paymentStatus: 'pending',
          paymentMethod: 'none',
          utrReference: '',
          entryApproved: false,
          emailDispatchStatus: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        transaction.set(codeRef, {
          registrationId,
          ownerUid,
          createdAt: serverTimestamp(),
        });
      });

      return {
        id: registrationId,
        ownerUid,
        ...sanitized,
        invoiceNumber,
        amount: VALIDATION.passAmountInr,
        taxDeduction: VALIDATION.taxDeductionInr,
        uniqueCode: code,
        paymentStatus: 'pending',
        paymentMethod: 'none',
        utrReference: '',
        entryApproved: false,
        emailDispatchStatus: 'pending',
        createdAt: null,
        updatedAt: null,
      };
    } catch (error) {
      if (error instanceof Error && error.message === 'CODE_COLLISION') {
        continue;
      }
      handleFirestoreError(error, OperationType.CREATE, `registrations/${registrationId}`);
    }
  }

  throw new Error('Could not reserve a unique 4-digit code. Please try again.');
}

export async function confirmRegistrationPayment(
  registrationId: string,
  paymentMethod: Exclude<PaymentMethod, 'none'>,
  utrReference: string
): Promise<void> {
  const path = `registrations/${registrationId}`;
  try {
    await updateDoc(doc(db, 'registrations', registrationId), {
      paymentStatus: 'paid',
      paymentMethod,
      utrReference: utrReference.trim().slice(0, VALIDATION.utrMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEmailDispatchStatus(
  registrationId: string,
  status: Exclude<EmailDispatchStatus, 'pending'>
): Promise<void> {
  const path = `registrations/${registrationId}`;
  try {
    await updateDoc(doc(db, 'registrations', registrationId), {
      emailDispatchStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchMyRegistrations(ownerUid: string): Promise<RegistrationRecord[]> {
  const path = 'registrations';
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', ownerUid),
      orderBy('createdAt', 'desc'),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToRegistration(d.id, d.data()));
  } catch (error) {
    // Fallback if composite index is still building: fetch without orderBy and sort client-side
    try {
      const fallbackQ = query(
        collection(db, path),
        where('ownerUid', '==', ownerUid),
        limit(10)
      );
      const snap = await getDocs(fallbackQ);
      const rows = snap.docs.map((d) => mapDocToRegistration(d.id, d.data()));
      rows.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
      return rows;
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function lookupRegistrationByCode(
  code: string
): Promise<RegistrationRecord | null> {
  const normalized = code.trim();
  if (!VALIDATION.codeRegex.test(normalized)) {
    return null;
  }

  let registrationId = '';
  try {
    const codeSnap = await getDoc(doc(db, 'codes', normalized));
    if (!codeSnap.exists()) {
      return null;
    }
    registrationId = String(codeSnap.data().registrationId || '');
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `codes/${normalized}`);
  }

  if (!registrationId) return null;

  try {
    const regSnap = await getDoc(doc(db, 'registrations', registrationId));
    if (!regSnap.exists()) {
      return null;
    }
    return mapDocToRegistration(regSnap.id, regSnap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `registrations/${registrationId}`);
  }
}

export async function listAllRegistrationsAdmin(): Promise<RegistrationRecord[]> {
  const path = 'registrations';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToRegistration(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function approveEntryPermanently(
  registrationId: string,
  adminUid?: string | null,
  adminEmail?: string | null
): Promise<void> {
  const path = `registrations/${registrationId}`;
  const payload: Record<string, unknown> = {
    entryApproved: true,
    approvedByEmail: adminEmail || 'gate-admin@gvs2027.local',
    approvedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (adminUid) {
    payload.approvedByUid = adminUid;
  }
  try {
    await updateDoc(doc(db, 'registrations', registrationId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkIsAuthorizedAdmin(uid: string, email?: string | null): Promise<boolean> {
  if (email?.toLowerCase() === 'forgiveme0999@gmail.com') {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function formatTimestamp(ts?: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  try {
    return ts.toDate().toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return 'Recorded';
  }
}
