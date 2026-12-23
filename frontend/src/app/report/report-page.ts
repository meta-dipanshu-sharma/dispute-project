import { Component, inject, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Control, ControlErrors, FilePicker, Notice, PageHeading, SubmitButton } from '@resolve/ui';

import { describeError } from '../disputes/api-error';
import { CustomerApi } from '../disputes/customer-api';
import { DemoOrder } from '../disputes/dispute-models';
import { EuroPipe } from '../disputes/euro-pipe';
import { EMPTY_REPORT, reportSchema, toIsoDate, toNewDispute } from './report-form-model';

@Component({
  selector: 'da-report-page',
  imports: [
    Control,
    ControlErrors,
    EuroPipe,
    FilePicker,
    FormField,
    FormRoot,
    Notice,
    PageHeading,
    SubmitButton,
  ],
  templateUrl: './report-page.html',
  styleUrl: './report-page.css',
})
export class ReportPage {
  private readonly api = inject(CustomerApi);
  private readonly router = inject(Router);

  private readonly model = signal(EMPTY_REPORT);
  /** Kept outside the form, because a form with errors can't be sent again. */
  protected readonly sendError = signal<string | null>(null);

  protected readonly demoOrders = this.api.demoOrdersResource();
  protected readonly today = toIsoDate(new Date());
  protected readonly reportForm = form(this.model, reportSchema, {
    submission: {
      action: () => this.sendReport(),
    },
  });

  protected fillIn(order: DemoOrder): void {
    this.model.update((model) => ({
      ...model,
      orderNumber: order.orderNumber,
      email: order.email,
      amount: (order.totalCents / 100).toFixed(2),
    }));
  }

  private async sendReport(): Promise<undefined> {
    this.sendError.set(null);
    try {
      const dispute = await firstValueFrom(this.api.openDispute(toNewDispute(this.model())));
      await this.router.navigate(['/my-case', dispute.accessToken]);
    } catch (error) {
      this.sendError.set(describeError(error));
    }
  }
}
