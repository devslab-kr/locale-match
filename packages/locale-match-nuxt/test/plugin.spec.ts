import type { LocaleState } from '@devslab/locale-match-vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import plugin from '../src/runtime/plugin.js';
import { app } from './nuxt-imports.js';

/** A browser reduced to what survives a reload: cookies and localStorage. */
let cookies: Map<string, string>;
let storage: Map<string, string>;

function run(): LocaleState<string> {
  const setup = plugin as unknown as (nuxtApp: unknown) => {
    provide: { locale: LocaleState<string> };
  };
  return setup({ vueApp: { use() {} } }).provide.locale;
}

/** One full page load: render on the server, then hydrate from its payload. */
function load({
  url = 'https://example.com/',
  acceptLanguage = 'ko',
  prerendered = false,
  sandboxed = false,
} = {}) {
  app.payload = new Map();
  app.url = url;
  const cookieHeader = () => [...cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  app.headers = prerendered
    ? {}
    : { 'accept-language': acceptLanguage, cookie: cookieHeader() };
  vi.stubGlobal('__NUXT_SERVER__', true);
  const server = run();
  vi.stubGlobal('__NUXT_SERVER__', false);
  vi.stubGlobal('window', {
    location: new URL(url),
    localStorage: {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => void storage.set(k, v),
    },
  });
  vi.stubGlobal('navigator', { languages: [acceptLanguage] });
  vi.stubGlobal('document', {
    get cookie() {
      if (sandboxed) throw new Error('SecurityError');
      return cookieHeader();
    },
    set cookie(text: string) {
      if (sandboxed) throw new Error('SecurityError');
      const [pair = ''] = text.split(';');
      const eq = pair.indexOf('=');
      cookies.set(pair.slice(0, eq), pair.slice(eq + 1));
    },
  });
  const client = run();
  vi.stubGlobal('window', undefined);
  // Hydration cannot mismatch.
  expect(client.locale.value).toBe(server.locale.value);
  expect(client.source.value).toBe(server.source.value);
  return client;
}

/** setLocale runs in the browser, which `load` has already torn down. */
function choose(state: LocaleState<string>, locale: string) {
  vi.stubGlobal('window', {
    localStorage: { setItem: (k: string, v: string) => void storage.set(k, v) },
  });
  state.setLocale(locale);
  vi.stubGlobal('window', undefined);
}

beforeEach(() => {
  cookies = new Map();
  storage = new Map();
  app.config = {
    supported: ['ko', 'en', 'zh-TW'],
    fallback: 'ko',
    cookieName: 'locale',
    storageKey: 'locale',
    queryParam: 'lang',
    autoGuards: true,
  };
});

afterEach(() => vi.unstubAllGlobals());

describe('Nuxt runtime plugin', () => {
  it('remembers a choice across a full page load', () => {
    choose(load(), 'en');
    expect(cookies.get('locale')).toBe('en');
    expect(load().locale.value).toBe('en');
  });

  it('writes nothing until the reader chooses, and nothing for a refused tag', () => {
    const state = load();
    expect(cookies.size).toBe(0);
    choose(state, 'zh-CN');
    choose(state, 'xx');
    expect(cookies.size).toBe(0);
  });

  it("uses no cookie when cookieName is ''", () => {
    app.config.cookieName = '';
    storage.set('locale', 'en');
    choose(load(), 'en');
    expect(cookies.size).toBe(0);
  });

  it('carries over a choice that only localStorage knows about', () => {
    storage.set('locale', 'en');
    expect(load().locale.value).toBe('ko'); // no switch after paint
    expect(load().locale.value).toBe('en');
  });

  it('does not let localStorage override the cookie', () => {
    cookies.set('locale', 'ko');
    storage.set('locale', 'en');
    load();
    expect(cookies.get('locale')).toBe('ko');
    // A prerendered page never saw the cookie; the browser still has it.
    load({ prerendered: true });
    expect(cookies.get('locale')).toBe('ko');
  });

  it('still switches languages where cookies are blocked', () => {
    storage.set('locale', 'en');
    const state = load({ sandboxed: true });
    choose(state, 'en');
    expect(state.locale.value).toBe('en');
  });

  it('reports a server-side fallback as a fallback', () => {
    expect(load({ acceptLanguage: 'is' }).isFallback.value).toBe(true);
    expect(load({ acceptLanguage: 'en' }).isFallback.value).toBe(false);
  });

  it('turns guarding off when the module was given an empty list', () => {
    expect(load({ url: 'https://example.com/?lang=zh-CN' }).locale.value).toBe('ko');
    app.config.autoGuards = false;
    expect(load({ url: 'https://example.com/?lang=zh-CN' }).locale.value).toBe('zh-TW');
  });
});
