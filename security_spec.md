# Security Specification — Espectro Adulto (Firestore)

## 1. Data Invariants
1. **Zero PII in Analytics**: `visit_events/{eventId}` stores strictly anonymous metadata (`dateKey`, `deviceType`, `isStandalone`, `createdAt`) and forbids any shadow/extra fields.
2. **Strict Append-Only Immutability**: Visit events cannot be updated after creation (`allow update: if false`).
3. **Owner-Only Read & Delete**: Only the verified owner account (`request.auth.token.email == 'necroinhofcar@gmail.com'` with `request.auth.token.email_verified == true`) may read, list, or delete `visit_events`.
4. **Server Timestamp Enforcement**: `createdAt` must strictly equal `request.time`.
5. **Path Variable Hardening**: `eventId` must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.

## 2. The Dirty Dozen Payloads (All Must Return PERMISSION_DENIED)
1. **Shadow Field Injection**: `{ dateKey: "2026-11-28", deviceType: "mobile", isStandalone: false, createdAt: serverTimestamp(), email: "leak@example.com" }`
2. **Invalid Date Format**: `{ dateKey: "28/11/2026", deviceType: "mobile", isStandalone: false, createdAt: serverTimestamp() }`
3. **Forged Client Timestamp**: `{ dateKey: "2026-11-28", deviceType: "mobile", isStandalone: false, createdAt: "2020-01-01T00:00:00Z" }`
4. **Invalid Device Enum**: `{ dateKey: "2026-11-28", deviceType: "tablet-hack", isStandalone: false, createdAt: serverTimestamp() }`
5. **Wrong Boolean Type**: `{ dateKey: "2026-11-28", deviceType: "mobile", isStandalone: "true", createdAt: serverTimestamp() }`
6. **Missing Required Field**: `{ dateKey: "2026-11-28", deviceType: "mobile", createdAt: serverTimestamp() }`
7. **ID Poisoning (>128 chars or special chars)**: Writing to `visit_events/../../admins/evil` or 200-char ID.
8. **Update Tampering**: Attempting `updateDoc` on an existing `visit_events/{id}` document (even as admin).
9. **Unauthenticated Read / Scraping**: Anonymous user calling `getDocs(collection(db, 'visit_events'))`.
10. **Non-Admin Authenticated Read**: Regular Google user (`other@gmail.com`, verified) calling `getDocs` or `getDoc` on `visit_events`.
11. **Unverified Admin Email Spoof**: User with `email == 'necroinhofcar@gmail.com'` but `email_verified == false` calling `getDocs` or `deleteDoc`.
12. **Unauthorized Delete**: Non-admin user attempting `deleteDoc` on `visit_events/{id}`.
