import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { it as itDictionary } from '../i18n/dictionaries/it';
import { DICTIONARY_LOADERS, I18n } from '../i18n/i18n';
import { ThemeService, type ThemePreference } from './theme-service';
import { ThemeToggle } from './theme-toggle';

@Component({
  imports: [ThemeToggle],
  template: `
    <app-theme-toggle name="header-theme" />
    <app-theme-toggle name="drawer-theme" />
  `,
})
class TwoToggles {}

describe('ThemeToggle', () => {
  let preference: ReturnType<typeof signal<ThemePreference>>;
  let setPreference: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    preference = signal<ThemePreference>('system');
    setPreference = vi.fn((value: ThemePreference) => preference.set(value));
    TestBed.configureTestingModule({
      providers: [
        { provide: ThemeService, useValue: { preference, setPreference } },
        { provide: DICTIONARY_LOADERS, useValue: { it: () => Promise.resolve(itDictionary) } },
      ],
    });
  });

  async function render() {
    const fixture = TestBed.createComponent(ThemeToggle);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const radio = (value: ThemePreference) =>
      element.querySelector<HTMLInputElement>(`input[value="${value}"]`)!;
    return { fixture, element, radio };
  }

  function texts(element: HTMLElement) {
    return {
      legend: element.querySelector('fieldset > legend')?.textContent?.trim(),
      options: [...element.querySelectorAll('label')].map((label) => label.textContent?.trim()),
    };
  }

  it.each([
    ['en', 'Theme', ['System', 'Light', 'Dark']],
    ['it', 'Tema', ['Sistema', 'Chiaro', 'Scuro']],
  ] as const)('is a group of three labeled radios in %s', async (lang, legend, options) => {
    await TestBed.inject(I18n).use(lang);
    const { element } = await render();
    expect(texts(element)).toEqual({ legend, options });
    const radios = element.querySelectorAll<HTMLInputElement>('fieldset input[type="radio"]');
    expect(radios).toHaveLength(3);
    for (const radio of radios) {
      expect(radio.closest('label')).not.toBeNull();
      expect(radio.name).toBe('theme');
    }
  });

  it('checks the radio of the current preference', async () => {
    const { fixture, radio } = await render();
    expect(radio('system').checked).toBe(true);
    preference.set('dark');
    await fixture.whenStable();
    expect(radio('dark').checked).toBe(true);
    expect(radio('system').checked).toBe(false);
    expect(radio('light').checked).toBe(false);
  });

  it('calls setPreference when an option is chosen', async () => {
    const { fixture, radio } = await render();
    radio('light').click();
    await fixture.whenStable();
    expect(setPreference).toHaveBeenCalledExactlyOnceWith('light');
    expect(radio('light').checked).toBe(true);
  });

  it('keeps two toggles with different names independent', async () => {
    const fixture = TestBed.createComponent(TwoToggles);
    await fixture.whenStable();
    const [header, drawer] = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll('fieldset'),
    ];
    const radio = (group: HTMLElement, value: string) =>
      group.querySelector<HTMLInputElement>(`input[value="${value}"]`)!;

    expect(radio(header, 'system').name).toBe('header-theme');
    expect(radio(drawer, 'system').name).toBe('drawer-theme');

    radio(header, 'dark').click();
    await fixture.whenStable();
    // Both follow the shared preference; neither unchecked the other natively.
    expect(radio(header, 'dark').checked).toBe(true);
    expect(radio(drawer, 'dark').checked).toBe(true);
    expect(fixture.nativeElement.querySelectorAll('input:checked')).toHaveLength(2);
  });
});
