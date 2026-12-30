# @devslab/locale-match-nuxt

<p align="center">
  <a href="https://devslab.kr/brand/open-source/"><img src="../../docs/assets/brand/readme-header.png" alt="locale-match - Open source by DevsLab" width="100%" /></a>
</p>

**Open source by [DevsLab](https://devslab.kr/)** · [OSS brand guide](https://devslab.kr/brand/open-source/) · Registry O07

[![npm](https://img.shields.io/npm/v/%40devslab%2Flocale-match-nuxt)](https://www.npmjs.com/package/@devslab/locale-match-nuxt)

**[Docs & playground](https://devslab-kr.github.io/locale-match/)** · [한국어](README.ko.md)

Nuxt module for [`@devslab/locale-match`](https://www.npmjs.com/package/@devslab/locale-match) — locale negotiation that will not hand a Simplified Chinese reader your Traditional text.

Requires **Nuxt 3.8 or newer**.

```bash
npm i @devslab/locale-match @devslab/locale-match-vue @devslab/locale-match-nuxt
```

## Usage

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@devslab/locale-match-nuxt'],
  localeMatch: {
    supported: ['ko', 'en', 'ja', 'zh-HK', 'zh-TW'],
    fallback: 'ko',
    // cookieName: 'locale', storageKey: 'locale', queryParam: 'lang'
  },
});
```

```vue
<script setup lang="ts">
const { locale, setLocale, supported } = useLocale();   // auto-imported
</script>
```

## Why a module and not just the composable

On a server-rendered app the locale has to be decided **before the first byte**,
from the request's own `Accept-Language` and cookie. Decide it on the client
instead and the reader watches the page change language after it paints.

This module resolves during SSR, serializes the answer into the payload, and the
client simply agrees rather than re-detecting — so there is no flash and no
hydration mismatch.

## Remembering the choice

`setLocale` writes the choice to the `locale` cookie (and `localStorage`), so the
server renders the chosen language on the next full page load. It is a
first-party cookie kept for one year (`SameSite=Lax`), written only for a choice
the reader made. Set `cookieName: ''` to use no cookie;
a choice then lasts until the next full page load.

A `?lang=` link outranks the cookie, so it keeps winning while it is in the URL.

Prerendered pages (`nuxt generate`) have no request to read: they are built in the
fallback language, and the client keeps that answer.

## Script guards

Guards are derived from `supported`. `guards: []` turns them off. Custom guards are
functions and cannot be passed through `nuxt.config`; the module warns and keeps the
automatic ones.

## License

Apache-2.0 © devslab
