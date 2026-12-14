/**
 * Security Rules Verification Specification (Dirty Dozen Adversarial Suite)
 * Documents expected PERMISSION_DENIED outcomes for every attack vector against firestore.rules.
 */

export interface DirtyDozenCase {
  id: string;
  collection: string;
  attackVector: string;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 'DD-01',
    collection: 'tasks',
    attackVector: 'Unauthenticated create without request.auth',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() requires request.auth != null',
  },
  {
    id: 'DD-02',
    collection: 'tasks',
    attackVector: 'Unverified email spoof (email_verified == false)',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isVerifiedUser() enforces request.auth.token.email_verified == true',
  },
  {
    id: 'DD-03',
    collection: 'memories',
    attackVector: 'Cross-tenant ownership spoof (userId != request.auth.uid)',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidMemoryItem checks data.userId == request.auth.uid',
  },
  {
    id: 'DD-04',
    collection: 'users',
    attackVector: 'Shadow field injection (isAdmin: true)',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidUserProfile enforces keys().hasOnly([...])',
  },
  {
    id: 'DD-05',
    collection: 'users',
    attackVector: 'PII directory scraping via collection list query',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'users match block sets allow list: if false',
  },
  {
    id: 'DD-06',
    collection: 'tasks',
    attackVector: 'Cross-tenant list query without userId filter',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list checks existing().userId == request.auth.uid',
  },
  {
    id: 'DD-07',
    collection: 'conversations/messages',
    attackVector: 'Hijacked message write into another user conversation',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'Master Gate get(/conversations/$(conversationId)).data.userId == request.auth.uid',
  },
  {
    id: 'DD-08',
    collection: 'notes',
    attackVector: 'Oversized or invalid document ID poisoning',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidId(noteId) enforces <= 128 chars and ^[a-zA-Z0-9_\\-]+$',
  },
  {
    id: 'DD-09',
    collection: 'notes',
    attackVector: 'Unbounded tags array (>10 elements) or non-string first element',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidNoteItem enforces data.tags.size() <= 10 and tags[0] is string',
  },
  {
    id: 'DD-10',
    collection: 'reminders',
    attackVector: 'Client-forged createdAt timestamp or mutation of createdAt',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().createdAt == request.time on create, == existing().createdAt on update',
  },
  {
    id: 'DD-11',
    collection: 'calendar_events',
    attackVector: 'Updating a cancelled (terminal state) event',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'allow update checks existing().status != "cancelled"',
  },
  {
    id: 'DD-12',
    collection: 'activity_logs',
    attackVector: 'Mutating an immutable audit log entry',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByRule: 'activity_logs sets allow update: if false',
  },
];
