import { describeDeadline } from './deadline';

const NOW = new Date('2026-12-01T12:00:00Z');

describe('describeDeadline', () => {
  it.each([
    ['2026-12-01T11:59:00Z', 'Overdue', 'negative'],
    ['2026-12-02T12:00:00Z', '1 day left', 'warning'],
    ['2026-12-06T12:00:00Z', '5 days left', 'warning'],
    ['2026-12-21T12:00:00Z', '20 days left', 'neutral'],
  ])('describes %s as %s', (dueAt, label, tone) => {
    expect(describeDeadline(dueAt, NOW)).toEqual({ label, tone });
  });
});
