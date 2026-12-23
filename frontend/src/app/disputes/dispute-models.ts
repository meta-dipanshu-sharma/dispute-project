/** The shapes the API returns. Dates are ISO strings and amounts are whole cents. */

export type CaseStatus = 'in_review' | 'awaiting_information' | 'accepted' | 'rejected';
export type InvoiceStatus = 'paused' | 'adjusted' | 'payable';
export type Outcome = 'accept' | 'request_information' | 'reject';
export type FindingStatus = 'found' | 'missing' | 'contradictory';
export type Requirement = 'return_receipt' | 'return_delivery' | 'refund_confirmation';
export type Party = 'customer' | 'merchant';
export type Actor = 'customer' | 'case_worker' | 'assistant';

export interface DemoOrder {
  readonly orderNumber: string;
  readonly email: string;
  readonly itemName: string;
  readonly merchantName: string;
  readonly totalCents: number;
}

export interface NewDispute {
  readonly orderNumber: string;
  readonly email: string;
  readonly description: string;
  readonly claimedCents: number;
  readonly returnedOn: string;
  readonly files: readonly File[];
}

export interface CaseDocument {
  readonly id: string;
  readonly filename: string;
  readonly contentType: string;
  readonly sizeBytes: number;
  readonly uploadedBy: Party;
  readonly uploadedAt: string;
}

export interface CustomerMessage {
  readonly text: string;
  readonly sentAt: string;
}

export interface CustomerDispute {
  readonly reference: string;
  readonly accessToken: string;
  readonly status: CaseStatus;
  readonly invoiceStatus: InvoiceStatus;
  readonly orderNumber: string;
  readonly itemName: string;
  readonly merchantName: string;
  readonly claimedCents: number;
  readonly openedAt: string;
  readonly dueAt: string | null;
  readonly documents: readonly CaseDocument[];
  readonly messages: readonly CustomerMessage[];
}

export interface CaseSummary {
  readonly id: string;
  readonly reference: string;
  readonly status: CaseStatus;
  readonly customerName: string;
  readonly merchantName: string;
  readonly itemName: string;
  readonly claimedCents: number;
  readonly openedAt: string;
  readonly dueAt: string | null;
}

export interface Citation {
  readonly documentId: string;
  readonly filename: string;
  readonly page: number;
  readonly quote: string;
}

export interface Finding {
  readonly requirement: Requirement;
  readonly status: FindingStatus;
  readonly explanation: string;
  readonly citation: Citation | null;
}

export interface PolicyRule {
  readonly id: string;
  readonly text: string;
}

export interface Suggestion {
  readonly outcome: Outcome;
  readonly rationale: string;
  readonly policyRules: readonly PolicyRule[];
}

export interface AnalysisResult {
  readonly findings: readonly Finding[];
  readonly suggestion: Suggestion;
  readonly draftReply: string;
  readonly unreadFilenames: readonly string[];
}

export interface Analysis {
  readonly engine: string;
  readonly finishedAt: string;
  readonly result: AnalysisResult;
}

/** What the server sends while it checks the evidence, one step at a time. */
export type CheckStep =
  | { readonly type: 'checking'; readonly requirement: Requirement }
  | { readonly type: 'finding'; readonly finding: Finding }
  | { readonly type: 'suggestion'; readonly suggestion: Suggestion }
  | { readonly type: 'draft'; readonly text: string }
  | { readonly type: 'finished' }
  | { readonly type: 'failed'; readonly message: string };

export interface CaseDecision {
  readonly id: string;
  readonly outcome: Outcome;
  readonly reply: string;
  /** What the assistant wrote, if there was a finished check. */
  readonly draftReply: string | null;
  readonly decidedAt: string;
}

export interface AuditEvent {
  readonly id: number;
  readonly at: string;
  readonly actor: Actor;
  readonly summary: string;
}

export interface CaseDetail extends CaseSummary {
  readonly version: number;
  readonly invoiceStatus: InvoiceStatus;
  readonly orderNumber: string;
  readonly orderTotalCents: number;
  readonly orderedOn: string;
  readonly returnedOn: string;
  readonly description: string;
  readonly documents: readonly CaseDocument[];
  /** Empty until someone checks the evidence, and again after new files arrive. */
  readonly analysis: Analysis | null;
  readonly decisions: readonly CaseDecision[];
  readonly events: readonly AuditEvent[];
}

export interface NewDecision {
  readonly outcome: Outcome;
  readonly reply: string;
  readonly caseVersion: number;
}

export function isOpen(status: CaseStatus): boolean {
  return status === 'in_review' || status === 'awaiting_information';
}
