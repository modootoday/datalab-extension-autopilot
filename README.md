<div align="center">

<a href="#가장-쉬운-설치-ai-앱에-한-줄-복사해서-맡기기">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/readme-hero-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/readme-hero-light.svg" />
    <img src="./assets/readme-hero-light.svg" width="100%" alt="데이터랩 블로그 오토파일럿 빌더 — 코딩 없이 한 줄 복사로 완성하는 네이버 블로그 무인 임시저장 환경" />
  </picture>
</a>

<br />

<h1>데이터랩 블로그 오토파일럿 빌더</h1>

**`modootoday/datalab-extension-autopilot`** · Windows · macOS · Linux · MIT Free

[한 줄 설치](#가장-쉬운-설치-ai-앱에-한-줄-복사해서-맡기기) ·
[사용자 여정](#처음-설치부터-매일-운영까지-사용자-여정) ·
[비용과 안전](#비용과-안전-약속-사전-안내) ·
[누구에게 맞나요](#누구에게-맞나요) ·
[직접 설치](#직접-명령어로-설치하기) ·
[자주 묻는 질문](#자주-묻는-질문-faq)

</div>

> [!IMPORTANT]
> **신뢰 경계 안내**: 이 저장소는 브라우저 연결 전용 커넥터(<a href="https://github.com/modootoday/datalab-extension-mcp" target="_blank" rel="noopener noreferrer"><code>modootoday/datalab-extension-mcp</code></a>)와 **분리된 선택형 로컬 자동화 빌더**입니다. 네이버 블로그 자동 발행·삭제·댓글·공감·광고 집행은 영구 차단되며, 예약 스케줄은 기본 `PAUSED`(일시정지) 상태로 시작합니다. 사용자의 명시적 확인 3단계 없이는 어떤 로컬 파일이나 AI 앱 설정도 바꾸지 않습니다.

터미널이나 코딩을 몰라도 내 PC에 **네이버 블로그 무인 임시저장 · 5탭 검수 보드 · 운영 리포트 환경**을 처음부터 끝까지 자동으로 세팅해 주는 대화형 플러그인입니다. Windows, macOS, Linux를 모두 지원합니다.

---

## 가장 쉬운 설치: AI 앱에 한 줄 복사해서 맡기기

명령어가 익숙하지 않다면 사용 중인 AI 앱(<a href="https://antigravity.google" target="_blank" rel="noopener noreferrer">Google Antigravity</a>, <a href="https://claude.com/product/claude-code" target="_blank" rel="noopener noreferrer">Claude Code</a> / <a href="https://claude.com/download" target="_blank" rel="noopener noreferrer">Claude Desktop</a> **Code 탭**, <a href="https://openai.com/chatgpt/download/" target="_blank" rel="noopener noreferrer">ChatGPT Desktop</a> **Codex 탭** / <a href="https://openai.com/codex/" target="_blank" rel="noopener noreferrer">Codex CLI</a>, <a href="https://geminicli.com" target="_blank" rel="noopener noreferrer">Gemini CLI</a>, <a href="https://cursor.com/download" target="_blank" rel="noopener noreferrer">Cursor</a>, <a href="https://windsurf.com" target="_blank" rel="noopener noreferrer">Windsurf</a> 등) 채팅창에 아래 **한 줄**을 그대로 복사해 붙여넣으세요.

```text
https://github.com/modootoday/datalab-extension-autopilot 저장소를 내 AI 앱에 설치하고, Node.js나 Git이 없으면 설치 방법부터 안내한 뒤 내 PC 환경 점검과 첫 확인 질문부터 시작해 줘.
```

> [!TIP]
> **어떻게 진행되나요?**
> AI가 먼저 내 PC 환경(운영체제, 클라우드 동기화 폴더, 설치된 AI 앱, 필수 도구)을 **읽기 전용으로만 진단**한 뒤, 쉬운 한국어 질문 3번을 거쳐 설치·연동·첫 시험까지 단계별로 안내합니다.
>
> **데스크톱 앱(Claude Desktop · ChatGPT Desktop)에서 실행하거나 설치 직후 스킬이 안 보인다면?**
> <a href="https://claude.com/download" target="_blank" rel="noopener noreferrer">Claude Desktop</a>에서는 **Code 탭**, <a href="https://openai.com/chatgpt/download/" target="_blank" rel="noopener noreferrer">ChatGPT Desktop</a>에서는 **Codex 탭**에서 실행하세요. 설치 직후 같은 대화에서 스킬이 자동 로드되지 않거나 샌드박스가 외부 네트워크를 막는 환경(예: 기본 Codex 샌드박스)에서는 아래 [직접 명령어 설치](#직접-명령어로-설치하기) 후 새 대화를 열거나 `skills/blog-autopilot-builder/SKILL.md`를 직접 읽도록 안내하면 됩니다.

---

## 처음 설치부터 매일 운영까지 (사용자 여정)

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/readme-journey-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/readme-journey-light.svg" />
    <img src="./assets/readme-journey-light.svg" width="100%" alt="처음 설치부터 매일 운영까지 4단계 사용자 여정 흐름도" />
  </picture>
</div>

<br />

| 단계 | 소요 시간 | 하는 일 | 자동 보장 사항 |
| :--- | :---: | :--- | :--- |
| **1. 첫날 설치** | 약 10분 | 한 줄 복사 붙여넣기 + 한국어 확인 질문 3번 | OneDrive·iCloud 회피, 단일 폴더(`데이터랩툴즈`)·5탭 보드·AI 앱 자동 연결 |
| **2. 평일 틈틈이** | 선택 · 0~2분 | 사진·영수증·메모를 바탕화면 `데이터랩툴즈` 바로가기 `drafts/`에 넣기 | 아무것도 넣지 않아도 주말에 검색 트렌드로 소재 자동 발굴 |
| **3. 금~일 무인 제작** | AI 자동 | 출처 교차검증 · 공정위 표기 점검 · 초안 작성 | 사진 위치정보(EXIF) 제거 · 행인 얼굴/번호판 모자이크 · 네이버 **임시저장함** 적재 |
| **4. 검수 & 직접 발행** | 주 5~10분 | 5탭 보드·운영 리포트 훑고 네이버 임시저장함에서 직접 발행 | **15~30분+ 불규칙 간격** 직접 발행 권장 · 보드 1클릭 비상정지(`PAUSE_ALL`) |

---

## 비용과 안전 약속 (사전 안내)

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/readme-safety-shield-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/readme-safety-shield-light.svg" />
    <img src="./assets/readme-safety-shield-light.svg" width="100%" alt="영구 차단 방화벽, 분리된 신뢰 경계, 투명한 비용 및 프라이버시 구조도" />
  </picture>
</div>

<br />

| 구분 | 상세 내용 |
| :--- | :--- |
| **이 빌더와 로컬 보드** | **100% 무료 (MIT)** — 네이버 확장이나 Google 계정을 아직 연결하지 않았어도 로컬 Excel(`.xlsx`)·Word(`.docx`) 모드로 중단 없이 구축할 수 있습니다. |
| **무인 예약 실행 시 선택 이용권** | 확장 프로그램 승인 팝업 없이 주말 무인 실행을 돌리려면 <strong><a href="https://chromewebstore.google.com/detail/ldoknfkedngbdfgdkeicojmhnojgpdcb?hl=ko" target="_blank" rel="noopener noreferrer">데이터랩툴즈 도우미 확장</a> 설정 페이지</strong>의 **자동승인 이용권(1시트 월 3,300원부터)**이 필요합니다(<a href="https://datalab.tools" target="_blank" rel="noopener noreferrer">datalab.tools</a>). 이용권이 없어도 구축·테스트와 수동 승인 실행은 그대로 가능합니다. |
| **절대 하지 않는 일** | 네이버 블로그 자동 발행·예약발행·글 삭제·댓글/공감/이웃 자동 등록·유료 광고 집행·네이버 로그인 쿠키 저장·영수증 없는 `내돈내산` 표기 |
| **다중 계정 & 프라이버시** | 블로그 계정마다 브라우저 프로필과 기억을 물리 격리하고, 사진 업로드 전 위치정보를 제거하며 행인 얼굴·차량번호를 가립니다. |

---

## 누구에게 맞나요?

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>비개발자 1인 블로거</strong><br /><br />
      명령어 없이 한 줄 복사로 시작하고, 잘못 발행될 걱정 없이 임시저장본만 주 5~10분 검수해 직접 올리고 싶은 분
    </td>
    <td width="50%" valign="top">
      <strong>다중 블로그 · 매장 · 브랜드 운영자</strong><br /><br />
      계정 혼선 차단, 공정위 경제적 이해관계 표기, 초상권 모자이크 보호, 주간·월간 성과 및 트렌드 리포트가 필요한 분
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>로컬 · 보안 중시 사용자</strong><br /><br />
      Google 연동 없이 오프라인 Excel/Word 보드와 내 PC 내부 전용(<code>127.0.0.1</code>) 환경으로만 안전하게 쓰고 싶은 분
    </td>
    <td width="50%" valign="top">
      <strong>AI 파워유저 · 개발자</strong><br /><br />
      <a href="https://claude.com/product/claude-code" target="_blank" rel="noopener noreferrer">Claude Code</a>·<a href="https://openai.com/codex/" target="_blank" rel="noopener noreferrer">Codex</a>·<a href="https://geminicli.com" target="_blank" rel="noopener noreferrer">Gemini CLI</a>·<a href="https://antigravity.google" target="_blank" rel="noopener noreferrer">Antigravity</a> 등에 충돌 없이 동시 등록하고, 백업·롤백·안전 업그레이드까지 관리하고 싶은 분
    </td>
  </tr>
</table>

> [!NOTE]
> 지금 바로 글 1편만 가볍게 쓰려는 경우라면 이 빌더를 실행하지 않으셔도 됩니다. 이 플러그인은 독립된 무인 자동화 환경 전체를 내 PC에 구축·설치할 때 사용합니다.

---

## 직접 명령어로 설치하기

사전 준비물: <a href="https://nodejs.org/ko/download" target="_blank" rel="noopener noreferrer">Node.js</a> `>=22.0.0` (생성되는 자동화 런타임은 `>=20.11.0` 호환), <a href="https://git-scm.com/downloads" target="_blank" rel="noopener noreferrer">Git</a>, 네이버 연동 시 선택: <a href="https://chromewebstore.google.com/detail/ldoknfkedngbdfgdkeicojmhnojgpdcb?hl=ko" target="_blank" rel="noopener noreferrer">데이터랩툴즈 도우미 확장</a> (<a href="https://datalab.tools" target="_blank" rel="noopener noreferrer">datalab.tools</a>) *(미설치 시 위 한 줄 프롬프트가 OS별 설치 명령을 먼저 안내합니다.)*

| AI 앱 | 공식 다운로드 · 안내 | 설치 방식 | 비고 |
| :--- | :--- | :--- | :--- |
| **Claude Code / Claude Desktop (Code 탭)** | <a href="https://claude.com/product/claude-code" target="_blank" rel="noopener noreferrer">Claude Code</a> · <a href="https://claude.com/download" target="_blank" rel="noopener noreferrer">Claude Desktop</a> | 마켓플레이스 추가 → 플러그인 설치 | `--scope user` 전역 설치 권장 |
| **ChatGPT Desktop (Codex 탭) / Codex CLI** | <a href="https://openai.com/chatgpt/download/" target="_blank" rel="noopener noreferrer">ChatGPT Desktop</a> · <a href="https://openai.com/codex/" target="_blank" rel="noopener noreferrer">OpenAI Codex</a> | 마켓플레이스 추가 → 플러그인 추가 | GitHub URL 등록 후 **Codex 탭**에서 바로 사용 |
| **Gemini CLI** | <a href="https://geminicli.com" target="_blank" rel="noopener noreferrer">Gemini CLI</a> · <a href="https://github.com/google-gemini/gemini-cli" target="_blank" rel="noopener noreferrer">GitHub</a> | 확장 1줄 설치 (`--auto-update`) | 루트 `gemini-extension.json` 자동 인식 |
| **Google Antigravity** | <a href="https://antigravity.google" target="_blank" rel="noopener noreferrer">antigravity.google</a> | 루트 `plugin.json` 로컬 플러그인 추가 | Agent Plugins 1.0.0 & 네이티브 동시 호환 |
| **Cursor / Windsurf** | <a href="https://cursor.com/download" target="_blank" rel="noopener noreferrer">Cursor</a> · <a href="https://windsurf.com" target="_blank" rel="noopener noreferrer">Windsurf</a> | `skills/blog-autopilot-builder/` 복사 | `~/.agents/skills/blog-autopilot-builder` |

### Claude Code / Claude Desktop (Code 탭)
```bash
claude plugin marketplace add modootoday/datalab-extension-autopilot
claude plugin install datalab-extension-autopilot@datalab-autopilot --scope user
```

### ChatGPT Desktop (Codex 탭) / Codex CLI
```bash
codex plugin marketplace add https://github.com/modootoday/datalab-extension-autopilot
codex plugin add datalab-extension-autopilot@datalab-autopilot
```
> <a href="https://openai.com/chatgpt/download/" target="_blank" rel="noopener noreferrer">ChatGPT Desktop</a> 사용자는 설치 후 **Codex 탭**에서 새 스레드를 열면 `DataLab Blog Autopilot Builder` 플러그인과 시작 프롬프트를 바로 사용할 수 있습니다. (이미 터미널이 없다면 Codex 탭 채팅창에 상단 한 줄 프롬프트를 그대로 붙여넣어 진행해도 됩니다.)

### Gemini CLI
```bash
gemini extensions install https://github.com/modootoday/datalab-extension-autopilot --auto-update --consent
```

### Antigravity / Cursor / Windsurf
- **<a href="https://antigravity.google" target="_blank" rel="noopener noreferrer">Antigravity</a>**: 저장소 루트의 `plugin.json`을 로컬 플러그인으로 추가합니다.
- **<a href="https://cursor.com/download" target="_blank" rel="noopener noreferrer">Cursor</a> / <a href="https://windsurf.com" target="_blank" rel="noopener noreferrer">Windsurf</a> / 기타**: `skills/blog-autopilot-builder/` 디렉터리를 `~/.agents/skills/blog-autopilot-builder`에 복사합니다.

직접 설치를 마쳤다면 AI 채팅창에 아래 한 줄을 입력해 시작하세요.

```text
내 컴퓨터 환경을 진단하고 네이버 블로그 무인 자동화 플러그인을 처음부터 구축해 줘
```

---

## 자주 묻는 질문 (FAQ)

### 네이버 블로그 자동화를 쓰면 저품질이나 계정 제재를 받지 않나요?
자동 공개 발행, 예약 발행, 기존 글 삭제, 댓글·공감·이웃 자동 등록은 영구 차단됩니다. AI는 출처 교차검증, 사진 위치정보(EXIF) 제거, 행인 얼굴·차량번호 모자이크, 공정위 경제적 이해관계 표기 점검을 마친 뒤 네이버 **임시저장함**까지만 저장하며, 최종 발행은 사람이 직접 15~30분 이상 불규칙 간격으로 진행합니다.

### 코딩이나 터미널 명령어를 전혀 몰라도 설치할 수 있나요?
네. 사용 중인 AI 앱 채팅창에 상단의 한 줄 프롬프트를 복사해 붙여넣기만 하면 됩니다. Node.js나 Git이 설치되어 있지 않으면 OS별 설치 방법부터 안내하고, 내 PC 환경을 읽기 전용으로 진단한 뒤 쉬운 한국어 확인 질문 3번을 거쳐 자동 세팅합니다.

### 완전 무료인가요? 유료 이용권은 언제 필요한가요?
이 빌더 플러그인, 로컬 5탭 검수 보드, 오프라인 Excel(`.xlsx`)·Word(`.docx`) 모드, 수동 승인 실행은 **100% 무료(MIT)**입니다. 확장 프로그램 승인 팝업 없이 주말 무인 예약 실행을 돌리고 싶을 때만 <strong><a href="https://chromewebstore.google.com/detail/ldoknfkedngbdfgdkeicojmhnojgpdcb?hl=ko" target="_blank" rel="noopener noreferrer">데이터랩툴즈 도우미 확장</a> 설정 페이지</strong>에서 **자동승인 이용권(1시트 월 3,300원부터)**을 선택하면 됩니다(<a href="https://datalab.tools" target="_blank" rel="noopener noreferrer">datalab.tools</a>).

### 브라우저 연결 커넥터(`datalab-extension-mcp`)와 무엇이 다른가요?
<a href="https://github.com/modootoday/datalab-extension-mcp" target="_blank" rel="noopener noreferrer"><code>datalab-extension-mcp</code></a>는 브라우저를 연결하는 전용 커넥터이고, `datalab-extension-autopilot`은 내 PC(`127.0.0.1`)에 독립된 블로그 작업 폴더(`데이터랩툴즈`)·검수 보드·초상권 보호 흐름을 구축하는 선택형 로컬 빌더입니다. 커넥터나 Google 계정을 연결하지 않은 상태에서도 로컬 오프라인 모드로 바로 구축할 수 있습니다.

### 어떤 운영체제와 AI 앱을 지원하나요?
Windows, macOS, Linux를 모두 지원하며 <a href="https://claude.com/product/claude-code" target="_blank" rel="noopener noreferrer">Claude Code</a>, <a href="https://openai.com/codex/" target="_blank" rel="noopener noreferrer">Codex CLI</a>, <a href="https://geminicli.com" target="_blank" rel="noopener noreferrer">Gemini CLI</a>, <a href="https://antigravity.google" target="_blank" rel="noopener noreferrer">Google Antigravity</a>, <a href="https://cursor.com/download" target="_blank" rel="noopener noreferrer">Cursor</a>, <a href="https://windsurf.com" target="_blank" rel="noopener noreferrer">Windsurf</a>에 충돌 없이 동시 등록할 수 있습니다. 데스크톱 앱에서는 <a href="https://claude.com/download" target="_blank" rel="noopener noreferrer">Claude Desktop</a>의 **Code 탭**과 <a href="https://openai.com/chatgpt/download/" target="_blank" rel="noopener noreferrer">ChatGPT Desktop</a>의 **Codex 탭**에서 동일하게 실행할 수 있습니다.

<sub>최종 업데이트: 2026-12-03 · 라이선스: MIT · AI 검색 요약 문서: <a href="https://github.com/modootoday/datalab-extension-autopilot/blob/main/llms.txt" target="_blank" rel="noopener noreferrer">llms.txt</a></sub>

---

<details>
<summary><strong>개발자 · 기여자 기술 부록</strong> — 5계층 아키텍처 · Specfold 5대 거버넌스 · 검증 및 릴리스</summary>

<br />

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./assets/readme-architecture-dev-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="./assets/readme-architecture-dev-light.svg" />
    <img src="./assets/readme-architecture-dev-light.svg" width="100%" alt="5계층 비순환 모듈러 아키텍처 및 Specfold 5대 거버넌스 구조도" />
  </picture>
</div>

<br />

이 저장소는 AI 기반 개발의 장기 유지보수성을 극대화하기 위해 <a href="https://github.com/modootoday/specfold" target="_blank" rel="noopener noreferrer"><code>@modootoday/specfold</code></a> 정본으로 5대 거버넌스와 배포 계약을 강제합니다.

| 거버넌스 축 | 정본 문서 | 핵심 강제 규율 |
| :--- | :--- | :--- |
| **Architecture** | <a href="https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/architecture-governance.sot.md" target="_blank" rel="noopener noreferrer"><code>architecture-governance.sot.md</code></a> | 단일 책임 원칙(SRP), 모듈 `<=250`줄 제한, 순수 코어 + 주입형 I/O, 런타임 의존성 `0`개, 커넥터 저장소 신뢰 경계 격리 |
| **Agent** | <a href="https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/agent-governance.sot.md" target="_blank" rel="noopener noreferrer"><code>agent-governance.sot.md</code></a> | `spec context` 선행, `AGENTS.md <= 6KB`, `SKILL.md <= 180줄` Progressive Disclosure, Turn-1 `HARD STOP`, `bootstrap-state.json` 복구 |
| **Human** | <a href="https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/human-governance.sot.md" target="_blank" rel="noopener noreferrer"><code>human-governance.sot.md</code></a> | `Confirm 1/2/3` 승인, 자동 공개 발행 영구 차단, 기본 `PAUSED` 스케줄, `.bak` 백업 기반 설정 병합 |
| **Persona & Journey** | <a href="https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/persona-journey-governance.sot.md" target="_blank" rel="noopener noreferrer"><code>persona-journey-governance.sot.md</code></a> | 5대 타겟 페르소나(`P1`–`P5`), 5단계 사용자 여정, 공개 표면 투명성 및 비개발자 용어 가드, 7종 회귀 `evals/` |
| **Convention** | <a href="https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/convention-governance.sot.md" target="_blank" rel="noopener noreferrer"><code>convention-governance.sot.md</code></a> | 4계층 네임스페이스 분리, Node 22 ESM + `node --test`, Conventional Commits, 단일 명령 SemVer 동기화(`npm run release:bump`) |
| **Distribution** | <a href="https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/builder-distribution.sot.md" target="_blank" rel="noopener noreferrer"><code>builder-distribution.sot.md</code></a> | 6종 멀티 호스트 루트 매니페스트 정합성, 제로 훅 계약, 릴리스 스테이지 링크·호스트 CLI 검증 |

```bash
npm run check                   # 매니페스트 · 스킬 · 거버넌스 · 공개 표면 · 단위 테스트 · Specfold 전체 검증
npm test                        # Cross-OS 단위 테스트 (node --test)
npm run release:verify          # 매니페스트 버전 일관성 검증 (-- --tag vX.Y.Z 지원)
npm run release:bump -- 0.1.1   # 모든 매니페스트·SKILL.md 버전 원자적 동기화
```

기여 절차는 [CONTRIBUTING.md](./CONTRIBUTING.md), 행동 강령은 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md), 보안 제보는 [SECURITY.md](./SECURITY.md), 변경 이력은 [CHANGELOG.md](./CHANGELOG.md)를 참고하세요.

</details>
