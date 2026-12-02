import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  computed,
  DestroyRef,
  inject,
  PLATFORM_ID,
  Service,
  signal,
} from '@angular/core';
import { BrowserTheme } from './browser-theme';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

function isPreference(value: unknown): value is ThemePreference {
  return THEME_PREFERENCES.includes(value as ThemePreference);
}

/**
 * The user's color-theme preference and the theme it resolves to.
 *
 * The inline script in index.html applies the theme before the first paint and
 * records the preference in `html[data-theme-pref]`. This service takes over
 * after the first render (so hydration sees the same `system` state the server
 * rendered), follows operating-system changes while the preference is System,
 * and applies and saves new choices. It is inert on the server.
 */
@Service()
export class ThemeService {
  readonly #document = inject(DOCUMENT);
  readonly #browser = inject(BrowserTheme);
  readonly #isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly #preference = signal<ThemePreference>('system');
  readonly #systemDark = signal(false);

  /** The user's choice: System (default), Light or Dark. */
  readonly preference = this.#preference.asReadonly();

  /** The theme in use. */
  readonly resolved = computed<ResolvedTheme>(() => {
    const preference = this.#preference();
    if (preference !== 'system') {
      return preference;
    }
    return this.#systemDark() ? 'dark' : 'light';
  });

  constructor() {
    if (!this.#isBrowser) {
      return;
    }
    let unwatch: (() => void) | undefined;
    afterNextRender(() => {
      const root = this.#document.documentElement;
      const initial = root.getAttribute('data-theme-pref');
      this.#systemDark.set(this.#browser.prefersDark());
      this.#preference.set(isPreference(initial) ? initial : 'system');
      unwatch = this.#browser.watchPrefersDark((dark) => {
        this.#systemDark.set(dark);
        this.#apply();
      });
      this.#apply();
    });
    inject(DestroyRef).onDestroy(() => unwatch?.());
  }

  /** Applies `preference` immediately and saves it; when storage fails, it lasts for this page only. */
  setPreference(preference: ThemePreference): void {
    this.#preference.set(preference);
    if (!this.#isBrowser) {
      return;
    }
    // Fresh, in case a replayed click runs before the post-render initialization.
    this.#systemDark.set(this.#browser.prefersDark());
    this.#browser.save(preference);
    this.#apply();
  }

  #apply(): void {
    const root = this.#document.documentElement;
    root.setAttribute('data-theme', this.resolved());
    root.setAttribute('data-theme-pref', this.#preference());
  }
}
