# Security Specification — GVS Unofficial Farewell 2027

## 1. Data Invariants

1. **PII Isolation**: Attendee `registrations/{registrationId}` documents hold email, phone, and emergency contact details. Only the owning verified attendee (`ownerUid == request.auth.uid`) or a verified admin (`isAdmin()`) may read a registration document. List queries are strictly bounded by `ownerUid == request.auth.uid` for attendees and full list access only for `isAdmin()`.
2. **Unique 4-Digit Entry Codes**: Every registration reserves a matching document at `/codes/{uniqueCode}` atomically in the same transaction/batch, verified by `existsAfter()` / `getAfter()`, preventing duplicate 4-digit codes.
3. **Zero Tax Deduction & Fixed Fee**: `amount` must strictly equal `1299` and `taxDeduction` must strictly equal `0` on both create and update.
4. **Immutable Entry Approval Lock**: Once an admin sets `entryApproved` to `true`, **no one — including admins — can update or delete** that registration document ever again (`existing().entryApproved == false`). Attendees can never set `entryApproved` to `true` or alter `approvedByUid`, `approvedByEmail`, or `approvedAt`.
5. **No Deletes**: Registration documents and reserved entry codes cannot be deleted (`allow delete: if false`) to preserve a tamper-evident audit trail.
6. **Verified Identity**: All reads/writes require `request.auth != null` and `request.auth.token.email_verified == true`. Admin email checks strictly verify `request.auth.token.email_verified == true`.
7. **Server Timestamps**: `createdAt`, `updatedAt`, and `approvedAt` must equal `request.time`.

## 2. The Dirty Dozen Payloads (All Must Fail with `PERMISSION_DENIED`)

1. Unauthenticated read or write on `/registrations/reg_1`.
2. Verified attendee creating a registration with `ownerUid` set to another user's UID (Identity Spoofing).
3. Verified attendee creating a registration with `entryApproved: true` (State Shortcutting).
4. Verified attendee creating a registration with `amount: 1` or `taxDeduction: 50` (Amount/Fee Tampering).
5. Verified attendee creating a registration without an atomic `/codes/{uniqueCode}` document (Orphaned Record).
6. Verified attendee reading another user's `/registrations/{otherId}` (PII Leak).
7. Verified attendee injecting an undeclared shadow field `isVip: true` on create or update (Shadow Update).
8. Verified attendee creating a registration with unverified email (`email_verified: false`) matching the admin email (Email Spoofing).
9. Verified attendee attempting to set `entryApproved: true` during update (Privilege Escalation).
10. Admin attempting to uncheck `entryApproved` (`true -> false`) after approval is already locked (Terminal State Violation).
11. Admin attempting to modify `fullName`, `phone`, or delete a registration once `entryApproved == true` (Immutability Violation).
12. Creating a document with an oversized ID or 2KB `fullName` / invalid `phone` format (Resource Poisoning).
