import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18n } from '../i18n/i18n';

/** The Calculon wordmark, linking to the home page of the current language. */
@Component({
  selector: 'app-wordmark',
  imports: [RouterLink],
  template: `
    <a
      [routerLink]="['/', lang()]"
      class="inline-flex min-h-6 items-center rounded-sm text-text hover:text-accent"
    >
      <!-- Inline, so it follows the theme through currentColor. -->
      <svg
        aria-hidden="true"
        focusable="false"
        class="h-8 w-auto"
        viewBox="0 0 156 32"
        fill="none"
        stroke="currentColor"
        stroke-width="2.5"
        stroke-linecap="round"
      >
        <rect x="2" y="2" width="28" height="28" rx="7" />
        <path d="M9 11h6M12 8v6M19 11h5M9 21h6M19 19h5M19 23h5" />
        <text
          x="40"
          y="24"
          fill="currentColor"
          stroke="none"
          font-family="inherit"
          font-size="21"
          font-weight="700"
        >
          Calculon
        </text>
      </svg>
      <span class="sr-only">Calculon</span>
    </a>
  `,
})
export class Wordmark {
  protected readonly lang = inject(I18n).lang;
}
