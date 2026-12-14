import { Component, effect, inject, input, signal } from '@angular/core';
import { I18n } from '../../../i18n/i18n';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { EurPipe } from '../../../shared/numbers/eur.pipe';
import { formatEur } from '../../../shared/numbers/locale-number';
import type { MortgageResult } from './mortgage-engine';

/** Pause after the last result change before the results are announced. */
export const ANNOUNCEMENT_DELAY_MS = 750;

/**
 * Payment amount, total interest and total repaid, shown only when there is a
 * result, and announced politely once they stop changing. The live region is
 * always rendered, server included: screen readers only reliably announce
 * changes to regions that already exist.
 */
@Component({
  selector: 'app-mortgage-summary',
  imports: [EurPipe, TranslatePipe],
  template: `
    @if (result(); as result) {
      <section aria-labelledby="mortgage-results-heading">
        <h2 id="mortgage-results-heading" class="text-xl font-bold">
          {{ 'mortgage.results.heading' | t }}
        </h2>
        <dl class="mt-4 grid gap-4 sm:grid-cols-3">
          <div class="rounded-md border border-border bg-surface-raised p-4">
            <dt class="text-sm text-text-muted">{{ 'mortgage.results.payment' | t }}</dt>
            <dd class="mt-1 text-2xl font-bold tabular-nums" data-result="payment">
              {{ result.payment | eur: lang() }}
            </dd>
          </div>
          <div class="rounded-md border border-border bg-surface-raised p-4">
            <dt class="text-sm text-text-muted">{{ 'mortgage.results.totalInterest' | t }}</dt>
            <dd class="mt-1 text-2xl font-bold tabular-nums" data-result="totalInterest">
              {{ result.totalInterest | eur: lang() }}
            </dd>
          </div>
          <div class="rounded-md border border-border bg-surface-raised p-4">
            <dt class="text-sm text-text-muted">{{ 'mortgage.results.totalRepaid' | t }}</dt>
            <dd class="mt-1 text-2xl font-bold tabular-nums" data-result="totalRepaid">
              {{ result.totalRepaid | eur: lang() }}
            </dd>
          </div>
        </dl>
      </section>
    }
    <div class="sr-only" aria-live="polite" aria-atomic="true" data-announcement>
      {{ announcement() }}
    </div>
  `,
})
export class MortgageSummary {
  readonly result = input.required<MortgageResult | null>();
  readonly #i18n = inject(I18n);
  protected readonly lang = this.#i18n.lang;
  /** Text of the live region: one combined message, or empty while there is no result. */
  protected readonly announcement = signal('');

  constructor() {
    effect((onCleanup) => {
      const result = this.result();
      if (!result) {
        this.announcement.set('');
        return;
      }
      // A result only exists in the browser, so the timer never runs on the server.
      const timer = setTimeout(() => {
        const lang = this.#i18n.lang();
        this.announcement.set(
          this.#i18n.translate('mortgage.results.announcement', {
            payment: formatEur(result.payment, lang),
            totalInterest: formatEur(result.totalInterest, lang),
            totalRepaid: formatEur(result.totalRepaid, lang),
          }),
        );
      }, ANNOUNCEMENT_DELAY_MS);
      // Runs before the next change and on destroy.
      onCleanup(() => clearTimeout(timer));
    });
  }
}
