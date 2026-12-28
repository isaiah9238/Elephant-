# Firestore Zero-Trust Security Specification (`security_spec.md`)

## 1. Data Invariants & Master Relationship Mapping

1. **Default-Deny Global Safety Net**: Any path outside `/sanctuaries/{userId}` and `/sanctuaries/{userId}/variations/{variationId}` (including `/test/connection`) is unconditionally denied (`allow read, write: if false;`).
2. **Verified Owner Isolation & Zero PII**:
   - All reads and writes require a signed-in user with `request.auth.token.email_verified == true`.
   - No PII (`email`, `phone`, `address`) is stored in any document.
   - `/sanctuaries/{userId}` is accessible exclusively when `isValidId(userId)`, `request.auth.uid == userId`, and `ownerId == request.auth.uid`. Collection-wide `list` on `/sanctuaries` is forbidden.
3. **Master Gate & Atomic Consistency (`/sanctuaries/{userId}/variations/{variationId}`)**:
   - Variations belong to a parent `/sanctuaries/{userId}` document.
   - Creating a variation requires `getAfter(/databases/$(database)/documents/sanctuaries/$(userId)).data.ownerId == request.auth.uid` so orphaned subcollection writes are impossible (supporting both pre-existing parent sanctuaries and atomic batch initialization).
   - Reading, listing, updating, or deleting variations requires active parent sanctuary ownership (`get(/databases/$(database)/documents/sanctuaries/$(userId)).data.ownerId == request.auth.uid`) and `resource.data.ownerId == request.auth.uid`.
4. **Immutable & Temporal Fields**:
   - `ownerId` and `createdAt` cannot change after creation.
   - `createdAt == request.time` on `create`, and `updatedAt == request.time` on both `create` and `update`.

---

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return `PERMISSION_DENIED`)

1. **Payload 01 — Unauthenticated Write**: `auth: null`, valid `UserSanctuary` body at `/sanctuaries/user_alice`.
2. **Payload 02 — Unverified Email Spoof**: `auth: { uid: "user_alice", email_verified: false }`, valid `UserSanctuary` body at `/sanctuaries/user_alice`.
3. **Payload 03 — Cross-User Path / Owner Spoofing**: `auth: { uid: "user_mallory", email_verified: true }`, writing `ownerId: "user_alice"` to `/sanctuaries/user_alice`.
4. **Payload 04 — Shadow / Ghost Field Injection**: Adding `"isAdmin": true` alongside valid `UserSanctuary` fields on `create` or `update`.
5. **Payload 05 — ID Poisoning (Path Variable Overflow/Special Chars)**: Target document ID containing spaces/slashes or `> 128` characters (`/sanctuaries/user_alice/variations/bad..id$%`).
6. **Payload 06 — Denial-of-Wallet Oversized String**: `motherMessage` exceeding `maxLength: 480` characters (e.g. 5,000-char payload).
7. **Payload 07 — Array Overflow & Element Type Poisoning**: `motherBlessingLines` with 6 elements or a numeric element `[12345]`.
8. **Payload 08 — Invalid Chime Note Enum Injection**: `daveMelodyNoteIds` containing `["C5", "F#9", "G5", "C6"]` outside Raga Hamsadhwani allowlist.
9. **Payload 09 — Client Timestamp Forgery**: `createdAt` or `updatedAt` set to a past or future timestamp (`request.time - 60s`) instead of `request.time`.
10. **Payload 10 — Immortal Field Tampering on Update**: Modifying `createdAt` or `ownerId` during `update` on `/sanctuaries/user_alice`.
11. **Payload 11 — Orphaned Subcollection Creation**: Creating `/sanctuaries/user_alice/variations/var_1` when `/sanctuaries/user_alice` does not exist in `db` or batch `after` state.
12. **Payload 12 — Cross-User List / Blanket Read Scraping**: Authenticated verified `user_mallory` attempting `get` on `/sanctuaries/user_alice` or `list` on `/sanctuaries/user_alice/variations`.

---

## 3. Red Team Audit Conflict Report

- **Collection `/sanctuaries/{userId}`**:
  - *Identity Spoofing*: Blocked (`request.auth.uid == userId && data.ownerId == request.auth.uid && incoming().ownerId == existing().ownerId`).
  - *Shadow Update*: Blocked (`data.keys().hasOnly(...)` in `isValidUserSanctuary` + `affectedKeys().hasOnly(...)` in every update action branch).
  - *Email Spoofing*: Blocked (`request.auth.token.email_verified == true` required on every read/write).
  - *Value Poisoning*: Blocked (`isValidUserSanctuary(incoming())` wraps the entire `allow update` expression).
  - *Query Scraping*: Blocked (`allow list` omitted altogether; only owner `allow get` permitted).
- **Subcollection `/sanctuaries/{userId}/variations/{variationId}`**:
  - *Identity & Parent Sync*: Blocked without parent `/sanctuaries/{userId}` owned by `request.auth.uid` (`getAfter` on create, `get` on read/update/delete).
  - *Shadow Update & Value Poisoning*: Blocked (`isValidSavedVariation(incoming())` wraps `allow update` + strict `affectedKeys().hasOnly(...)`).
  - *Query Trust Test*: Passed (`allow list` enforces `request.auth.uid == userId`, `resource.data.ownerId == request.auth.uid`, and parent Master Gate ownership).
