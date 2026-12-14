import { Pipe, type PipeTransform } from '@angular/core';
import type { Lang } from '../../i18n/languages';
import { formatEur } from './locale-number';

/** An amount in EUR in the format of a language: `{{ 554.6 | eur: lang() }}`. */
@Pipe({ name: 'eur' })
export class EurPipe implements PipeTransform {
  transform(value: number, lang: Lang): string {
    return formatEur(value, lang);
  }
}
