import { Component } from '@angular/core';
import { TranslatePipe } from '../i18n/translate.pipe';

/** Welcome page at each language root. */
@Component({
  selector: 'app-home',
  imports: [TranslatePipe],
  template: `
    <h1 class="text-3xl font-bold">{{ 'home.title' | t }}</h1>
    <p class="mt-4 text-lg">{{ 'home.intro' | t }}</p>
  `,
})
export class Home {}
