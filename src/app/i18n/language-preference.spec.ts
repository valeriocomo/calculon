import { DOCUMENT } from '@angular/common';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LanguagePreference } from './language-preference';

describe('LanguagePreference', () => {
  function setup(platform: 'browser' | 'server', protocol = 'http:') {
    const fakeDocument = { cookie: '', location: { protocol } };
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: platform },
        { provide: DOCUMENT, useValue: fakeDocument },
      ],
    });
    return { preference: TestBed.inject(LanguagePreference), fakeDocument };
  }

  it('writes the lang cookie in the browser', () => {
    const { preference, fakeDocument } = setup('browser');
    preference.save('it');
    expect(fakeDocument.cookie).toBe('lang=it; Path=/; Max-Age=31536000; SameSite=Lax');
  });

  it('marks the cookie Secure on HTTPS', () => {
    const { preference, fakeDocument } = setup('browser', 'https:');
    preference.save('en');
    expect(fakeDocument.cookie).toBe('lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure');
  });

  it('does nothing on the server', () => {
    const { preference, fakeDocument } = setup('server');
    preference.save('it');
    expect(fakeDocument.cookie).toBe('');
  });

  it('is readable by the real document', () => {
    TestBed.configureTestingModule({});
    TestBed.inject(LanguagePreference).save('it');
    expect(TestBed.inject(DOCUMENT).cookie).toContain('lang=it');
  });
});
