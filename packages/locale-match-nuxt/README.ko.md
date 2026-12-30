# @devslab/locale-match-nuxt

<p align="center">
  <a href="https://devslab.kr/brand/open-source/"><img src="../../docs/assets/brand/readme-header.png" alt="locale-match - DevsLab 오픈소스" width="100%" /></a>
</p>

**[DevsLab 오픈소스](https://devslab.kr/)** · [OSS 브랜드 가이드](https://devslab.kr/brand/open-source/) · Registry O07

[![npm](https://img.shields.io/npm/v/%40devslab%2Flocale-match-nuxt)](https://www.npmjs.com/package/@devslab/locale-match-nuxt)

**[문서 & 플레이그라운드](https://devslab-kr.github.io/locale-match/)** · [English](README.md)

[`@devslab/locale-match`](https://www.npmjs.com/package/@devslab/locale-match)의
Nuxt 모듈 — 간체 중국어 독자에게 번체 텍스트를 건네지 않는 로케일 협상.

**Nuxt 3.8 이상**이 필요합니다.

```bash
npm i @devslab/locale-match @devslab/locale-match-vue @devslab/locale-match-nuxt
```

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
const { locale, setLocale, supported } = useLocale();   // 자동 임포트
</script>
```

## 왜 컴포저블만으로는 안 되는가

서버 렌더링 앱에서 로케일은 **첫 바이트가 나가기 전에**, 요청 자체의
`Accept-Language`와 쿠키로 결정돼야 합니다. 클라이언트에서 결정하면 독자는
페이지가 그려진 뒤 언어가 바뀌는 것을 보게 됩니다.

이 모듈은 SSR 시점에 확정하고 그 답을 페이로드에 실어 보내며, 클라이언트는 다시
감지하지 않고 그대로 따릅니다 — 그래서 깜빡임도, 하이드레이션 불일치도 없습니다.

## 선택 기억하기

`setLocale`은 선택을 `locale` 쿠키와 `localStorage`에 저장하므로, 페이지를 새로
불러와도 서버가 선택한 언어로 렌더링합니다. 1년 동안 유지되는 자사
쿠키(`SameSite=Lax`)이며, 독자가 직접 고른 값만 담습니다.
쿠키를 쓰지 않으려면 `cookieName: ''`로 설정하세요. 그러면 선택은 다음에 페이지를
새로 불러올 때까지만 유지됩니다.

`?lang=` 링크는 쿠키보다 우선하므로, URL에 남아 있는 동안에는 계속 적용됩니다.

미리 렌더링한 페이지(`nuxt generate`)에는 읽을 요청이 없습니다. 폴백 언어로
만들어지고 클라이언트도 그 값을 그대로 따릅니다.

## 문자 가드

가드는 `supported`에서 자동으로 정해집니다. `guards: []`로 끌 수 있습니다. 커스텀
가드는 함수라서 `nuxt.config`로 전달할 수 없으며, 모듈이 경고를 남기고 자동 가드를
사용합니다.

## 라이선스

Apache-2.0 © devslab
