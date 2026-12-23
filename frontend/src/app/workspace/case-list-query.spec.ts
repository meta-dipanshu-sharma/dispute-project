import { CaseSummary } from '../disputes/dispute-models';
import {
  CaseListQuery,
  defaultSort,
  formatSort,
  listMerchants,
  PAGE_SIZE,
  parsePage,
  parseSort,
  selectCases,
} from './case-list-query';

function createRow(changes: Partial<CaseSummary>): CaseSummary {
  return {
    id: 'case-1',
    reference: 'RS-AAAAAA',
    status: 'in_review',
    customerName: 'Mira Vogel',
    merchantName: 'Nordlicht Outdoor',
    itemName: 'Rain jacket',
    claimedCents: 1000,
    openedAt: '2026-12-01T10:00:00Z',
    dueAt: '2026-12-21T10:00:00Z',
    ...changes,
  };
}

const ALL_OPEN: CaseListQuery = {
  closed: false,
  search: '',
  merchant: '',
  sort: defaultSort(false),
  page: 1,
};
const mira = createRow({ id: 'mira', dueAt: '2026-12-22T10:00:00Z' });
const jurgen = createRow({
  id: 'jurgen',
  customerName: 'Jürgen Berg',
  merchantName: 'Kiezkaffee',
  claimedCents: 200,
});
const closed = createRow({ id: 'closed', status: 'accepted', dueAt: null });

function select(changes: Partial<CaseListQuery>): string[] {
  return selectCases([mira, jurgen, closed], { ...ALL_OPEN, ...changes }).rows.map(({ id }) => id);
}

describe('selectCases', () => {
  it('shows open cases by deadline, or only closed ones', () => {
    expect(select({})).toEqual(['jurgen', 'mira']);
    expect(select({ closed: true })).toEqual(['closed']);
  });

  it.each([
    ['jurgen', ['jurgen']],
    ['berg KIEZ', ['jurgen']],
    ['mira kiez', []],
  ])('finds "%s" in any column, without accents', (search, expected) => {
    expect(select({ search })).toEqual(expected);
  });

  it('combines the merchant filter with sorting', () => {
    expect(select({ merchant: 'Kiezkaffee' })).toEqual(['jurgen']);
    expect(select({ sort: { key: 'amount', descending: true } })).toEqual(['mira', 'jurgen']);
  });

  it('shows the last page when the address asks for a later one', () => {
    const rows = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => createRow({ id: String(i) }));
    const view = selectCases(rows, { ...ALL_OPEN, page: 9 });

    expect(view).toMatchObject({ page: 2, pageCount: 2, total: PAGE_SIZE + 1 });
    expect(view.rows).toHaveLength(1);
  });
});

describe('the address of the list', () => {
  it('round-trips a sort order and ignores unknown ones', () => {
    expect(parseSort('-amount', false)).toEqual({ key: 'amount', descending: true });
    expect(formatSort({ key: 'amount', descending: true })).toBe('-amount');
    expect(parseSort('nonsense', true)).toEqual(defaultSort(true));
  });

  it.each([
    ['3', 3],
    ['0', 1],
    ['x', 1],
    [undefined, 1],
  ])('reads page %s as %s', (value, page) => {
    expect(parsePage(value)).toBe(page);
  });
});

it('lists every merchant once', () => {
  expect(listMerchants([mira, jurgen, closed])).toEqual(['Kiezkaffee', 'Nordlicht Outdoor']);
});
