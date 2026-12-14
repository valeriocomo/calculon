import { Component, computed, input } from '@angular/core';
import { FormField, type FieldTree } from '@angular/forms/signals';
import type { TranslationKey, TranslationParams } from '../../../i18n/keys';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { errorKey, type MortgageError } from './mortgage-form';

/**
 * A labelled text input for a number typed in the UI language, with its range
 * hint and its error, both part of the input's description.
 */
@Component({
  selector: 'app-number-field',
  imports: [FormField, TranslatePipe],
  template: `
    <label [for]="inputId()" class="block font-semibold">{{ label() | t }}</label>
    <p [id]="hintId()" class="mt-1 text-sm text-text-muted">{{ hint() | t: hintParams() }}</p>
    <input
      type="text"
      autocomplete="off"
      spellcheck="false"
      aria-required="true"
      class="mt-2 block w-full max-w-xs rounded-md border border-border-control bg-surface px-3 py-2 text-text aria-invalid:border-2 aria-invalid:border-error"
      [id]="inputId()"
      [attr.inputmode]="inputMode()"
      [attr.aria-invalid]="error() ? 'true' : null"
      [attr.aria-describedby]="describedBy()"
      [formField]="field()"
    />
    @if (error(); as error) {
      <p [id]="errorId()" class="mt-2 text-sm font-semibold text-error">
        {{ errorText(error) | t: error.params }}
      </p>
    }
  `,
})
export class NumberField {
  readonly field = input.required<FieldTree<string>>();
  readonly inputId = input.required<string>();
  readonly label = input.required<TranslationKey>();
  readonly hint = input.required<TranslationKey>();
  readonly hintParams = input<TranslationParams>();
  readonly inputMode = input<'decimal' | 'numeric'>('decimal');
  /** The error to show, if any. */
  readonly error = input<MortgageError | null>(null);

  protected readonly hintId = computed(() => `${this.inputId()}-hint`);
  protected readonly errorId = computed(() => `${this.inputId()}-error`);
  protected readonly describedBy = computed(() =>
    this.error() ? `${this.hintId()} ${this.errorId()}` : this.hintId(),
  );
  protected readonly errorText = errorKey;
}
