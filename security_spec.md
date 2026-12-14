# Security Specification — Personal AI Agent

## 1. Data Invariants
1. Every document across `users`, `conversations`, `conversations/{id}/messages`, `memories`, `tasks`, `reminders`, `notes`, `calendar_events`, and `activity_logs` is strictly owned by a single verified user (`request.auth.uid`) with `email_verified == true`.
2. `users/{userId}` contains PII (`email`) and prohibits `list` operations; `get` and `write` are restricted exclusively to `userId == request.auth.uid`.
3. `conversations/{conversationId}/messages/{messageId}` enforces Master Gate parent ownership check (`get(/databases/$(database)/documents/conversations/$(conversationId)).data.userId == request.auth.uid`) and validates `conversationId` matches path wildcard.
4. `tasks` with `status == 'archived'` and `calendar_events` with `status == 'cancelled'` are terminal-locked against subsequent updates.
5. `activity_logs` are append-only (`allow update: if false;`) to protect audit history.
6. All `createdAt` and `updatedAt` timestamps must equal `request.time`, and `userId` / `uid` / `createdAt` are immutable after creation.
7. All document IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`, and all strings/arrays have explicit `.size()` bounds.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated Create (`tasks`)**: `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Spoof (`tasks`)**: `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **Cross-Tenant Ownership Spoof (`memories`)**: User A sends `userId: "userB"` on create -> `PERMISSION_DENIED`.
4. **Shadow Field Injection (`users`)**: User adds `{ isAdmin: true, role: "admin" }` -> `PERMISSION_DENIED` via `hasOnly`.
5. **PII Directory Scrape (`users`)**: User runs `list` query on `/users` -> `PERMISSION_DENIED` (`allow list: if false`).
6. **Cross-Tenant List Without Filter (`tasks`)**: User lists `/tasks` with another user's `userId` -> `PERMISSION_DENIED`.
7. **Orphan / Hijacked Message (`conversations/{id}/messages`)**: User A inserts message into User B's `conversationId` -> `PERMISSION_DENIED` via Master Gate `get()`.
8. **ID Poisoning (`notes`)**: Document ID longer than 128 chars or containing invalid symbols -> `PERMISSION_DENIED` via `isValidId()`.
9. **Resource Exhaustion / Denial of Wallet (`notes`)**: `tags` array with 15 items or `tags[0]` non-string -> `PERMISSION_DENIED`.
10. **Immutable Timestamp Tampering (`reminders`)**: Client sets `createdAt` to past timestamp or alters `createdAt` on update -> `PERMISSION_DENIED`.
11. **Terminal State Bypass (`calendar_events`)**: Client attempts to update an event whose existing `status == 'cancelled'` -> `PERMISSION_DENIED`.
12. **Audit Log Tampering (`activity_logs`)**: Client attempts `update` on an existing `activity_logs` doc -> `PERMISSION_DENIED`.
