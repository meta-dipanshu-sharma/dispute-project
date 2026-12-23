import { Component, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';

import preview from '../../../../../.storybook/preview';
import { Control } from '../form-field/control-errors';
import { SubmitButton } from './submit-button';

@Component({
  selector: 'da-submit-button-example',
  imports: [Control, FormField, FormRoot, SubmitButton],
  template: `
    <form [formRoot]="replyForm" style="display: grid; gap: 1rem">
      <div class="field">
        <label for="name">Name</label>
        <input id="name" daControl [formField]="replyForm.name" />
      </div>
      <da-submit-button [form]="replyForm" label="Send" busyLabel="Sending…" />
    </form>
  `,
})
class SubmitButtonExample {
  protected readonly replyForm = form(
    signal({ name: '' }),
    (path) => {
      required(path.name, { message: 'Enter your name.' });
    },
    { submission: { action: () => new Promise<undefined>(() => undefined) } },
  );
}

const meta = preview.meta({ title: 'Submit button', component: SubmitButtonExample });

export const SomethingMissing = meta.story({});
export const Ready = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Name'), 'Mira');
  },
});
export const Sending = meta.story({
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Name'), 'Mira');
    await userEvent.click(canvas.getByRole('button'));
    await canvas.findByText('Sending…');
  },
});
