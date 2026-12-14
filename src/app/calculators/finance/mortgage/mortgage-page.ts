import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { I18n } from '../../../i18n/i18n';
import type { TranslationKey } from '../../../i18n/keys';
import type { Lang } from '../../../i18n/languages';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { AmortizationDialog } from './amortization-dialog';
import { calculateMortgage, FREQUENCIES, type Frequency } from './mortgage-engine';
import {
  createMortgageForm,
  EMPTY_MORTGAGE_FORM,
  effectiveFrequency,
  errorKey,
  fieldRange,
  fromQueryParams,
  MORTGAGE_PARAMS,
  sameQueryParams,
  toQueryParams,
} from './mortgage-form';
import { MortgageSummary } from './mortgage-summary';
import { NumberField } from './number-field';

const FREQUENCY_LABELS = {
  monthly: 'mortgage.frequency.monthly',
  semiannual: 'mortgage.frequency.semiannual',
} as const satisfies Record<Frequency, TranslationKey>;

/** The mortgage calculator page: form, live results and amortization schedule. */
@Component({
  selector: 'app-mortgage-page',
  imports: [AmortizationDialog, MortgageSummary, NumberField, TranslatePipe],
  template: `
    <h1 class="text-3xl font-bold">{{ 'mortgage.title' | t }}</h1>

    <form class="mt-6 flex max-w-xl flex-col gap-6" novalidate (submit)="$event.preventDefault()">
      <app-number-field
        inputId="mortgage-amount"
        label="mortgage.amount.label"
        hint="mortgage.amount.hint"
        [hintParams]="ranges().amount"
        [field]="form.tree.amount"
        [error]="form.shownError('amount')"
      />
      <app-number-field
        inputId="mortgage-rate"
        label="mortgage.rate.label"
        hint="mortgage.rate.hint"
        [hintParams]="ranges().rate"
        [field]="form.tree.rate"
        [error]="form.shownError('rate')"
      />
      <app-number-field
        inputId="mortgage-payments"
        label="mortgage.payments.label"
        hint="mortgage.payments.hint"
        inputMode="numeric"
        [hintParams]="ranges().payments"
        [field]="form.tree.payments"
        [error]="form.shownError('payments')"
      />

      <fieldset [attr.aria-describedby]="frequencyError() ? 'mortgage-frequency-error' : null">
        <legend class="font-semibold">{{ 'mortgage.frequency.label' | t }}</legend>
        <div class="mt-2 flex flex-wrap gap-x-6 gap-y-2">
          @for (option of frequencies; track option) {
            <label class="flex min-h-6 cursor-pointer items-center gap-2">
              <input
                type="radio"
                name="mortgage-frequency"
                class="size-4 accent-accent"
                [value]="option"
                [checked]="selectedFrequency() === option"
                (change)="selectFrequency(option)"
                (click)="selectFrequency(option)"
              />
              {{ frequencyLabels[option] | t }}
            </label>
          }
        </div>
        @if (frequencyError(); as error) {
          <p id="mortgage-frequency-error" class="mt-2 text-sm font-semibold text-error">
            {{ errorText(error) | t }}
          </p>
        }
      </fieldset>

      <div>
        <button
          type="button"
          class="rounded-md border border-border-control px-4 py-2 font-semibold text-text hover:bg-surface-raised"
          (click)="reset()"
        >
          {{ 'mortgage.reset' | t }}
        </button>
      </div>
    </form>

    <div class="mt-8 flex max-w-3xl flex-col items-start gap-4">
      <app-mortgage-summary class="block w-full" [result]="result()" />
      <!-- The dialog only exists with a result: it goes away, closed, if the result does. -->
      @if (result(); as result) {
        <button
          type="button"
          class="rounded-md bg-accent px-4 py-2 font-semibold text-on-accent hover:bg-accent-hover"
          aria-haspopup="dialog"
          (click)="schedule.show()"
        >
          {{ 'mortgage.showSchedule' | t }}
        </button>
        <app-amortization-dialog #schedule [result]="result" />
      }
    </div>
  `,
})
export class MortgagePage {
  readonly #lang = inject(I18n).lang;
  readonly #router = inject(Router);
  readonly #route = inject(ActivatedRoute);
  /** Language the form text is written in: the URL is only written when it is the current one. */
  #modelLang?: Lang;

  /** True once the page is interactive in the browser: never on the server, nor before hydration. */
  readonly #ready = signal(false);

  protected readonly form = createMortgageForm(this.#lang);
  /** Computed in the browser only, so server and hydration renders have no results. */
  protected readonly result = computed(() => {
    const input = this.form.validInput();
    return this.#ready() && input ? calculateMortgage(input) : null;
  });
  protected readonly frequencies = FREQUENCIES;
  protected readonly frequencyLabels = FREQUENCY_LABELS;
  protected readonly errorText = errorKey;

  protected readonly selectedFrequency = computed(() =>
    effectiveFrequency(this.form.model().frequency),
  );
  protected readonly frequencyError = computed(() => this.form.shownError('frequency'));
  protected readonly ranges = computed(() => {
    const frequency = this.form.model().frequency;
    const lang = this.#lang();
    return {
      amount: fieldRange('amount', frequency, lang),
      rate: fieldRange('rate', frequency, lang),
      payments: fieldRange('payments', frequency, lang),
    };
  });

  constructor() {
    afterNextRender(() => this.#ready.set(true));

    // Read: now, and after a language switch (the page is reused).
    this.#readUrl();
    this.#router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => {
        if (this.#lang() !== this.#modelLang) {
          this.#readUrl();
        }
      });

    // Write: browser only, and only when the parameters actually change.
    effect(() => {
      const lang = this.#lang();
      const params = toQueryParams(this.form.model(), lang);
      if (!this.#ready() || lang !== this.#modelLang) {
        return;
      }
      untracked(() => {
        const current = this.#route.snapshot.queryParamMap;
        if (sameQueryParams((name) => current.get(name), params)) {
          return;
        }
        // Unrelated parameters are kept; the calculator's always come last, in order.
        const others = Object.fromEntries(
          Object.entries(this.#route.snapshot.queryParams).filter(
            ([name]) => !(MORTGAGE_PARAMS as readonly string[]).includes(name),
          ),
        );
        void this.#router.navigate([], {
          relativeTo: this.#route,
          queryParams: { ...others, ...params },
          replaceUrl: true,
        });
      });
    });
  }

  /**
   * Empties the form: monthly, no errors, hence no results and an empty live
   * region; the URL write drops the parameters. Focus goes to the amount.
   */
  protected reset(): void {
    this.form.tree().reset(EMPTY_MORTGAGE_FORM);
    this.form.loaded.set(new Set());
    this.form.tree.amount().focusBoundControl();
  }

  /** Fills the form from the query string, written in the current language. */
  #readUrl(): void {
    const lang = this.#lang();
    const query = this.#route.snapshot.queryParamMap;
    const { model, loaded } = fromQueryParams((name) => query.get(name), lang);
    this.form.model.set(model);
    this.form.loaded.set(loaded);
    this.#modelLang = lang;
  }

  protected selectFrequency(frequency: Frequency): void {
    this.form.model.update((model) =>
      model.frequency === frequency ? model : { ...model, frequency },
    );
  }
}
