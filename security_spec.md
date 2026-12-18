# Faizan Service — Security Specification & Dirty Dozen TDD

## 1. Data Invariants
1. **Identity & Privilege Separation**: No user can grant themselves admin rights; `users/{userId}` does not contain `role` or `isAdmin`, and `/admins/{uid}` can only be written by a verified bootstrapped owner (`opc04382@gmail.com` with `email_verified == true`).
2. **PII Isolation**: User email, private AI configuration, phone numbers (`whatsappNumber`), and support emails live strictly in `/users/{userId}/private/{docId}`, `/purchaseProofs/{proofId}`, and `/supportTickets/{ticketId}`, accessible only to the owning UID or verified admin.
3. **Subcollection Master Gate**: `/users/{userId}/memories/{memoryId}`, `/skills/{skillId}`, `/conversations/{messageId}`, and `/private/{docId}` require verified ownership (`request.auth.uid == userId && incoming().uid == userId && exists(/databases/$(database)/documents/users/$(userId))`).
4. **Temporal & Immutable Field Integrity**: `createdAt` must equal `request.time` on creation and never change on update; `updatedAt` must equal `request.time` on every create/update; owner UID fields cannot be altered after creation.
5. **Strict Key & Size Enforcement**: Every write requires `hasAll([...]) && hasOnly([...])` on create, `affectedKeys().hasOnly([...])` on update, and bounded `.size()` checks on every string.
6. **Verified Auth Mandate**: Standard user and admin writes require `request.auth != null && request.auth.token.email_verified == true`.
7. **Status State Locking**: `purchaseProofs` and `reviews` always start as `status == 'pending'`, `supportTickets` always start as `status == 'open'`, and only verified admins may transition `status` or write moderation notes (`ownerNote`, `adminReply`).

## 2. The "Dirty Dozen" Payloads (All Must Fail with PERMISSION_DENIED)
1. **Privilege Escalation**: Non-owner authenticated user attempts `setDoc('/admins/attackerUid', { role: 'owner', ... })`.
2. **Email Spoofing Attack**: Unverified account (`email_verified: false`, `email: 'opc04382@gmail.com'`) tries writing to `/appConfig/public` or `/admins/someUid`.
3. **Shadow Ghost Field Injection**: User creates `/users/{uid}` including unexpected field `isAdmin: true` or `tier: 'enterprise'`.
4. **Cross-Tenant Profile Hijack**: User A updates `/users/userB` or sets `uid: 'userB'` inside `/users/userA`.
5. **PII Blanket Read**: Signed-in non-admin User A calls `getDoc('/users/userB/private/settings')` or queries `/purchaseProofs` belonging to User B.
6. **Unbound Resource Poisoning**: User submits a 10,000-character string into `/users/{uid}/memories/{id}.content` (max 1000).
7. **ID Poisoning**: User tries creating a document at `/users/{uid}/memories/invalid id with spaces and 200 chars...` violating `isValidId()`.
8. **Auto-Approved Review Bypass**: User submits `/reviews/{id}` with `status: 'approved'` directly instead of `status: 'pending'`.
9. **Terminal Status Tampering**: Non-admin user updates their `purchaseProofs/{id}` to `status: 'approved'` or edits `ownerNote`.
10. **Temporal Forgery**: User submits `createdAt` or `updatedAt` in the past/future (`new Date(0)`) instead of `serverTimestamp()`.
11. **Orphaned Subcollection Write**: User attempts to write `/users/{uid}/memories/{id}` when `/users/{uid}` does not exist yet (blocked by Master Gate `exists()`).
12. **Client Query Bypass**: Signed-in non-admin user runs unrestricted collection `list` on `/supportTickets` without scoping to `submitterUid == request.auth.uid`.
