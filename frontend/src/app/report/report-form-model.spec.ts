import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';

import { EMPTY_REPORT, parseCents, ReportFormModel, reportSchema } from './report-form-model';
import { toIsoDate, toNewDispute } from './report-form-model';

const VALID: ReportFormModel = {
  orderNumber: ' ord-10482 ',
  email: 'mira@example.com',
  amount: '89,90',
  returnedOn: '2026-01-15',
  description: 'I sent the shoes back.',
  files: [],
};

function createForm(model: ReportFormModel) {
  return TestBed.runInInjectionContext(() => form(signal(model), reportSchema));
}

describe('parseCents', () => {
  it.each([
    ['89.90', 8990],
    ['89,9', 8990],
    [' 89 ', 8900],
    ['0.29', 29],
  ])('reads %s', (text, cents) => {
    expect(parseCents(text)).toBe(cents);
  });

  it.each(['', 'abc', '-5', '1.234,50', '5.999'])('refuses "%s"', (text) => {
    expect(parseCents(text)).toBeNull();
  });
});

describe('reportSchema', () => {
  it('accepts a complete report', () => {
    expect(createForm(VALID)().valid()).toBe(true);
  });

  it('asks for every required field', () => {
    const report = createForm(EMPTY_REPORT);

    for (const field of [
      report.orderNumber,
      report.email,
      report.amount,
      report.returnedOn,
      report.description,
    ]) {
      expect(field().invalid()).toBe(true);
    }
    expect(report.files().valid()).toBe(true);
  });

  it('refuses an amount of zero, a future date and a wrong file type', () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const report = createForm({
      ...VALID,
      amount: '0',
      returnedOn: toIsoDate(tomorrow),
      files: [new File(['x'], 'macro.docm')],
    });

    expect(report.amount().invalid()).toBe(true);
    expect(report.returnedOn().errors()[0]?.message).toContain('future');
    expect(report.files().errors()[0]?.message).toContain('macro.docm');
  });
});

it('cleans up what people typed before sending it', () => {
  expect(toNewDispute(VALID)).toMatchObject({ orderNumber: 'ORD-10482', claimedCents: 8990 });
});
