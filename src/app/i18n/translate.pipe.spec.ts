import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { I18n } from './i18n';
import { TranslatePipe } from './translate.pipe';

@Component({
  imports: [TranslatePipe],
  template: `
    <h1>{{ 'notFound.title' | t }}</h1>
    <p>{{ 'calculators.count' | t: { count: count() } }}</p>
  `,
})
class Host {
  readonly count = signal<number | string>(1);
}

describe('TranslatePipe', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, text: (selector: string) => element.querySelector(selector)?.textContent };
  }

  it('translates a key', async () => {
    const { text } = await render();
    expect(text('h1')).toBe('Page not found');
  });

  it('interpolates parameters and selects plurals', async () => {
    const { fixture, text } = await render();
    expect(text('p')).toBe('1 calculator');
    fixture.componentInstance.count.set(3);
    await fixture.whenStable();
    expect(text('p')).toBe('3 calculators');
  });

  it('renders HTML-like parameters as text', async () => {
    const { fixture, text } = await render();
    fixture.componentInstance.count.set('<b>Ada</b>');
    await fixture.whenStable();
    expect(text('p')).toBe('<b>Ada</b> calculators');
    expect((fixture.nativeElement as HTMLElement).querySelector('b')).toBeNull();
  });

  it('updates the rendered text when the language changes', async () => {
    const { fixture, text } = await render();
    await TestBed.inject(I18n).use('it');
    await fixture.whenStable();
    expect(text('h1')).toBe('Pagina non trovata');
    expect(text('p')).toBe('1 calcolatore');
  });
});
