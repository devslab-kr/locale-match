# Changelog

All notable changes to this project are documented here. The packages share one
version number, so an entry covers every package unless it says otherwise.

## Unreleased

### Fixed

- **core** `zh-Hant-TW` and `zh-cmn-Hant-TW` match `zh-TW` even when `zh-HK` is
  listed first. The region was dropped, so Taiwanese readers whose browser names
  the script got the first Traditional locale in the list.
  / `zh-Hant-TW`처럼 문자까지 적은 태그가 지역을 무시하고 목록의 첫 번째 번체
  로케일로 가던 문제를 고쳤습니다. 이제 `zh-TW`로 매칭됩니다.

## 0.2.0

### Added

- **vue, react** `initialSource` (an option of `createLocalePlugin`, a prop of
  `<LocaleProvider>`) says how `initial` was resolved, so `source` and `isFallback` stay truthful after a server render.
  / 서버가 `initial`을 어떻게 정했는지 `initialSource`로 넘길 수 있습니다.

### Fixed

- **nuxt** `setLocale` was forgotten on every full page load: it wrote only
  `localStorage`, which the server cannot read. It now also writes the
  `cookieName` cookie, and carries over a choice already in `localStorage` from the
  next page load. `cookieName: ''` turns the cookie off.
  / `setLocale`로 고른 언어가 페이지를 새로 불러오면 사라지던 문제를 고쳤습니다.
  이제 서버가 읽는 쿠키에도 저장합니다. `cookieName: ''`로 끌 수 있습니다.
- **nuxt** `isFallback` was always false after a server render, `guards: []` had no
  effect, and custom `guards` were dropped silently (now with a warning).
  / 서버 렌더링 뒤 `isFallback`이 항상 false이던 문제와 `guards: []`가 무시되던
  문제를 고쳤고, 전달할 수 없는 커스텀 가드는 경고로 알립니다.
- **react** `supported={[...]}` written inline made every parent re-render detect
  again, which could undo the reader's choice when `?lang=` was in the URL or
  storage was blocked.
  / `supported` 배열을 인라인으로 쓰면 부모가 다시 렌더링될 때마다 언어를 재감지해
  독자의 선택을 되돌릴 수 있던 문제를 고쳤습니다.
- **core** `zh-cmn-Hans-CN` and `zh-Latn-CN` count as Simplified, and
  `zh-cmn-Hant-TW` as Traditional; a declared `zh-cmn-Hans-CN` used to get
  Traditional text.
  / `zh-cmn-Hans-CN` 같은 태그의 문자를 바르게 판별합니다.
- **core** Malformed weights (`q=.5`, `q=0.8999`, `q=0.0000`) are read as numbers
  capped at 1 instead of jumping to first place.
  / 형식에 어긋난 q 값이 1순위로 올라가던 문제를 고쳤습니다.
- **core** An unusable `stored` value no longer hides a valid cookie, quoted and
  percent-encoded cookie values are read, and `zh_TW` matches `zh-TW`.
  / 쓸 수 없는 `stored` 값이 올바른 쿠키를 가리지 않으며, 따옴표나 퍼센트
  인코딩이 있는 쿠키 값과 `zh_TW` 표기도 인식합니다.

## 0.1.3

### Changed

- Republish — no code changes. npm releases now go through Trusted
  Publishing (OIDC from `publish.yml`, Node 24 / npm 11) instead of a
  long-lived token; this version validates the connection for all four
  packages.
  / 재배포 — 코드 무변경. npm 발행이 토큰 대신 Trusted Publishing(OIDC)으로
  전환되었고, 이 버전이 네 패키지의 연결을 검증합니다.

## 0.1.2

### Added

- A documentation site with a live playground:
  <https://devslab-kr.github.io/locale-match/>. Paste an
  `Accept-Language` header and it shows, tag by tag, which entries the
  script guard refuses and which one wins — including the bare `zh`
  that used to rescue a refused `zh-CN`. It runs on the published
  package loaded from a CDN, so the demo cannot drift from the
  implementation.

### Changed

- `homepage` in every package now points at the site rather than the
  repository, and the READMEs link the playground. A registry only
  picks these up on publish, which is what this release is for.

## 0.1.1

### Fixed

- Every package now ships its own `README.md`, so the npm page shows the
  documentation instead of "This package does not have a README". npm reads the
  README from the package directory, not the repository root.

### Changed

- READMEs follow the devslab OSS convention: the four-badge block (npm, CI,
  TypeScript, License) on the repository README, a single npm badge on each
  package, a nav line with the `한국어` / `English` pair, and a `## Packages`
  table. Bilingual pairs for every package.

## 0.1.0

First release.

### Added

- `@devslab/locale-match` — the core matcher. Zero dependencies; ships ESM, CJS
  and an IIFE bundle (`LocaleMatch` global) so a page with no build step can use
  it from a CDN.
  - `createLocaleResolver()` — the precedence chain: `?lang=` (the publisher's
    declaration), then a stored cookie or `localStorage` value (the reader's own
    past choice), then `Accept-Language` / `navigator.languages`, then a
    fallback. Nothing inferred, such as IP geolocation, is in the chain.
  - `matchLocale()` / `matchRankedTags()` / `matchAcceptLanguage()` /
    `parseAcceptLanguage()` — matching with q-value parsing.
  - **Script guards** — `chineseGuard()`, `defineScriptGuard()`, `guardsFor()`.
    A guard classifies a tag as `supported`, `unsupported` or `unspecified` for
    one base language, applied under a two-tier rule: a single declared value
    may leave the script unstated, an entry inside a ranked list may not.
  - The Chinese guard is installed automatically, derived from the caller's own
    `supported` list. Pass `guards: []` to opt out.
- `@devslab/locale-match-react` — `<LocaleProvider>` and `useLocale()`.
  Detection runs after mount so the first client render agrees with
  server-rendered HTML; pass `initial` to skip it entirely.
- `@devslab/locale-match-vue` — `createLocalePlugin()` and `useLocale()`.
- `@devslab/locale-match-nuxt` — a Nuxt module that resolves during SSR from the
  request's own headers and hands the answer to the client through the payload,
  so the page never changes language after it paints. Requires Nuxt 3.8+.

### Why this exists

Two production incidents on getasklinq.app, where a Traditional-Chinese-only
site served Traditional text to mainland Simplified readers:

1. folding `zh-CN` to its base `zh` and mapping that to `zh-TW`;
2. after refusing `zh-CN`, the bare `zh` behind it in
   `Accept-Language: zh-CN,zh;q=0.9` rescued the match anyway.

Both are pinned by tests.
