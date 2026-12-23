import { CaseSummary, isOpen } from '../disputes/dispute-models';

export const PAGE_SIZE = 25;

const SORT_KEYS = ['reference', 'customer', 'amount', 'opened', 'deadline'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export interface Sort {
  readonly key: SortKey;
  readonly descending: boolean;
}

/** What a case worker asks the list to show. It lives in the address of the page. */
export interface CaseListQuery {
  readonly closed: boolean;
  readonly search: string;
  readonly merchant: string;
  readonly sort: Sort;
  readonly page: number;
}

export interface CaseListView {
  readonly rows: readonly CaseSummary[];
  readonly total: number;
  readonly page: number;
  readonly pageCount: number;
}

const collator = new Intl.Collator('de', { numeric: true, sensitivity: 'base' });

const COMPARE: Record<SortKey, (a: CaseSummary, b: CaseSummary) => number> = {
  reference: (a, b) => collator.compare(a.reference, b.reference),
  customer: (a, b) => collator.compare(a.customerName, b.customerName),
  amount: (a, b) => a.claimedCents - b.claimedCents,
  opened: (a, b) => Date.parse(a.openedAt) - Date.parse(b.openedAt),
  // Closed cases have no deadline.
  deadline: (a, b) => Date.parse(a.dueAt ?? a.openedAt) - Date.parse(b.dueAt ?? b.openedAt),
};

/** Open cases start with the most urgent one, closed cases with the newest. */
export function defaultSort(closed: boolean): Sort {
  return closed ? { key: 'opened', descending: true } : { key: 'deadline', descending: false };
}

/** Reads a sort order such as "amount" or "-amount" (descending) from the address. */
export function parseSort(value: string | undefined, closed: boolean): Sort {
  const descending = value?.startsWith('-') ?? false;
  const key = SORT_KEYS.find((candidate) => candidate === value?.replace(/^-/, ''));
  return key ? { key, descending } : defaultSort(closed);
}

export function formatSort({ key, descending }: Sort): string {
  return descending ? `-${key}` : key;
}

export function parsePage(value: string | undefined): number {
  const page = Number(value);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function selectCases(cases: readonly CaseSummary[], query: CaseListQuery): CaseListView {
  const words = normalize(query.search).split(/\s+/).filter(Boolean);
  const matches = cases.filter(
    (row) =>
      isOpen(row.status) !== query.closed &&
      (query.merchant === '' || row.merchantName === query.merchant) &&
      matchesAll(row, words),
  );
  const factor = query.sort.descending ? -1 : 1;
  matches.sort((a, b) => factor * COMPARE[query.sort.key](a, b));

  const pageCount = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(query.page, pageCount);
  return {
    rows: matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: matches.length,
    page,
    pageCount,
  };
}

export function listMerchants(cases: readonly CaseSummary[]): string[] {
  return [...new Set(cases.map(({ merchantName }) => merchantName))].sort(collator.compare);
}

function matchesAll(row: CaseSummary, words: readonly string[]): boolean {
  const text = normalize(
    [row.reference, row.customerName, row.itemName, row.merchantName].join(' '),
  );
  return words.every((word) => text.includes(word));
}

/** Ignores case and accents, so "muller" also finds "Müller". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
