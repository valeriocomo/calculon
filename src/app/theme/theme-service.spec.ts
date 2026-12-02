import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTheme } from './browser-theme';
import { ThemeService, type ThemePreference } from './theme-service';

/** In-memory stand-in for storage and `matchMedia`. */
class FakeBrowserTheme {
  stored: string | null = null;
  storageWorks = true;
  dark = false;
  listeners = new Set<(dark: boolean) => void>();

  load = vi.fn(() => this.stored);
  save = vi.fn((preference: string) => {
    if (this.storageWorks) {
      this.stored = preference;
    }
    return this.storageWorks;
  });
  prefersDark = vi.fn(() => this.dark);
  watchPrefersDark = vi.fn((listener: (dark: boolean) => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  });

  setSystemDark(dark: boolean): void {
    this.dark = dark;
    this.listeners.forEach((listener) => listener(dark));
  }
}

describe('ThemeService', () => {
  let fake: FakeBrowserTheme;
  const root = document.documentElement;

  function setup(platform: 'browser' | 'server' = 'browser', initialPref?: string) {
    fake = new FakeBrowserTheme();
    TestBed.configureTestingModule({
      providers: [
        { provide: BrowserTheme, useValue: fake },
        { provide: PLATFORM_ID, useValue: platform },
      ],
    });
    root.removeAttribute('data-theme');
    root.removeAttribute('data-theme-pref');
    if (initialPref) {
      root.setAttribute('data-theme-pref', initialPref);
    }
    const service = TestBed.inject(ThemeService);
    // Runs afterNextRender callbacks.
    TestBed.tick();
    return service;
  }

  afterEach(() => {
    root.removeAttribute('data-theme');
    root.removeAttribute('data-theme-pref');
  });

  it('starts as System until the first render, as on the server', () => {
    fake = new FakeBrowserTheme();
    TestBed.configureTestingModule({ providers: [{ provide: BrowserTheme, useValue: fake }] });
    root.setAttribute('data-theme-pref', 'dark');
    const service = TestBed.inject(ThemeService);
    expect(service.preference()).toBe('system');
  });

  it.each([
    ['dark', false, 'dark', 'dark'],
    ['light', true, 'light', 'light'],
    ['system', true, 'system', 'dark'],
    ['system', false, 'system', 'light'],
    ['bogus', false, 'system', 'light'],
  ] as const)(
    'reads html[data-theme-pref]=%s (OS dark: %s) after the first render',
    (initial, osDark, preference, resolved) => {
      fake = new FakeBrowserTheme();
      fake.dark = osDark;
      TestBed.configureTestingModule({ providers: [{ provide: BrowserTheme, useValue: fake }] });
      root.setAttribute('data-theme-pref', initial);
      const service = TestBed.inject(ThemeService);
      TestBed.tick();
      expect(service.preference()).toBe(preference);
      expect(service.resolved()).toBe(resolved);
      expect(root.getAttribute('data-theme')).toBe(resolved);
      // Reads the script's result, not storage a second time.
      expect(fake.load).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['light', false, 'light'],
    ['light', true, 'light'],
    ['dark', false, 'dark'],
    ['dark', true, 'dark'],
    ['system', false, 'light'],
    ['system', true, 'dark'],
  ] as const)(
    'setPreference(%s) with OS dark %s applies %s to both html attributes and saves it',
    (preference: ThemePreference, osDark, resolved) => {
      const service = setup();
      fake.dark = osDark;
      service.setPreference(preference);
      expect(service.preference()).toBe(preference);
      expect(service.resolved()).toBe(resolved);
      expect(root.getAttribute('data-theme')).toBe(resolved);
      expect(root.getAttribute('data-theme-pref')).toBe(preference);
      expect(fake.save).toHaveBeenCalledWith(preference);
    },
  );

  it('follows operating-system changes while System is selected', () => {
    const service = setup('browser', 'system');
    expect(root.getAttribute('data-theme')).toBe('light');
    fake.setSystemDark(true);
    expect(service.resolved()).toBe('dark');
    expect(root.getAttribute('data-theme')).toBe('dark');
    fake.setSystemDark(false);
    expect(root.getAttribute('data-theme')).toBe('light');
  });

  it.each(['light', 'dark'] as const)('ignores operating-system changes in %s', (preference) => {
    const service = setup('browser', preference);
    fake.setSystemDark(true);
    fake.setSystemDark(false);
    fake.setSystemDark(preference === 'light');
    expect(service.resolved()).toBe(preference);
    expect(root.getAttribute('data-theme')).toBe(preference);
  });

  it('keeps the choice in memory when storage fails', () => {
    const service = setup();
    fake.storageWorks = false;
    expect(() => service.setPreference('dark')).not.toThrow();
    expect(service.preference()).toBe('dark');
    expect(root.getAttribute('data-theme')).toBe('dark');
    expect(fake.stored).toBeNull();
  });

  it('stops watching the operating system when destroyed', () => {
    setup();
    expect(fake.listeners.size).toBe(1);
    TestBed.resetTestingModule();
    expect(fake.listeners.size).toBe(0);
  });

  it('touches no browser API on the server', () => {
    const service = setup('server');
    service.setPreference('dark');
    expect(service.preference()).toBe('dark');
    for (const method of [fake.load, fake.save, fake.prefersDark, fake.watchPrefersDark]) {
      expect(method).not.toHaveBeenCalled();
    }
    expect(root.hasAttribute('data-theme')).toBe(false);
  });
});

describe('BrowserTheme', () => {
  afterEach(() => vi.restoreAllMocks());

  it('saves and loads through localStorage', () => {
    const browser = TestBed.inject(BrowserTheme);
    expect(browser.save('dark')).toBe(true);
    expect(browser.load()).toBe('dark');
    localStorage.removeItem('theme');
  });

  it('reports storage failures instead of throwing', () => {
    const browser = TestBed.inject(BrowserTheme);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(browser.save('dark')).toBe(false);
    expect(browser.load()).toBeNull();
  });
});
