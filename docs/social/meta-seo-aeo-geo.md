# SEO · AEO · GEO 메타데이터 및 GitHub OG 링크 최적화 가이드

이 문서는 [`modootoday/datalab-extension-autopilot`](https://github.com/modootoday/datalab-extension-autopilot) 저장소가 <strong>검색엔진(SEO: Google/Naver)</strong>, <strong>답변엔진(AEO: AI Overviews/Featured Snippets)</strong>, <strong>생성형 AI 검색(GEO: ChatGPT/Claude/Perplexity/Gemini)</strong>, 그리고 <strong>SNS 링크 카드(Threads/X/카카오톡/Slack/Discord)</strong>에서 일관되고 정확하게 노출·인용되도록 구성한 메타데이터 정본입니다.

---

## 1. GitHub 저장소 실시간 적용 현황 & Social Preview 업로드

### 이미 GitHub · 공식 사이트에 반영 완료된 항목
- **공식 마케팅 사이트 (GitHub Pages + Cloudflare DNS)**: `https://autopilot.datalab.tools/` (`site/index.html`, `og.png`, `llms.txt`, `robots.txt`, `sitemap.xml`, JSON-LD 4종 완비)
- **Repository Description (한/영 핵심 엔티티·안전·무료 선배치)**:
  > `네이버 블로그 무인 임시저장·5탭 검수 보드 로컬 자동화 빌더(v0.2.2 무료 MIT) — 최소 핵심 뼈대 구축·안전 업그레이드·자동 발행 영구 차단. Cross-OS Naver Blog draft-only plugin for Claude, Codex, Gemini CLI & Antigravity.`
- **Homepage URL**: `https://autopilot.datalab.tools/`
- **GitHub Topics (20개, 최대치 활용)**:
  `naver-blog`, `naver-blog-automation`, `blog-automation`, `naver`, `korean`, `agent-plugin`, `ai-agent`, `claude-code`, `codex`, `codex-cli`, `gemini-cli`, `antigravity`, `autopilot`, `datalab-tools`, `draft-only`, `local-first`, `cross-os`, `content-workflow`, `specfold`, `nodejs`
- **AI 크롤러용 요약 인덱스**: 저장소 루트 [`llms.txt`](../../llms.txt) 및 `https://autopilot.datalab.tools/llms.txt`
- **README 시맨틱 구조**: 단일 `<h1>` 키워드 제목 + 6대 AEO/GEO 아코디언 FAQ + 최종 업데이트 날짜(`2026-12-03`) + 공식 사이트·`llms.txt` 링크

### GitHub 커스텀 Social Preview 상태 (적용 완료)
- 커스텀 `og:image` 업로드 완료 (`usesCustomOpenGraphImage: true`, [`docs/social/og-github-social-preview.png`](./og-github-social-preview.png), `1280×640`, 2:1 규격).
- 공식 사이트 OG 이미지 역시 `https://autopilot.datalab.tools/og.png`로 동일하게 배포되어 있습니다.
- 추후 디자인을 갱신할 때는 GitHub Settings (`https://github.com/modootoday/datalab-extension-autopilot/settings` → **General → Social preview**)에 새 PNG를 재업로드한 뒤 아래 도구로 캐시를 확인합니다:
  - X Composer 미리보기: https://x.com/compose/post
  - OpenGraph 미리보기 확인: https://www.opengraph.xyz/url/https%3A%2F%2Fautopilot.datalab.tools%2F

---

## 2. 랜딩 페이지 · GitHub Pages · 외부 공유용 HTML `<head>` 메타 태그

별도 소개 페이지나 GitHub Pages에 연결할 때 그대로 복사해 사용할 수 있는 SEO + Open Graph + Twitter Card 정본입니다.

```html
<title>데이터랩툴즈 블로그 오토파일럿 빌더 — 코딩 없이 한 줄 복사로 완성하는 네이버 블로그 무인 임시저장</title>
<meta
  name="description"
  content="터미널이나 코딩을 몰라도 내 PC에 네이버 블로그 무인 임시저장, 5탭 검수 보드, EXIF 제거·2단계 초상권 보호, 최소 핵심 안전 뼈대 환경을 자동 구축하는 데이터랩툴즈 무료(MIT) 크로스 OS 플러그인. 자동 발행 영구 차단."
/>
<link rel="canonical" href="https://autopilot.datalab.tools/" />
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />

<!-- Open Graph (Threads, KakaoTalk, Facebook, Slack, Discord, LinkedIn) -->
<meta property="og:type" content="website" />
<meta property="og:locale" content="ko_KR" />
<meta property="og:locale:alternate" content="en_US" />
<meta property="og:site_name" content="데이터랩툴즈 블로그 오토파일럿" />
<meta property="og:url" content="https://autopilot.datalab.tools/" />
<meta property="og:title" content="데이터랩툴즈 블로그 오토파일럿 빌더 — 코딩 없이 한 줄 복사로 완성하는 네이버 블로그 무인 임시저장" />
<meta
  property="og:description"
  content="무료(MIT) 로컬 플러그인. 최소 핵심 안전 뼈대 구축·업그레이드 시 설정 보존·자동 발행·삭제·댓글 영구 차단·기본 PAUSED 시작. Claude Desktop(Code 탭)·ChatGPT Desktop(Codex 탭)·Antigravity·Gemini CLI 지원."
/>
<meta
  property="og:image"
  content="https://autopilot.datalab.tools/og.png"
/>
<meta property="og:image:width" content="1280" />
<meta property="og:image:height" content="640" />
<meta
  property="og:image:alt"
  content="데이터랩툴즈 블로그 오토파일럿 빌더 — 네이버 블로그 무인 임시저장, 자동 발행 영구 차단, 100% 무료 MIT"
/>

<!-- X (Twitter) Card -->
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="데이터랩툴즈 블로그 오토파일럿 빌더 — 코딩 0줄·자동 발행 영구 차단" />
<meta
  name="twitter:description"
  content="한 줄 붙여넣기로 내 PC에 네이버 블로그 임시저장 전용 최소 핵심 뼈대·5탭 검수 보드·2단계 초상권 보호 환경을 구축하고 안전 업그레이드로 설정을 보존합니다. 무료(MIT)."
/>
<meta
  name="twitter:image"
  content="https://autopilot.datalab.tools/og.png"
/>
<meta
  name="twitter:image:alt"
  content="데이터랩툴즈 블로그 오토파일럿 빌더 — Claude, Codex, Gemini, Antigravity 호환 네이버 블로그 무인 임시저장 플러그인"
/>
```

---

## 3. AEO / GEO 구조화 데이터 (JSON-LD: `SoftwareApplication` + `FAQPage`)

검색엔진 리치 결과와 생성형 AI(ChatGPT, Perplexity, Claude, Gemini) 인용 정확도를 높이는 표준 Schema.org JSON-LD입니다.

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://github.com/modootoday#org",
      "name": "modootoday",
      "url": "https://github.com/modootoday"
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://github.com/modootoday/datalab-extension-autopilot#app",
      "name": "데이터랩툴즈 블로그 오토파일럿 빌더 (DataLab Tools Blog Autopilot Builder)",
      "alternateName": "datalab-extension-autopilot",
      "applicationCategory": "DeveloperApplication",
      "applicationSubCategory": "Blog Content Automation Plugin",
      "operatingSystem": "Windows, macOS, Linux",
      "softwareVersion": "0.2.2",
      "license": "https://opensource.org/licenses/MIT",
      "isAccessibleForFree": true,
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "KRW",
        "description": "빌더 플러그인, 로컬 5탭 보드, 오프라인 Excel/Word 모드, 수동 승인 실행, 안전 업그레이드 100% 무료(MIT). 주말 무인 예약 자동승인 이용권(월 3,300원~)은 외부 확장 설정의 선택 옵션."
      },
      "url": "https://github.com/modootoday/datalab-extension-autopilot",
      "codeRepository": "https://github.com/modootoday/datalab-extension-autopilot",
      "downloadUrl": "https://github.com/modootoday/datalab-extension-autopilot/releases/tag/v0.2.2",
      "image": "https://autopilot.datalab.tools/og.png",
      "author": { "@id": "https://github.com/modootoday#org" },
      "dateModified": "2026-12-03",
      "inLanguage": ["ko", "en"],
      "featureList": [
        "1-line non-developer AI prompt installation",
        "v2 minimal core safety skeleton (24 files) with upgrade-safe preservation of user rules, profiles, drafts, PAUSE_ALL, and notification secrets",
        "Permanent block on automated Naver Blog public publishing, scheduled publishing, post deletion, and social spam",
        "Automatic EXIF metadata stripping and 2-tier bystander face/license-plate privacy guard (local CV auto-blur or pre-upload manual mask gate)",
        "Local 5-tab review board on 127.0.0.1 with offline Excel/Word mode",
        "Multi-host manifests for Claude Code/Desktop (Code tab), ChatGPT Desktop (Codex tab) / Codex CLI, Gemini CLI, and Antigravity"
      ]
    },
    {
      "@type": "FAQPage",
      "@id": "https://github.com/modootoday/datalab-extension-autopilot#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "네이버 블로그 자동화를 쓰면 저품질이나 계정 제재를 받지 않나요?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "자동 공개 발행, 예약 발행, 기존 글 삭제, 댓글·공감·이웃 자동 등록은 영구 차단됩니다. AI는 출처 교차검증, EXIF 제거, 2단계 초상권 가림 보호(로컬 CV 선택 시 자동 블러·기본은 수동 가림 확인), 공정위 표기 점검 후 네이버 임시저장함까지만 저장하며 최종 발행은 사람이 직접 15~30분 이상 불규칙 간격으로 진행합니다."
          }
        },
        {
          "@type": "Question",
          "name": "코딩이나 터미널 명령어를 전혀 몰라도 설치할 수 있나요?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "네. 사용 중인 AI 앱 채팅창에 한 줄 프롬프트를 복사해 붙여넣으면 Node.js·Git 미설치 안내와 읽기 전용 PC 진단 후 쉬운 한국어 확인 질문 3번으로 자동 세팅됩니다."
          }
        },
        {
          "@type": "Question",
          "name": "완전 무료인가요? 유료 이용권은 언제 필요한가요?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "이 빌더 플러그인, 로컬 5탭 검수 보드, 오프라인 Excel/Word 모드, 수동 승인 실행은 100% 무료(MIT)입니다. 확장 승인 팝업 없이 주말 무인 예약 실행을 돌리고 싶을 때만 데이터랩툴즈 헬퍼 확장 설정의 자동승인 이용권(1시트 월 3,300원부터)을 선택할 수 있습니다."
          }
        },
        {
          "@type": "Question",
          "name": "브라우저 연결 커넥터(datalab-extension-mcp)와 무엇이 다른가요?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "datalab-extension-mcp는 브라우저 연결 전용 커넥터이고, datalab-extension-autopilot은 내 PC(127.0.0.1)에 독립 작업 폴더·검수 보드·초상권 보호 흐름을 구축하는 선택형 로컬 빌더입니다. 커넥터나 Google 연결 없이도 로컬 오프라인 모드로 바로 구축할 수 있습니다."
          }
        },
        {
          "@type": "Question",
          "name": "어떤 운영체제와 AI 앱을 지원하나요?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Windows, macOS, Linux를 모두 지원하며 Claude Code, Codex CLI, Gemini CLI, Antigravity, Cursor, Windsurf에 충돌 없이 동시 등록할 수 있습니다. 데스크톱 앱에서는 Claude Desktop의 Code 탭과 ChatGPT Desktop의 Codex 탭에서 동일하게 실행할 수 있습니다."
          }
        },
        {
          "@type": "Question",
          "name": "빌더가 책임지는 범위는 어디까지이고, 업그레이드해도 내 설정이 유지되나요?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "빌더는 영구 차단·권한 보호·실행 잠금 같은 최소 핵심 안전 뼈대만 세팅하고 유지합니다. 글쓰기 문체, 업종 규칙, 개인화 기능은 내 PC 작업 폴더(데이터랩툴즈)에서 내 방식대로 키우고 직접 소유합니다. 나중에 안전 업그레이드를 실행해도 기존 규칙, 프로필, 임시저장 초안, 비상정지 상태, 알림 설정은 덮어쓰지 않고 그대로 보존됩니다."
          }
        }
      ]
    }
  ]
}
</script>
```

---

## 4. GEO / AEO 핵심 설계 포인트 요약

| 최적화 영역 | 적용 항목 | 기대 효과 |
| :--- | :--- | :--- |
| **SEO (Google · Naver)** | GitHub 20개 토픽, 한/영 병기 설명, README 단일 `<h1>`, 시맨틱 `alt` 텍스트, `canonical` + OG 태그 | `"네이버 블로그 자동화"`, `"네이버 블로그 임시저장"`, `"Claude Code plugin"` 검색 유입 확보 |
| **AEO (AI Overviews · 답변엔진)** | README 6대 직접 답변형 FAQ(40~60단어 완결 구조), `FAQPage` JSON-LD, 명확한 비용/안전 비교표 | `"네이버 블로그 자동화 저품질"`, `"무료 네이버 블로그 AI"` 질문에 즉시 답변 스니펫 추출 |
| **GEO (ChatGPT · Claude · Perplexity · Gemini)** | 루트 [`llms.txt`](../../llms.txt), `datalab-extension-mcp`와의 명확한 엔티티 분리, 수치·가격·버전·갱신일 명시 | AI 검색 엔진이 다른 프로젝트와 혼동 없이 정확한 기능·무료 범위·안전 원칙을 인용 |
| **SNS 도달 (Threads · X · 카카오톡)** | `1280×640` 2:1 OG 프리뷰, `1200×675` X 와이드 카드, `1080×1350` 4:5 6장 캐러셀, 본문 외부 링크 분리 전략 | 피드 체류시간·저장률·클릭률(CTR) 동시 상승 |
