# Security Specification — Caderno & Caixa

## 1. Data Invariants
1. Every `Sale`, `FiadoEntry`, and `ExpenseEntry` MUST belong to a verified authenticated user (`ownerId == request.auth.uid`), and `/users/{ownerId}` MUST exist before creating records, or ownership is strictly bound to `request.auth.uid`.
2. `UserProfile` documents at `/users/{userId}` contain PII (`email`) and MUST only be readable and writable by `request.auth.uid == userId`.
3. `createdAt` and `updatedAt` MUST equal `request.time` on create; `createdAt` and `ownerId` are immutable on update, and `updatedAt` MUST equal `request.time` on update.
4. `FiadoEntry` cannot have `paidAmount > amount` or `paidAmount < 0`. Once `status == 'pagou'` is reached (terminal state), subsequent updates are rejected.
5. All string fields enforce `.size()` bounds and IDs match `^[a-zA-Z0-9_\-]+$`.
6. Every `allow list` query MUST restrict `resource.data.ownerId == request.auth.uid`.

## 2. Dirty Dozen Attack Payloads
1. Unauthenticated read/write to `/sales/sale1`.
2. Creating `/sales/sale1` with `ownerId` set to another user's UID.
3. Creating `/sales/sale1` with an extra shadow field `isVerified: true`.
4. Creating `/sales/sale1` with negative `amount: -50`.
5. Creating `/sales/sale1` with a forged past `createdAt` timestamp instead of server timestamp.
6. Updating `/sales/sale1` to change `ownerId` or `createdAt`.
7. Updating `/fiados/fiado1` when `status` is already `'pagou'`.
8. Updating `/fiados/fiado1` with `paidAmount` greater than `amount`.
9. Injecting a 2KB oversized document ID into `/fiados/{fiadoId}`.
10. Injecting a 500-char string into `description` (exceeding maxLength 160/200).
11. Listing `/sales` or `/fiados` without filtering by `ownerId == request.auth.uid`.
12. Reading another user's `/users/{otherUserId}` PII document.
