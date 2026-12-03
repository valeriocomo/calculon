import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import type { TranslationKey } from '../../app/i18n/keys';
import { TranslatePipe } from '../../app/i18n/translate.pipe';

/** E2E fixture: a dummy calculator page whose heading is its route title. */
@Component({
  selector: 'app-fixture-calculator-page',
  imports: [TranslatePipe],
  template: `
    <h1>{{ titleKey | t }}</h1>
    <p>Fixture calculator page.</p>
  `,
})
export class FixtureCalculatorPage {
  protected readonly titleKey = inject(ActivatedRoute).snapshot.title as TranslationKey;
}
