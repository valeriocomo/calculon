import { DOCUMENT } from '@angular/common';
import { inject, Service } from '@angular/core';

/** `localStorage` key of the saved preference. The inline script in index.html reads it too. */
export const THEME_STORAGE_KEY = 'theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * Browser APIs used by `ThemeService`, behind one seam so tests can fake them.
 * Call only in the browser.
 */
@Service()
export class BrowserTheme {
  readonly #window = inject(DOCUMENT).defaultView;

  /** Saved preference, or `null` when there is none or storage can't be read. */
  load(): string | null {
    try {
      return this.#window?.localStorage.getItem(THEME_STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  /** Saves the preference. Returns `false` when storage is unavailable (private mode, blocked). */
  save(preference: string): boolean {
    try {
      this.#window?.localStorage.setItem(THEME_STORAGE_KEY, preference);
      return true;
    } catch {
      return false;
    }
  }

  /** Whether the operating system currently prefers a dark color scheme. */
  prefersDark(): boolean {
    return this.#window?.matchMedia(DARK_QUERY).matches ?? false;
  }

  /** Calls `listener` on every operating-system color-scheme change. Returns the unsubscribe function. */
  watchPrefersDark(listener: (dark: boolean) => void): () => void {
    const query = this.#window?.matchMedia(DARK_QUERY);
    if (!query) {
      return () => undefined;
    }
    const onChange = (event: MediaQueryListEvent) => listener(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }
}
