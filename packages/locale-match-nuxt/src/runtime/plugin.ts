import { createLocaleResolver, type LocaleSource } from '@devslab/locale-match';
import { createLocalePlugin } from '@devslab/locale-match-vue';
// #imports is Nuxt's auto-import barrel — resolved inside a Nuxt app.
import {
  defineNuxtPlugin,
  useRequestHeaders,
  useRequestURL,
  useRuntimeConfig,
  useState,
} from '#imports';

/** Only the part of the Nuxt app instance this plugin touches. */
interface NuxtAppLike {
  vueApp: { use(plugin: { install(app: unknown): void }): unknown };
}

interface PublicConfig {
  supported: string[];
  fallback: string;
  cookieName: string;
  storageKey: string;
  queryParam: string;
  autoGuards: boolean;
}

export default defineNuxtPlugin((nuxtApp: NuxtAppLike) => {
  const config = useRuntimeConfig().public.localeMatch as PublicConfig;

  // useState survives the server→client boundary: the server writes the
  // resolved locale into the payload and the client reads it back rather
  // than re-detecting. That single hand-off is the whole no-flash story.
  const state = useState<string | null>('devslab-locale', () => null);
  const source = useState<LocaleSource | null>('devslab-locale-source', () => null);

  const shared = {
    supported: config.supported,
    fallback: config.fallback,
    cookieName: config.cookieName,
    storageKey: config.storageKey,
    guards: config.autoGuards ? ('auto' as const) : [],
  };

  if (import.meta.server && !state.value) {
    const headers = useRequestHeaders(['accept-language', 'cookie']);
    const url = useRequestURL();
    const resolved = createLocaleResolver(shared).resolve({
      query: url.searchParams.get(config.queryParam),
      cookieHeader: headers.cookie ?? null,
      acceptLanguage: headers['accept-language'] ?? null,
    });
    state.value = resolved.locale;
    source.value = resolved.source;
  }

  const plugin = createLocalePlugin({
    ...shared,
    initial: state.value,
    initialSource: source.value ?? undefined,
  });

  // The server cannot see localStorage, so a choice has to be in the cookie
  // as well or the next full page load forgets it.
  if (!import.meta.server && config.cookieName) {
    const { resolver, setLocale } = plugin.state;
    // A sandboxed frame throws on document.cookie, as it does on localStorage.
    const remember = (locale: string) => {
      try {
        document.cookie = resolver.persistCookie(locale);
      } catch {
        // Not being remembered must not break switching languages.
      }
    };
    const cookieKnows = () => {
      try {
        return resolver.resolve({ cookieHeader: document.cookie }).source === 'stored';
      } catch {
        return true; // no cookies here, nothing to carry over
      }
    };
    plugin.state.setLocale = (next) => {
      setLocale(next);
      const matched = resolver.fromTag(next);
      if (matched) remember(matched);
    };
    // A choice the server did not know about: made before this module wrote
    // the cookie, or the cookie expired. Applied from the next page load, not
    // now, because the page has already been rendered in another language.
    // The cookie is checked again here: a prerendered or cached page was built
    // without this reader's request, and an existing cookie wins.
    if (source.value === 'browser' || source.value === 'fallback') {
      const kept = resolver.resolveInBrowser();
      if (kept.source === 'stored' && !cookieKnows()) remember(kept.locale);
    }
  }

  nuxtApp.vueApp.use(plugin);
  return { provide: { locale: plugin.state } };
});
