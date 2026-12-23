/**
 * @file firestore.rules.test.ts
 * @description Security test suite matrix covering the Dirty Dozen payloads
 * for GVS Unofficial Farewell 2027. Verify with Firebase Emulator Suite
 * when running locally (`firebase emulators:exec`).
 */

export const DIRTY_DOZEN_CASES = [
  {
    id: 1,
    name: 'Unauthenticated read on /registrations/reg_1',
    expect: 'PERMISSION_DENIED',
    reason: 'isVerified() rejects null request.auth.',
  },
  {
    id: 2,
    name: 'Owner UID spoofing on create',
    expect: 'PERMISSION_DENIED',
    reason: 'data.ownerUid == request.auth.uid enforced in isValidRegistrationCreate().',
  },
  {
    id: 3,
    name: 'Self-approving entry on create (entryApproved: true)',
    expect: 'PERMISSION_DENIED',
    reason: 'isValidRegistrationCreate() strictly requires entryApproved == false.',
  },
  {
    id: 4,
    name: 'Amount tampering (amount: 1) or tax deduction (taxDeduction: 50)',
    expect: 'PERMISSION_DENIED',
    reason: 'isValidRegistrationBase() strictly requires amount == 1299 && taxDeduction == 0.',
  },
  {
    id: 5,
    name: 'Orphaned registration without atomic /codes/{uniqueCode}',
    expect: 'PERMISSION_DENIED',
    reason: 'existsAfter() and getAfter() verify atomic code reservation in the same batch/transaction.',
  },
  {
    id: 6,
    name: 'Cross-user PII read on /registrations/{otherId}',
    expect: 'PERMISSION_DENIED',
    reason: 'allow get and allow list restrict non-admins to existing().ownerUid == request.auth.uid.',
  },
  {
    id: 7,
    name: 'Shadow field injection (isVip: true)',
    expect: 'PERMISSION_DENIED',
    reason: 'data.keys().hasOnly([...]) strictly rejects undeclared properties.',
  },
  {
    id: 8,
    name: 'Unverified email spoofing admin account',
    expect: 'PERMISSION_DENIED',
    reason: 'isVerified() and isAdmin() enforce request.auth.token.email_verified == true.',
  },
  {
    id: 9,
    name: 'Attendee self-escalating entryApproved to true on update',
    expect: 'PERMISSION_DENIED',
    reason: 'Only Action 4 (guarded by isAdmin()) permits entryApproved: true.',
  },
  {
    id: 10,
    name: 'Admin unchecking entryApproved (true -> false)',
    expect: 'PERMISSION_DENIED',
    reason: 'allow update requires existing().entryApproved == false unconditionally.',
  },
  {
    id: 11,
    name: 'Admin modifying or deleting an approved registration',
    expect: 'PERMISSION_DENIED',
    reason: 'allow update checks existing().entryApproved == false; allow delete is false.',
  },
  {
    id: 12,
    name: 'Resource poisoning (oversized ID, 2KB fullName, invalid phone)',
    expect: 'PERMISSION_DENIED',
    reason: 'isValidId(), .size() bounds, and regex guards reject malformed or oversized payloads.',
  },
] as const;
