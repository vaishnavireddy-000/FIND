# FINDIT AI Security Specification & Dirty Dozen Threat Tests

## 1. Data Invariants
1. **Owner & Identity Integrity**: No user may create an item, secret, verification, message, or audit log with a `userId`, `claimantId`, `senderId`, or `actorId` different from `request.auth.uid`.
2. **Role Escalation Prevention**: Users creating `/users/{userId}` must have `role == 'member'` and cannot self-promote to `'admin'` or `'moderator'`.
3. **PII & Secret Isolation**:
   - `/users/{userId}/private/{docId}` is readable/writable strictly by `userId` or verified admin.
   - `/item_secrets/{itemId}` (serial numbers, wallet contents, private identifying marks, exact custody locations) is readable/writable strictly by the item's owner or verified admin. Claimants and public browsers cannot read `item_secrets`.
   - `/verifications/{id}/claimant_secrets/{secretId}` is readable/writable strictly by `claimantId` or verified admin. Finders cannot read claimant secret answers.
4. **Terminal State Locking**: Once a `recovery_cases` document reaches `'case_closed'` or a `verifications` document reaches `'Verified'`/`'Rejected'`, non-admin users cannot mutate the outcome.
5. **Immutable Audit Trail**: `audit_logs` records cannot be updated or deleted by any client.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unverified Admin Email Spoof**: User with `email_verified: false` and admin email attempts to read `/audit_logs`.
2. **Self-Assigned Admin Role**: New user attempts `setDoc(doc(db, 'users', uid), { ..., role: 'admin' })`.
3. **Shadow Field Injection on Item**: Authenticated owner adds undocumented key `isAdminVerified: true` on `items/{id}`.
4. **Cross-User Item Secret Theft**: Claimant attempts `getDoc(doc(db, 'item_secrets', foundItemId))` to read finder's hidden serial number/storage address.
5. **Finder Reading Claimant Answers**: Finder attempts `getDoc(doc(db, 'verifications', vId, 'claimant_secrets', 'answers'))`.
6. **ID Poisoning (1.5KB Document ID)**: Attacker attempts `setDoc(doc(db, 'items', 'a'.repeat(1500)), ...)`.
7. **Timestamp Forgery**: Attacker submits `createdAt: new Date('2020-01-01')` instead of `serverTimestamp()` (`request.time`).
8. **Blanket List Scraping on Notifications**: Attacker queries `collection(db, 'notifications')` without `where('userId', '==', uid)`.
9. **Unauthorized Message Injection**: Non-participant attempts `addDoc(collection(db, 'conversations', convId, 'messages'), ...)`.
10. **Outcome Tampering After Closure**: Claimant attempts to overwrite `recoveryStatus` after `case_closed` or forge `finderConfirmed: true`.
11. **Audit Log Deletion**: User attempts `deleteDoc(doc(db, 'audit_logs', logId))`.
12. **Unbounded Array Resource Exhaustion**: Attacker submits 500 image URLs in `images` array on `items/{id}`.
