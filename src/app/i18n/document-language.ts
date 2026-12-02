import { DOCUMENT } from '@angular/common';
import {
  effect,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  Service,
  type EnvironmentProviders,
} from '@angular/core';
import { Router } from '@angular/router';
import { injectCurrentUrl, urlInLanguage } from './current-url';
import { I18n } from './i18n';
import { DEFAULT_LANG, SUPPORTED_LANGS, type Lang } from './languages';

const ALTERNATE_ATTRIBUTE = 'data-i18n-alternate';

/**
 * Keeps `<html lang>` equal to the page language and maintains one
 * `<link rel="alternate" hreflang>` per language, plus `x-default`.
 */
@Service()
export class DocumentLanguage {
  readonly #document = inject(DOCUMENT);
  readonly #router = inject(Router);
  readonly #lang = inject(I18n).lang;
  readonly #url = injectCurrentUrl();

  constructor() {
    effect(() => {
      const lang = this.#lang();
      const url = this.#url();
      this.#document.documentElement.lang = lang;
      for (const hreflang of [...SUPPORTED_LANGS, 'x-default'] as const) {
        const target = hreflang === 'x-default' ? DEFAULT_LANG : hreflang;
        this.#alternateLink(hreflang).setAttribute('href', this.#path(url, target));
      }
    });
  }

  /** Root-relative path of `url` in `lang`, without query or fragment. */
  #path(url: string, lang: Lang): string {
    const tree = urlInLanguage(this.#router, url, lang);
    tree.queryParams = {};
    tree.fragment = null;
    return this.#router.serializeUrl(tree);
  }

  #alternateLink(hreflang: string): HTMLLinkElement {
    const head = this.#document.head;
    const existing = head.querySelector<HTMLLinkElement>(
      `link[rel="alternate"][${ALTERNATE_ATTRIBUTE}="${hreflang}"]`,
    );
    if (existing) {
      return existing;
    }
    const link = this.#document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', hreflang);
    link.setAttribute(ALTERNATE_ATTRIBUTE, hreflang);
    head.appendChild(link);
    return link;
  }
}

/** Starts keeping the document language and alternate links in sync. */
export function provideDocumentLanguage(): EnvironmentProviders {
  return makeEnvironmentProviders([provideEnvironmentInitializer(() => inject(DocumentLanguage))]);
}
