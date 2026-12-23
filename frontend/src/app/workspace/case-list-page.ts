import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { Button, Notice, PageHeading } from '@resolve/ui';

import { describeError } from '../disputes/api-error';
import { CaseStatusBadge } from '../disputes/case-status-badge';
import { EuroPipe } from '../disputes/euro-pipe';
import { WorkspaceApi } from '../disputes/workspace-api';
import {
  defaultSort,
  formatSort,
  listMerchants,
  parsePage,
  parseSort,
  selectCases,
  SortKey,
} from './case-list-query';
import { Deadline } from './deadline';

const TYPING_PAUSE_MS = 300;

const COLUMNS: readonly { key: SortKey; label: string }[] = [
  { key: 'reference', label: $localize`Case` },
  { key: 'customer', label: $localize`Customer` },
  { key: 'amount', label: $localize`Amount` },
  { key: 'opened', label: $localize`Opened` },
  { key: 'deadline', label: $localize`Deadline` },
];

/**
 * The list of cases. Search, filters, order and page come from the address, so a view can
 * be bookmarked or shared, and the back button works: /cases?search=vogel&sort=-amount
 */
@Component({
  selector: 'da-case-list-page',
  imports: [Button, CaseStatusBadge, DatePipe, Deadline, EuroPipe, Notice, PageHeading, RouterLink],
  templateUrl: './case-list-page.html',
  styleUrl: './case-list-page.css',
})
export class CaseListPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly show = input<string>();
  readonly search = input<string>();
  readonly merchant = input<string>();
  readonly sort = input<string>();
  readonly page = input<string>();

  protected readonly cases = inject(WorkspaceApi).casesResource();
  protected readonly loadError = computed(() => {
    const error = this.cases.error();
    return error ? describeError(error) : null;
  });
  private readonly allCases = computed(() => (this.cases.hasValue() ? this.cases.value() : []));

  /** Follows the address, but reacts to every key press before the address does. */
  protected readonly searchText = linkedSignal(() => this.search() ?? '');
  protected readonly showsClosed = computed(() => this.show() === 'closed');
  protected readonly order = computed(() => parseSort(this.sort(), this.showsClosed()));
  protected readonly sortValue = computed(() => formatSort(this.order()));

  protected readonly merchants = computed(() => listMerchants(this.allCases()));
  protected readonly columns = computed(() =>
    COLUMNS.filter(({ key }) => key !== 'deadline' || !this.showsClosed()),
  );
  protected readonly view = computed(() =>
    selectCases(this.allCases(), {
      closed: this.showsClosed(),
      search: this.searchText(),
      merchant: this.merchant() ?? '',
      sort: this.order(),
      page: parsePage(this.page()),
    }),
  );
  protected readonly isFiltered = computed(
    () => this.searchText().trim() !== '' || (this.merchant() ?? '') !== '',
  );
  protected readonly summary = computed(() => {
    const { total } = this.view();
    const { key, descending } = this.order();
    const column = COLUMNS.find((candidate) => candidate.key === key)?.label ?? key;
    const count = total === 1 ? $localize`1 case` : $localize`${total}:count: cases`;
    return descending
      ? $localize`${count}:count:, sorted by ${column}:column:, descending`
      : $localize`${count}:count:, sorted by ${column}:column:, ascending`;
  });

  protected readonly emptyMessage = computed(() =>
    this.showsClosed() ? $localize`No closed cases yet` : $localize`No open cases`,
  );

  constructor() {
    // Browsers limit how often the address may change, so wait for a pause in typing. Never
    // interrupt another navigation: someone may click a result right after typing.
    effect((onCleanup) => {
      const search = this.searchText();
      const navigating = this.router.currentNavigation() !== null;
      if (!navigating && search !== (this.search() ?? '')) {
        const timer = setTimeout(
          () => this.changeAddress({ search: search || null, page: null }, true),
          TYPING_PAUSE_MS,
        );
        onCleanup(() => clearTimeout(timer));
      }
    });
  }

  protected filterByMerchant(merchant: string): void {
    this.changeAddress({ merchant: merchant || null, page: null });
  }

  protected toggleSort(key: SortKey): void {
    const current = this.order();
    this.sortBy(formatSort({ key, descending: current.key === key && !current.descending }));
  }

  protected sortBy(value: string): void {
    const isDefault = value === formatSort(defaultSort(this.showsClosed()));
    this.changeAddress({ sort: isDefault ? null : value, page: null });
  }

  protected clearFilters(): void {
    this.searchText.set('');
    this.changeAddress({ search: null, merchant: null, page: null });
  }

  /** Changes only the given parts of the address. `null` removes a part. */
  private changeAddress(queryParams: Params, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }
}
