import { Component, DestroyRef, inject, signal, viewChild, type ElementRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { CatalogNav } from '../catalog/catalog-nav';
import { TranslatePipe } from '../i18n/translate.pipe';
import { ThemeToggle } from '../theme/theme-toggle';

/**
 * Menu button and modal drawer holding the catalog and the theme toggle on
 * narrow viewports. The native `<dialog>` opened with `showModal()` provides
 * the focus trap, the inert page behind it, Escape to close and the focus
 * return to the menu button. It is only opened and closed from browser events.
 */
@Component({
  selector: 'app-drawer',
  imports: [CatalogNav, ThemeToggle, TranslatePipe],
  host: { class: 'lg:hidden' },
  template: `
    <button
      type="button"
      class="flex size-10 items-center justify-center rounded-md text-text hover:bg-surface-raised"
      aria-haspopup="dialog"
      [attr.aria-expanded]="open()"
      (click)="show()"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        class="size-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
      >
        <path d="M4 6h16M4 12h16M4 18h16" />
      </svg>
      <span class="sr-only">{{ 'shell.menu' | t }}</span>
    </button>
    <dialog
      #dialog
      class="m-0 h-dvh max-h-none w-80 max-w-[calc(100vw-3rem)] overflow-y-auto border-r border-border bg-surface p-4 text-text backdrop:bg-black/50"
      [attr.aria-label]="'shell.menu' | t"
      (close)="open.set(false)"
    >
      <div class="mb-4 flex justify-end">
        <button
          type="button"
          class="flex size-10 items-center justify-center rounded-md text-text hover:bg-surface-raised"
          (click)="hide()"
        >
          <svg
            aria-hidden="true"
            focusable="false"
            class="size-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
          <span class="sr-only">{{ 'shell.closeMenu' | t }}</span>
        </button>
      </div>
      <app-catalog-nav placement="drawer" />
      <app-theme-toggle class="mt-6 block" name="theme-drawer" />
    </dialog>
  `,
})
export class Drawer {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** Whether the drawer is open. Kept in sync with the dialog's `close` event (Escape included). */
  readonly open = signal(false);

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.hide());
  }

  show(): void {
    const dialog = this.dialog().nativeElement;
    if (!dialog.open) {
      dialog.showModal();
    }
    this.open.set(true);
  }

  hide(): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) {
      // Fires `close`, which resets `open`.
      dialog.close();
    }
    this.open.set(false);
  }
}
