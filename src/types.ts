import type { Timestamp } from 'firebase/firestore';

export type PaymentStatus = 'pending' | 'paid';
export type PaymentMethod = 'none' | 'upi_qr' | 'upi_redirect' | 'gateway';
export type EmailDispatchStatus = 'pending' | 'sent' | 'manual_receipt';

export type AppPage = 'overview' | 'register' | 'invoice' | 'mypass' | 'admin';

export const ADMIN_TRIGGER_NAME = 'admin@farewell2027';
export const ADMIN_EMAIL = 'forgiveme0999@gmail.com';

// Verbatim validation constants synchronized with firebase-blueprint.json & firestore.rules
export const VALIDATION = {
  fullNameMin: 2,
  fullNameMax: 80,
  emailMax: 120,
  emailRegex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phoneRegex: /^[6-9][0-9]{9}$/,
  utrMax: 48,
  codeRegex: /^[0-9]{4}$/,
  invoiceRegex: /^GVS-2027-[0-9]{4}$/,
  passAmountInr: 1299,
  taxDeductionInr: 0,
} as const;

export const EVENT_DETAILS = {
  heading: 'UNOFF FAREWELL REGISTRATION 2027 GVS',
  brandMark: 'GVS 2027',
  emailTitle: 'GVS UNOFFICIAL FAREWELL',
  dateDisplay: '9 January 2027',
  dateShort: '9/1/2027',
  timeDisplay: '6:00 PM – 11:00 PM',
  venue: 'Vijay Vilas, Rewa',
  dressCode: 'Formal Black & Gold',
  passAmountInr: 1299,
  taxDeductionInr: 0,
} as const;

export const HERO_IMAGE_PATH = '/assets/aistudio/image_b84a4d71.png';
export const DRESS_IMAGE_PATH = '/assets/aistudio/image_55323520.png';

export interface RegistrationRecord {
  id: string;
  ownerUid: string;
  fullName: string;
  email: string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  invoiceNumber: string;
  amount: number;
  taxDeduction: number;
  uniqueCode: string;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  utrReference: string;
  entryApproved: boolean;
  approvedByUid?: string;
  approvedByEmail?: string;
  approvedAt?: Timestamp | null;
  emailDispatchStatus: EmailDispatchStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RegistrationFormInput {
  fullName: string;
  email: string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

export interface PublicAppConfig {
  payment: {
    upiId: string;
    payeeName: string;
    gatewayUrl: string;
    amount: number;
    taxDeduction: number;
  };
  emailConfigured: boolean;
}
