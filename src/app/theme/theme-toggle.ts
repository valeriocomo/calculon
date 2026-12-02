import { Component, inject, input } from '@angular/core';
import type { TranslationKey } from '../i18n/keys';
import { TranslatePipe } from '../i18n/translate.pipe';
import { THEME_PREFERENCES, ThemeService, type ThemePreference } from './theme-service';

const LABELS = {
  system: 'theme.system',
  light: 'theme.light',
  dark: 'theme.dark',
} as const satisfies Record<ThemePreference, TranslationKey>;

/**
 * Theme preference as a group of three native radios, styled as a segmented
 * control. Native radios give the group semantics, a single tab stop and
 * arrow-key navigation without custom ARIA.
 */
@Component({
  selector: 'app-theme-toggle',
  imports: [TranslatePipe],
  template: `
    <fieldset class="flex flex-wrap items-center gap-x-2 gap-y-1">
      <legend class="float-left mr-2 text-text-muted">{{ 'theme.label' | t }}</legend>
      <div class="inline-flex overflow-hidden rounded-md border border-border-control">
        @for (option of options; track option) {
          <label
            class="flex min-h-6 cursor-pointer items-center px-3 py-1 text-text not-first:border-l not-first:border-border-control hover:bg-surface-raised focus-within:outline-2 focus-within:-outline-offset-4 focus-within:outline-focus has-checked:bg-accent has-checked:text-on-accent has-checked:hover:bg-accent-hover has-checked:focus-within:outline-on-accent"
          >
            <input
              type="radio"
              class="sr-only"
              [name]="name()"
              [value]="option"
              [checked]="theme.preference() === option"
              (change)="theme.setPreference(option)"
            />
            {{ labels[option] | t }}
          </label>
        }
      </div>
    </fieldset>
  `,
})
export class ThemeToggle {
  /** Radio group name; must differ between toggles on the same page. */
  readonly name = input('theme');

  protected readonly theme = inject(ThemeService);
  protected readonly options = THEME_PREFERENCES;
  protected readonly labels = LABELS;
}
