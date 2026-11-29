# Security Specification — GharSetu Odisha

## 1. Data Invariants
1. **Owner-User Isolation**: Private user PII (`mobile`, `email`) in `/users/{userId}` and verification documents in `/owner_verifications/{verificationId}` are readable only by the authenticated owner (`request.auth.uid == userId`) or an administrator (`isAdmin()`).
2. **Public vs Private Contact Boundary**: Public `/properties/{propertyId}` documents never carry raw phone numbers; phone/WhatsApp contacts reside in `/property_contacts/{propertyId}` with `allow list: if false` so bulk scraping is blocked while single-property contact retrieval respects `showPhone` / `allowWhatsApp`.
3. **Immutable Ownership & Temporal Integrity**: Property `ownerId` and `createdAt` cannot be modified after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **No Self-Verified Escalation**: Owners cannot set `identityVerified`, `propertyVerified`, `trustedOwner`, or `suspended` on `/users/{userId}` or `/properties/{propertyId}.propertyVerified`. Only administrators can approve verification or moderation states.
5. **Public Discovery Without Login**: Visitors can read published/rented/expired/paused listings (`status in ['published', 'rented', 'expired', 'paused']`) and submit enquiries (`status == 'new'`) or reports (`status == 'open'`) without signing in, subject to strict field allowlists, size limits, and parent property existence checks.
6. **Admin Bootstrapping**: Initial admin access checks `request.auth.token.email_verified == true` alongside either the bootstrapped admin email or `/admins/{request.auth.uid}` existence.
7. **Immutable Audit & History Logs**: `/properties/{propertyId}/history/{historyId}` and `/audit_logs/{logId}` prohibit updates and deletes.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Property Create**: Authenticated User A creates `/properties/p1` with `ownerId: "userB"`.
2. **Self-Verification Escalation**: Authenticated Owner sets `identityVerified: true` or `propertyVerified: true` on `/users/{uid}` or `/properties/{id}`.
3. **Ghost Field Shadow Update**: Owner updates `/properties/p1` adding an undeclared field `isSponsored: true`.
4. **PII Read Leak**: Authenticated User B attempts `get` or `list` on `/users/userA` or `/owner_verifications/v1`.
5. **Contact Scraping List**: Visitor attempts `list` on `/property_contacts`.
6. **Enquiry Status Hijack**: Unauthenticated visitor creates `/enquiries/e1` with `status: "interested"` instead of `"new"`.
7. **Enquiry Snooping**: User B attempts `list` on `/enquiries` without filtering by their own `ownerUid`.
8. **Invalid ID Poisoning**: Attacker creates `/properties/../../bad$id` or a 500-char document ID.
9. **Timestamp Forgery**: Owner creates `/properties/p1` with backdated `createdAt` not equal to `request.time`.
10. **Owner Hijack on Update**: Owner updates `/properties/p1` attempting to mutate `ownerId` or `createdAt`.
11. **History Tampering**: Owner attempts `update` or `delete` on `/properties/p1/history/h1`.
12. **Unverified Email Admin Spoof**: Attacker signs in with admin email where `email_verified == false` and attempts admin moderation.
