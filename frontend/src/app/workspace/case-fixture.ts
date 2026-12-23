import { CaseDetail } from '../disputes/dispute-models';

/** A made-up case for tests. */
export function createCase(changes: Partial<CaseDetail> = {}): CaseDetail {
  return {
    id: 'case-1',
    reference: 'RS-TEST22',
    status: 'in_review',
    invoiceStatus: 'paused',
    version: 3,
    customerName: 'Mira Vogel',
    merchantName: 'Nordlicht Outdoor',
    itemName: 'Trail running shoes',
    orderNumber: 'ORD-10482',
    orderTotalCents: 8990,
    claimedCents: 8990,
    orderedOn: '2026-11-01',
    returnedOn: '2026-11-20',
    openedAt: '2026-12-01T10:00:00Z',
    dueAt: '2026-12-21T10:00:00Z',
    description: 'I sent the shoes back.',
    documents: [],
    decisions: [],
    events: [],
    analysis: {
      engine: 'demo-rules',
      finishedAt: '2026-12-01T10:00:05Z',
      result: {
        findings: [],
        suggestion: {
          outcome: 'request_information',
          rationale: 'Evidence is missing.',
          policyRules: [],
        },
        draftReply: 'Hello Mira, we still need the refund confirmation.',
        unreadFilenames: [],
      },
    },
    ...changes,
  };
}
