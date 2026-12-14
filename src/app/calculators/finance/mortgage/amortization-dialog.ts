import { Component, inject, input, signal, viewChild, type ElementRef } from '@angular/core';
import { I18n } from '../../../i18n/i18n';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { EurPipe } from '../../../shared/numbers/eur.pipe';
import type { MortgageResult } from './mortgage-engine';

/**
 * The amortization schedule in a native modal `<dialog>`, opened with
 * `showModal()` from an event handler: the browser provides the focus trap,
 * the inert page behind it, Escape to close and the focus return to the
 * opener. The rows only render while it is open. Full screen on narrow
 * viewports; the table scrolls inside a keyboard-focusable region.
 */
@Component({
  selector: 'app-amortization-dialog',
  imports: [EurPipe, TranslatePipe],
  template: `
    <dialog
      #dialog
      aria-labelledby="amortization-heading"
      class="m-0 h-dvh max-h-none w-screen max-w-none bg-surface p-0 text-text backdrop:bg-black/50 sm:m-auto sm:h-fit sm:max-h-[85dvh] sm:w-[calc(100vw-2rem)] sm:max-w-3xl sm:rounded-lg sm:border sm:border-border"
      (close)="open.set(false)"
    >
      <div class="flex h-full flex-col sm:max-h-[85dvh]">
        <div class="flex items-center justify-between gap-4 border-b border-border px-4 py-3">
          <h2 id="amortization-heading" class="text-xl font-bold">
            {{ 'mortgage.schedule.heading' | t }}
          </h2>
          <button
            type="button"
            class="rounded-md border border-border-control px-4 py-2 font-semibold text-text hover:bg-surface-raised"
            (click)="close()"
          >
            {{ 'mortgage.schedule.close' | t }}
          </button>
        </div>
        @if (open()) {
          <div
            role="region"
            tabindex="0"
            aria-labelledby="amortization-caption"
            class="min-h-0 flex-1 overflow-auto"
          >
            <table class="w-full border-collapse text-right whitespace-nowrap tabular-nums">
              <caption id="amortization-caption" class="text-left">
                <!-- As wide as the dialog, not the table, so it stays readable when the table scrolls. -->
                <span
                  class="sticky left-0 block max-w-[100vw] px-4 py-3 text-sm whitespace-normal text-text-muted sm:max-w-[calc(100vw-2rem-2px)]"
                >
                  {{ 'mortgage.schedule.caption' | t }}
                </span>
              </caption>
              <thead>
                <tr>
                  <th scope="col" class="sticky top-0 bg-surface-raised px-4 py-2">
                    {{ 'mortgage.schedule.index' | t }}
                  </th>
                  <th scope="col" class="sticky top-0 bg-surface-raised px-4 py-2">
                    {{ 'mortgage.schedule.payment' | t }}
                  </th>
                  <th scope="col" class="sticky top-0 bg-surface-raised px-4 py-2">
                    {{ 'mortgage.schedule.principal' | t }}
                  </th>
                  <th scope="col" class="sticky top-0 bg-surface-raised px-4 py-2">
                    {{ 'mortgage.schedule.interest' | t }}
                  </th>
                  <th scope="col" class="sticky top-0 bg-surface-raised px-4 py-2">
                    {{ 'mortgage.schedule.balance' | t }}
                  </th>
                </tr>
              </thead>
              <tbody>
                @for (row of result().schedule; track row.index) {
                  <tr class="border-t border-border">
                    <th scope="row" class="px-4 py-1 font-normal">{{ row.index }}</th>
                    <td class="px-4 py-1">{{ row.payment | eur: lang() }}</td>
                    <td class="px-4 py-1">{{ row.principal | eur: lang() }}</td>
                    <td class="px-4 py-1">{{ row.interest | eur: lang() }}</td>
                    <td class="px-4 py-1">{{ row.balance | eur: lang() }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </dialog>
  `,
})
export class AmortizationDialog {
  readonly result = input.required<MortgageResult>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  protected readonly lang = inject(I18n).lang;
  /** Whether the dialog is open. Kept in sync with its `close` event (Escape included). */
  readonly open = signal(false);

  show(): void {
    const dialog = this.dialog().nativeElement;
    this.open.set(true);
    if (!dialog.open) {
      dialog.showModal();
    }
  }

  close(): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) {
      // Fires `close`, which resets `open`.
      dialog.close();
    }
    this.open.set(false);
  }
}
