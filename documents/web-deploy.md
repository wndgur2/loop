# 웹 배포 (Vercel)

Loop의 웹 빌드는 `mobile/`의 Expo 앱을 그대로 `react-native-web`으로 내보낸 것이다. 네이티브와
**같은 코드베이스·같은 Supabase 백엔드**를 쓰며, 별도 소스가 없다.

관련: [adr-0005](../adrs/adr-0005-design-system-package.md) · [CLAUDE.md §4](../CLAUDE.md)

---

## 빌드

```bash
npm run build:web        # 루트에서. mobile/dist 에 정적 파일 생성
```

`app.json`의 `web.output: "static"`이라 라우트별 HTML이 미리 렌더된다(18개). 동적 라우트
(`/feedback/[id]` 등)와 존재하지 않는 경로는 `vercel.json`의 catch-all rewrite로 떨어지고,
expo-router가 클라이언트에서 라우팅한다. Vercel은 파일시스템을 먼저 확인하므로 정적 라우트는
그대로 프리렌더된 HTML이 나간다.

### vercel.json에서 밟은 지뢰 두 개

1. **rewrite destination은 `/`여야 한다.** `cleanUrls: true`가 `.html` URL을 확장자 없는 경로로
   리다이렉트하기 때문에, destination을 `/index.html`로 두면 그 리다이렉트와 물려 동적 라우트가
   404가 된다. Vercel 문서가 명시한다 — "If cleanUrls is true, use `/` instead of `/index.html`."
2. **주석용 키를 넣지 말 것.** `vercel.json`은 스키마가 엄격해서 `_comment` 같은 미지의 최상위
   키가 있으면 **빌드 전에** 배포가 실패한다(빌드 로그조차 안 남는다).

이 둘 다 로컬 `npx serve -s`로는 재현되지 않는다. 라우팅 동작은 실제 배포본에서 확인할 것.

## Vercel 프로젝트 설정 (최초 1회, 대시보드)

`vercel.json`이 빌드 설정을 들고 있으므로 대시보드에서 Build/Output을 만질 필요는 없다.
Import 시 **Root Directory는 저장소 루트**(기본값)로 둔다 — npm workspaces라 루트에서 설치해야
`@loop/ui`가 해석된다.

### 1. 환경 변수 (Settings → Environment Variables)

`EXPO_PUBLIC_*`는 **빌드 타임에 번들로 인라인**된다. 값을 바꾸면 재배포해야 반영된다.

| 이름 | 값 |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | `https://nbqfwrdiwzhmldiaboyt.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | 운영 anon key (Supabase 대시보드 → API) |
| `EXPO_PUBLIC_AUTH_REDIRECT_URL` | `https://<vercel-도메인>/auth-callback` |

> `EXPO_PUBLIC_AUTH_REDIRECT_URL`은 플랫폼마다 다르다. EAS(네이티브)는 `loop://auth-callback`,
> 웹은 위 https URL. 각 플랫폼의 환경 변수에만 넣고 코드에서 분기하지 않는다.

### 2. Supabase 리다이렉트 허용 목록

대시보드 → Authentication → URL Configuration → Redirect URLs에 아래를 **추가**한다.
등록하지 않으면 GoTrue가 이 URL을 무시하고 Site URL로 떨어뜨려 이메일 확인 링크가 깨진다.

```
https://<vercel-도메인>/auth-callback
```

Vercel 프리뷰 배포까지 확인하려면 `https://*.vercel.app/auth-callback` 와일드카드도 함께.

### 3. 접근 제한 (Settings → Deployment Protection)

검증 단계에서는 **Password Protection**을 켠다. 개인 성찰 데이터를 다루는 앱이라 URL만으로
아무나 가입해 쌓이는 걸 막는다. 공개 전환은 이 설정을 끄면 된다.

---

## 이메일 확인 링크가 웹에서 도는 방식

네이티브는 `loop://auth-callback?code=…` 딥링크가 앱으로 바로 들어오고 화면이 필요 없다.
웹은 같은 링크가 **실제 URL**이라 라우터가 매칭할 route가 없으면 "Unmatched Route"가 뜬다.
그래서 [`mobile/src/app/auth-callback.tsx`](../mobile/src/app/auth-callback.tsx)가 존재한다.

- 코드 교환 자체는 그대로 `useAuthDeepLink`(루트 레이아웃)가 담당한다.
- 이 화면은 세션이 들어올 때까지 사용자를 붙잡아 두는 역할만 한다.
- 루트 레이아웃의 라우팅 effect는 `auth-callback`에서 미인증 상태로 튕기지 않는다(교환 중이라 세션이 아직 없음).
- 8초 안에 세션이 안 잡히면 만료/재사용된 링크로 보고 로그인으로 돌아가는 버튼을 띄운다.

## PWA (설치 가능)

웹 빌드는 설치 가능한 PWA다. 구성 요소는 셋뿐이다.

| 파일 | 역할 |
|---|---|
| `mobile/public/manifest.json` | 이름·아이콘·`display: standalone`·색상 |
| `mobile/public/sw.js` | 서비스워커 (Chrome 설치 조건 + 번들 캐시) |
| `mobile/src/app/+html.tsx` | 웹 전용 HTML 셸 — manifest 링크, theme-color, iOS 메타, SW 등록 |

`mobile/public/`은 export 시 출력 루트로 그대로 복사된다. `+html.tsx`는 **웹에서만** 쓰이며
네이티브 번들에는 들어가지 않는다.

### 서비스워커가 캐시하는 것 / 안 하는 것

Chrome은 **fetch 핸들러를 가진 서비스워커가 등록돼 있어야** 설치 프롬프트를 띄운다. 그래서
워커가 필요하지만, 역할은 의도적으로 좁혔다.

- **캐시함**: `/_expo/**` 만. 파일명에 콘텐츠 해시가 있어 빌드마다 바뀌므로 오래될 수 없다.
- **캐시 안 함**: HTML·API 응답 전부. 앱 셸을 캐시하면 사용자가 낡은 빌드에 묶이는 전형적인
  사고가 나고, Loop는 어차피 Supabase가 있어야 도니 오프라인 지원은 거짓 약속이 된다.
  네비게이션은 항상 네트워크로 간다.

실측 확인: 워커 active 상태에서 `caches`에 남은 항목은 해시된 번들 하나뿐이고 `/sign-in`·
`/manifest.json`은 남지 않았다.

### 아이콘

`mobile/assets/images/icon.png`(1024²)에서 `sips`로 뽑았다. 원본이 배경까지 꽉 찬 정사각이고
마크가 가운데 34% 안에 있어 maskable 안전영역을 만족하므로 `purpose: "any maskable"`을 함께
선언했다. 아이콘을 바꾸면 `mobile/public/icons/`의 192·512·apple-touch-icon(180)을 다시 뽑을 것.

## 알려진 제약

- **푸시/리마인드 없음.** 아직 어느 플랫폼에도 구현돼 있지 않다. 붙이는 시점에는 웹(특히 iOS의
  홈화면 추가 선행 요건)이 구조적으로 불리하므로 네이티브가 필요해진다.
- **오프라인 미지원.** 위 서비스워커 설계상 의도된 것이다.
- 정적 라우트만 프리렌더되므로 딥링크 첫 진입은 클라이언트 라우팅을 한 번 거친다.
