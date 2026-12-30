import { describe, expect, it } from 'vitest';
import {
  chineseGuard,
  createLocaleResolver,
  defineScriptGuard,
  guardsFor,
  matchAcceptLanguage,
  matchLocale,
  matchRankedTags,
  parseAcceptLanguage,
} from '../src/index.js';

/** A Traditional-only publisher — the shape that motivated this library. */
const TRAD = ['ko', 'en', 'ja', 'zh-HK', 'zh-TW', 'pt-BR', 'fr'] as const;

describe('the Chinese trap', () => {
  it('refuses Simplified when only Traditional is published', () => {
    expect(matchAcceptLanguage('zh-CN', TRAD, { guards: guardsFor(TRAD) })).toBeNull();
  });

  it('a bare zh behind a refused zh-CN must not rescue it', () => {
    // The production bug, 2026-08-21: mainland browsers send exactly
    // this, and refusing only the precise tag handed the match to the
    // vague one behind it.
    expect(
      matchAcceptLanguage('zh-CN,zh;q=0.9', TRAD, { guards: guardsFor(TRAD) }),
    ).toBeNull();
  });

  it('still serves Hong Kong and Taiwan, who name their script', () => {
    const guards = guardsFor(TRAD);
    expect(matchAcceptLanguage('zh-HK,zh;q=0.9', TRAD, { guards })).toBe('zh-HK');
    expect(matchAcceptLanguage('zh-TW', TRAD, { guards })).toBe('zh-TW');
    expect(matchAcceptLanguage('zh-Hant', TRAD, { guards })).toBe('zh-HK');
  });

  it('a mainland reader falls through to their next language, not to Chinese', () => {
    expect(
      matchAcceptLanguage('zh-CN,zh;q=0.9,en;q=0.8', TRAD, { guards: guardsFor(TRAD) }),
    ).toBe('en');
  });

  it('accepts a bare zh when it is a single declared value', () => {
    // No ranked list to be gamed here: the reader asked for Chinese and
    // Chinese is what we have.
    const r = createLocaleResolver({ supported: TRAD, fallback: 'ko' });
    expect(r.fromTag('zh')).toBe('zh-HK');
    expect(r.fromTag('zh-CN')).toBeNull();
  });

  it('mirrors for a Simplified-only publisher', () => {
    const simplified = ['en', 'zh-CN'] as const;
    const guards = guardsFor(simplified);
    expect(guards[0]?.classify('zh-cn')).toBe('supported');
    expect(matchAcceptLanguage('zh-TW,zh;q=0.9', simplified, { guards })).toBeNull();
    expect(matchAcceptLanguage('zh-CN', simplified, { guards })).toBe('zh-CN');
  });

  it('serves Simplified Chinese to zh-SG browsers when zh-TW is listed first', () => {
    const resolver = createLocaleResolver({
      supported: ['zh-TW', 'zh-CN', 'en'],
      fallback: 'en',
    });
    expect(resolver.resolve({ browserLanguages: ['zh-SG', 'en'] }).locale).toBe('zh-CN');
  });

  it('serves Traditional Chinese to zh-Hant-HK headers when zh-CN is listed first', () => {
    const resolver = createLocaleResolver({
      supported: ['zh-CN', 'zh-TW', 'en'],
      fallback: 'en',
    });
    expect(resolver.resolve({ acceptLanguage: 'zh-Hant-HK,en;q=0.8' }).locale).toBe('zh-TW');
  });

  it('keeps supported order for bare Chinese and equally suitable locales', () => {
    const supported = ['zh-CN', 'zh-HK', 'zh-TW', 'en'] as const;
    expect(matchLocale('zh', supported)).toBe('zh-CN');
    expect(matchLocale('zh-MO', supported)).toBe('zh-HK');
    expect(matchLocale('zh-TW', supported)).toBe('zh-TW');
  });

  it('sees the script behind an extended language or a third script subtag', () => {
    const resolver = createLocaleResolver({ supported: TRAD, fallback: 'ko' });
    // Declared values: a Simplified reader must not land on Traditional.
    expect(resolver.fromTag('zh-cmn-Hans-CN')).toBeNull();
    expect(resolver.fromTag('zh-Latn-CN')).toBeNull();
    expect(resolver.fromTag('zh-cmn')).toBe('zh-HK'); // still undeclared
    // Ranked: naming Traditional this way counts, leaving it out does not.
    expect(resolver.fromAcceptLanguage('zh-cmn-Hant-TW')).toBe('zh-TW');
    expect(resolver.fromAcceptLanguage('zh-cmn-Hans-CN,zh-cmn;q=0.9')).toBeNull();
    // An explicit script outranks the region behind it.
    expect(resolver.fromTag('zh-Hans-HK')).toBeNull();
    expect(resolver.fromTag('zh-Hant-CN')).toBe('zh-HK');
    const both = ['zh-TW', 'zh-CN'] as const;
    expect(matchLocale('zh-cmn-Hans-SG', both)).toBe('zh-CN');
    expect(chineseGuard('simplified').classify('zh-Hant-CN')).toBe('unsupported');
  });

  it('keeps the region when a script or extended subtag sits before it', () => {
    const supported = ['ko', 'zh-HK', 'zh-TW', 'en'] as const;
    const ranked = (tag: string) =>
      matchRankedTags([tag], supported, { guards: guardsFor(supported) });
    expect(ranked('zh-Hant-TW')).toBe('zh-TW');
    expect(ranked('zh-cmn-Hant-TW')).toBe('zh-TW');
    expect(ranked('zh-Hant-HK')).toBe('zh-HK');
    expect(ranked('zh-Hant-TW-u-ca-roc')).toBe('zh-TW');
    // No such region published: your order still decides.
    expect(ranked('zh-Hant-MO')).toBe('zh-HK');
    expect(ranked('zh-Hant')).toBe('zh-HK');
    // `tw` inside an extension is not a region.
    expect(ranked('zh-Hant-x-tw')).toBe('zh-HK');
    // Works the other way round, and script still beats region.
    expect(matchLocale('zh-TW', ['zh-Hant-HK', 'zh-Hant-TW'])).toBe('zh-Hant-TW');
    expect(matchLocale('zh-Hant-SG', ['zh-SG', 'zh-TW'])).toBe('zh-TW');
  });

  it('installs no guard when both scripts, or neither, are published', () => {
    expect(guardsFor(['zh-CN', 'zh-TW', 'en'])).toEqual([]);
    expect(guardsFor(['ko', 'en'])).toEqual([]);
  });
});

describe('matching', () => {
  it('takes the sideways step that strict RFC 4647 lookup refuses', () => {
    // A Portuguese reader wants Brazilian Portuguese far more than English.
    expect(matchLocale('pt-PT', TRAD)).toBe('pt-BR');
    expect(matchLocale('en-GB', TRAD)).toBe('en');
  });

  it('prefers exact, then truncation, then the sideways step', () => {
    const supported = ['zh-Hant', 'zh-TW', 'en'] as const;
    expect(matchLocale('zh-Hant-TW', supported, { guards: [] })).toBe('zh-Hant');
    expect(matchLocale('zh-MO', supported, { guards: [] })).toBe('zh-Hant');
  });

  it('reads underscore tags the way POSIX and Java write them', () => {
    const resolver = createLocaleResolver({ supported: TRAD, fallback: 'ko' });
    expect(resolver.fromTag('zh_TW')).toBe('zh-TW');
    expect(resolver.fromTag('en_US')).toBe('en');
    expect(resolver.fromTag('zh_CN')).toBeNull();
    expect(resolver.fromLanguages(['zh_CN', 'zh', 'ko_KR'])).toBe('ko');
    expect(resolver.fromAcceptLanguage('zh_CN,zh;q=0.9,en_US;q=0.8')).toBe('en');
    // Whatever spelling you publish is what you get back.
    expect(matchLocale('zh-TW', ['en_US', 'zh_TW'])).toBe('zh_TW');
    expect(matchLocale('en-GB', ['en_US', 'zh_TW'])).toBe('en_US');
  });

  it('returns null rather than guessing when nothing shares a base', () => {
    expect(matchLocale('is-IS', TRAD)).toBeNull();
  });
});

describe('parseAcceptLanguage', () => {
  it('sorts by q, keeps header order on ties, drops * and q=0', () => {
    expect(parseAcceptLanguage('de;q=0.7,en,*;q=0.1,fr;q=0,ja').map((e) => e.tag)).toEqual([
      'en',
      'ja',
      'de',
    ]);
  });

  it('never promotes a malformed weight to first place', () => {
    const tags = (h: string) => parseAcceptLanguage(h).map((e) => e.tag);
    expect(tags('fr;q=0.8999, en;q=0.9')).toEqual(['en', 'fr']);
    expect(tags('fr;q=.5, en;q=0.9')).toEqual(['en', 'fr']);
    expect(tags('fr;q=0.0000, en;q=0.5')).toEqual(['en']);
    expect(tags('en, fr;q=1.5')).toEqual(['en', 'fr']);
  });

  it('survives junk without throwing', () => {
    expect(parseAcceptLanguage('')).toEqual([]);
    expect(parseAcceptLanguage(null)).toEqual([]);
    expect(parseAcceptLanguage(';;;,q=,')).toEqual([]);
  });
});

describe('custom guards', () => {
  it('governs any script-split language the same way', () => {
    const serbianLatin = defineScriptGuard({
      language: 'sr',
      supported: /^sr-(latn|latin)\b/,
      unsupported: /^sr-(cyrl|cyrillic)\b/,
    });
    const supported = ['en', 'sr-Latn'] as const;
    expect(matchAcceptLanguage('sr-Cyrl,sr;q=0.9', supported, { guards: [serbianLatin] })).toBeNull();
    expect(matchAcceptLanguage('sr-Latn', supported, { guards: [serbianLatin] })).toBe('sr-Latn');
  });

  it('leaves languages no guard governs alone', () => {
    expect(matchAcceptLanguage('ja', TRAD, { guards: [chineseGuard('traditional')] })).toBe('ja');
  });
});

describe('the precedence chain', () => {
  const resolver = createLocaleResolver({ supported: TRAD, fallback: 'ko' });

  it('query beats stored beats browser beats fallback', () => {
    expect(
      resolver.resolve({ query: 'ja', stored: 'fr', acceptLanguage: 'en' }),
    ).toEqual({ locale: 'ja', source: 'query', shouldPersist: true });

    expect(resolver.resolve({ stored: 'fr', acceptLanguage: 'en' }).locale).toBe('fr');
    expect(resolver.resolve({ acceptLanguage: 'en' }).locale).toBe('en');
    expect(resolver.resolve({}).locale).toBe('ko');
    expect(resolver.resolve().source).toBe('fallback');
  });

  it("a reader's own past choice outranks the browser they happen to be on", () => {
    // A Korean-browser reader who picked English keeps English.
    expect(resolver.resolve({ stored: 'en', acceptLanguage: 'ko' }).locale).toBe('en');
  });

  it('reads the stored value out of a Cookie header', () => {
    expect(
      resolver.resolve({ cookieHeader: 'theme=dark; locale=ja; other=1' }).locale,
    ).toBe('ja');
  });

  it('ignores a stored value that is no longer supported', () => {
    expect(resolver.resolve({ stored: 'xx-YY', acceptLanguage: 'fr' }).locale).toBe('fr');
  });

  it('falls through to the cookie when the stored value is unusable', () => {
    for (const stored of ['', 'xx', 'zh-CN']) {
      expect(resolver.resolve({ stored, cookieHeader: 'locale=ja' })).toMatchObject({
        locale: 'ja',
        source: 'stored',
      });
    }
    expect(resolver.resolve({ stored: 'fr', cookieHeader: 'locale=ja' }).locale).toBe('fr');
  });

  it('reads cookies other code quoted or percent-encoded', () => {
    const read = (cookieHeader: string) => resolver.resolve({ cookieHeader }).locale;
    expect(read('locale="en"')).toBe('en');
    expect(read('locale=zh%2DTW')).toBe('zh-TW');
    expect(read('locale=%E0%A4%A')).toBe('ko'); // malformed: fallback, no throw
  });

  it('writes a year-long cookie', () => {
    expect(resolver.persistCookie('ja')).toBe(
      'locale=ja; Path=/; Max-Age=31536000; SameSite=Lax',
    );
  });
});
