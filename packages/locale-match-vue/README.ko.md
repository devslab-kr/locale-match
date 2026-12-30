# @devslab/locale-match-vue

<p align="center">
  <a href="https://devslab.kr/brand/open-source/"><img src="../../docs/assets/brand/readme-header.png" alt="locale-match - DevsLab 오픈소스" width="100%" /></a>
</p>

**[DevsLab 오픈소스](https://devslab.kr/)** · [OSS 브랜드 가이드](https://devslab.kr/brand/open-source/) · Registry O07

[![npm](https://img.shields.io/npm/v/%40devslab%2Flocale-match-vue)](https://www.npmjs.com/package/@devslab/locale-match-vue)

**[문서 & 플레이그라운드](https://devslab-kr.github.io/locale-match/)** · [English](README.md)

[`@devslab/locale-match`](https://www.npmjs.com/package/@devslab/locale-match)의
Vue 3 바인딩 — 간체 중국어 독자에게 번체 텍스트를 건네지 않는 로케일 협상.

```bash
npm i @devslab/locale-match @devslab/locale-match-vue
```

```ts
// main.ts
import { createLocalePlugin } from '@devslab/locale-match-vue';

const locales = createLocalePlugin({
  supported: ['ko', 'en', 'ja', 'zh-HK', 'zh-TW'],
  fallback: 'ko',
  // initial: serverResolvedLocale,   // 서버 렌더링을 한다면 여기에
});
app.use(locales);
```

```vue
<script setup lang="ts">
import { useLocale } from '@devslab/locale-match-vue';
const { locale, setLocale, supported, isFallback } = useLocale();
</script>
```

`locale`·`source`는 ref, `isFallback`은 computed입니다. `setLocale`은 지원하지
않는 값을 무시합니다 — 스크립트 가드가 거부하는 태그도 포함입니다.

로케일은 **가장 잘 아는 쪽이 한 번만** 확정합니다. 서버에서는 요청이, SPA에서는
브라우저가 그 주체입니다. 서버에서 확정한 값이 있으면 `initial`로 넘기세요 —
플러그인이 아예 감지를 하지 않으므로, 서버 렌더링 앱이 **그리는 도중 언어가
바뀌는 일 없이** 하이드레이션됩니다.

서버가 맞는 언어를 찾지 못해 폴백을 썼더라도 클라이언트는 알 수 없어
`isFallback`이 false입니다. `resolve()`가 돌려준 `source`를 `initialSource`로 함께
넘기면 바르게 보고합니다.

`setLocale`은 선택을 `localStorage`에 저장하는데, 서버는 이 값을 읽을 수 없습니다.
서버에서 로케일을 확정한다면 서버가 읽을 쿠키도 함께 쓰세요:
`document.cookie = resolver.persistCookie(locale)`.

Nuxt를 쓰신다면 [`@devslab/locale-match-nuxt`](https://www.npmjs.com/package/@devslab/locale-match-nuxt)가
SSR 쪽 배관을 대신 해 줍니다.

## 라이선스

Apache-2.0 © devslab
