import { Component, signal } from '@angular/core';
import { email, form, FormField, required } from '@angular/forms/signals';

import preview from '../../../../../.storybook/preview';
import { Control, ControlErrors } from './control-errors';

@Component({
  selector: 'da-form-field-example',
  imports: [Control, ControlErrors, FormField],
  template: `
    <div class="field">
      <label for="email">Email address</label>
      <input id="email" type="email" daControl hint="email-hint" [formField]="emailForm.email" />
      <p id="email-hint" class="field-hint">The one you ordered with.</p>
      <da-control-errors id="email-error" [field]="emailForm.email" />
    </div>
  `,
})
class FormFieldExample {
  protected readonly emailForm = form(signal({ email: '' }), (path) => {
    required(path.email, { message: 'Enter your email address.' });
    email(path.email, { message: 'Enter an address like name@example.com.' });
  });
}

const meta = preview.meta({ title: 'Form field', component: FormFieldExample });

export const Untouched = meta.story({});
/** The message appears when someone leaves the field, not while they still type. */
export const WithError = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email address'), 'mira');
    await userEvent.tab();
    await canvas.findByText('Enter an address like name@example.com.');
  },
});
