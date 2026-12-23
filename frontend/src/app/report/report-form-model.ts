import { email, maxLength, minLength, required, schema, validate } from '@angular/forms/signals';
import { findFileProblem } from '@resolve/ui';

import { NewDispute } from '../disputes/dispute-models';

/** What people type. The amount stays text, so "89,90" and "89.90" both work. */
export interface ReportFormModel {
  orderNumber: string;
  email: string;
  amount: string;
  returnedOn: string;
  description: string;
  files: File[];
}

export const EMPTY_REPORT: ReportFormModel = {
  orderNumber: '',
  email: '',
  amount: '',
  returnedOn: '',
  description: '',
  files: [],
};

const ORDER_NUMBER = /^\s*ORD-\d{5}\s*$/i;
const AMOUNT = /^\s*(\d{1,6})(?:[.,](\d{1,2}))?\s*$/;

export const reportSchema = schema<ReportFormModel>((path) => {
  validate(path.orderNumber, ({ value }) =>
    ORDER_NUMBER.test(value())
      ? null
      : { kind: 'orderNumber', message: $localize`Enter an order number like ORD-10482.` },
  );
  required(path.email, { message: $localize`Enter the email address you ordered with.` });
  email(path.email, { message: $localize`Enter an email address like name@example.com.` });
  validate(path.amount, ({ value }) =>
    parseCents(value())
      ? null
      : { kind: 'amount', message: $localize`Enter an amount like 89.90.` },
  );
  required(path.returnedOn, { message: $localize`Enter the date you sent the item back.` });
  validate(path.returnedOn, ({ value }) =>
    value() > toIsoDate(new Date())
      ? { kind: 'future', message: $localize`The return date can't be in the future.` }
      : null,
  );
  required(path.description, { message: $localize`Describe what happened.` });
  minLength(path.description, 10, { message: $localize`Use at least 10 characters.` });
  maxLength(path.description, 2000, { message: $localize`Use up to 2000 characters.` });
  validate(path.files, ({ value }) => {
    const message = findFileProblem(value());
    return message ? { kind: 'files', message } : null;
  });
});

export function toNewDispute(model: ReportFormModel): NewDispute {
  return {
    orderNumber: model.orderNumber.trim().toUpperCase(),
    email: model.email.trim(),
    claimedCents: parseCents(model.amount) ?? 0,
    returnedOn: model.returnedOn,
    description: model.description.trim(),
    files: model.files,
  };
}

/** Reads an amount without floating point, which can't store 89.90 exactly. */
export function parseCents(text: string): number | null {
  const match = AMOUNT.exec(text);
  if (!match) {
    return null;
  }
  const [, euros, cents = ''] = match;
  return Number(euros) * 100 + Number(cents.padEnd(2, '0'));
}

/** The local calendar date, as a date input writes it. */
export function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}
