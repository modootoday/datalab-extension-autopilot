# 데이터랩 블로그 오토파일럿 빌더 (`modootoday/datalab-extension-autopilot`)

> **신뢰 경계 안내**: 이 저장소는 브라우저 연결 전용 커넥터([`modootoday/datalab-extension-mcp`](https://github.com/modootoday/datalab-extension-mcp))와 **분리된 선택형 로컬 자동화 빌더**입니다. 네이버 블로그 자동 발행·삭제·댓글·공감·광고 집행은 영구 차단되며, 예약 스케줄은 기본 `PAUSED`(일시정지) 상태로 시작합니다. 사용자의 명시적 확인 3단계 없이는 어떤 로컬 파일이나 AI 앱 설정도 바꾸지 않습니다.

터미널이나 코딩을 몰라도 내 PC에 **네이버 블로그 무인 임시저장·검수 보드·운영 리포트 환경**을 처음부터 끝까지 자동으로 세팅해 주는 대화형 플러그인입니다. Windows, macOS, Linux를 모두 지원합니다.

## 가장 쉬운 설치: AI 앱에 한 줄 복사해서 맡기기 (추천)

명령어가 익숙하지 않다면 사용 중인 AI 앱(Antigravity, Claude Code, Codex CLI, Gemini CLI, Cursor, Windsurf 등) 채팅창에 아래 **한 줄**을 그대로 복사해 붙여넣으세요.

```text
https://github.com/modootoday/datalab-extension-autopilot 저장소를 내 AI 앱에 설치하고, Node.js나 Git이 없으면 설치 방법부터 안내한 뒤 내 PC 환경 점검과 첫 확인 질문부터 시작해 줘.
```

- **어떻게 진행되나요?** AI가 먼저 내 PC 환경(운영체제, 클라우드 동기화 폴더, 설치된 AI 앱, 필수 도구)을 **읽기 전용으로만 진단**한 뒤, 쉬운 한국어 질문 3번을 거쳐 설치·연동·첫 시험까지 단계별로 안내합니다.
- **설치 직후 바로 인식이 안 되거나 터미널이 없는 앱이라면?** Claude Desktop에서는 **Code 탭**에서 실행하고, 설치 직후 같은 대화에서 스킬이 자동 로드되지 않거나 샌드박스가 외부 네트워크를 막는 앱(예: 기본 Codex 샌드박스)에서는 아래 명령어로 설치한 뒤 새 대화를 열거나 `skills/blog-autopilot-builder/SKILL.md`를 직접 읽도록 안내하면 됩니다.

## 처음 설치부터 매일 운영까지 (사용자 여정)

1. **첫날 설치 (약 10분, 확인 3번)**: 위 한 줄을 붙여넣고 3번의 한국어 질문에 답하면, 클라우드 동기화(OneDrive/iCloud 등)를 피해 안전한 단일 폴더(`데이터랩툴즈`)와 5탭 검수 보드, AI 앱 연결까지 자동으로 끝납니다.
2. **평일 틈틈이 (선택, 0~2분)**: 찍어 둔 사진·영수증·메모를 바탕화면 `데이터랩툴즈` 바로가기 안의 `drafts/` 폴더에 던져 두기만 하면 됩니다. 아무것도 넣지 않아도 주말에 AI가 검색 트렌드로 소재를 발굴합니다.
3. **금~일 무인 제작 (AI 자동)**: AI가 출처 교차검증, 초상권(얼굴·번호판) 모자이크, 사진 위치정보(EXIF) 제거, 공정위 표기 점검을 거쳐 네이버 블로그 **임시저장함**에 초안을 쌓아 두고 알림을 보냅니다.
4. **편한 시간 검수 & 직접 발행 (주 5~10분)**: 5탭 보드에서 초안과 주간 운영 리포트를 훑고, 네이버 임시저장함에서 최종 확인 후 **15~30분 이상 불규칙 간격으로 직접 발행**합니다. 언제든 보드 1클릭 비상정지(`PAUSE_ALL`)로 전체 자동화를 즉시 멈출 수 있습니다.

## 비용과 안전 약속 (사전 안내)

| 항목 | 내용 |
| :--- | :--- |
| **이 빌더와 로컬 보드** | **100% 무료 (MIT)** — 네이버 확장이나 Google 계정을 아직 연결하지 않았어도 로컬 Excel(`.xlsx`)·Word(`.docx`) 모드로 중단 없이 구축할 수 있습니다. |
| **무인 예약 실행 시 선택 이용권** | 확장 프로그램 승인 팝업 없이 주말 무인 실행을 돌리려면 **데이터랩툴즈 도우미 확장 설정 페이지**의 **자동승인 이용권(1시트 월 3,300원부터)**이 필요합니다. 이용권이 없어도 구축·테스트와 수동 승인 실행은 그대로 가능합니다. |
| **절대 하지 않는 일** | 네이버 블로그 자동 발행·예약발행·글 삭제·댓글/공감/이웃 자동 등록·유료 광고 집행·네이버 로그인 쿠키 저장·영수증 없는 `내돈내산` 표기 |
| **다중 계정 & 프라이버시** | 블로그 계정마다 브라우저 프로필과 기억을 물리 격리하고, 사진 업로드 전 위치정보를 제거하며 행인 얼굴·차량번호를 가립니다. |

## 누구에게 맞나요?

- **비개발자 1인 블로거**: 명령어 없이 한 줄 복사로 시작하고, 잘못 발행될 걱정 없이 임시저장본만 5분 검수해 직접 올리고 싶은 분
- **다중 블로그·매장·브랜드 운영자**: 계정 혼선 차단, 공정위 경제적 이해관계 표기, 초상권 보호, 주간·월간 성과/트렌드 리포트가 필요한 분
- **로컬·보안 중시 사용자**: Google 연동 없이 오프라인 Excel/Word 보드와 내 PC 내부 전용(`127.0.0.1`) 환경으로만 안전하게 쓰고 싶은 분
- **AI 파워유저·개발자**: 여러 AI 앱에 충돌 없이 동시 등록하고, 백업·롤백·안전 업그레이드까지 체계적으로 관리하고 싶은 분

> 참고: 지금 바로 글 1편만 가볍게 쓰려는 경우라면 이 빌더를 실행하지 않으셔도 됩니다. 이 플러그인은 독립된 무인 자동화 환경 전체를 PC에 구축·설치할 때 사용합니다.

## 직접 명령어로 설치하기

사전 준비물: Node.js `>=22.0.0` (생성되는 자동화 런타임은 `>=20.11.0` 호환), Git (미설치 시 위 한 줄 프롬프트가 OS별 설치 명령을 먼저 안내합니다.)

### Claude Code
```bash
claude plugin marketplace add modootoday/datalab-extension-autopilot
claude plugin install datalab-extension-autopilot@datalab-autopilot --scope user
```

### Codex CLI
```bash
codex plugin marketplace add https://github.com/modootoday/datalab-extension-autopilot
codex plugin add datalab-extension-autopilot@datalab-autopilot
```

### Gemini CLI
```bash
gemini extensions install https://github.com/modootoday/datalab-extension-autopilot --auto-update --consent
```

### Antigravity / Cursor / Windsurf
- **Antigravity**: 저장소 루트의 `plugin.json` / `.antigravity-plugin/plugin.json`을 로컬 플러그인으로 추가합니다.
- **Cursor / Windsurf / 기타**: `skills/blog-autopilot-builder/` 디렉터리를 `~/.agents/skills/blog-autopilot-builder`에 복사합니다.

직접 설치를 마쳤다면 AI 채팅창에 아래 한 줄을 입력해 시작하세요.

```text
내 컴퓨터 환경을 진단하고 네이버 블로그 무인 자동화 플러그인을 처음부터 구축해 줘
```

---

<details>
<summary>개발자 · 기여자 기술 부록 (아키텍처 · Specfold 5대 거버넌스 · 검증 및 릴리스)</summary>

이 저장소는 AI 기반 개발의 장기 유지보수성을 극대화하기 위해 [`@modootoday/specfold`](https://github.com/modootoday/specfold) 정본으로 5대 거버넌스와 배포 계약을 강제합니다.

- **Architecture Governance** ([`architecture-governance.sot.md`](https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/architecture-governance.sot.md)): 단일 책임 원칙(SRP), 모듈 `<=250`줄 제한, 순수 코어 + 주입형 I/O, 런타임 의존성 `0`개, 커넥터 저장소와 신뢰 경계 격리
- **Agent Governance** ([`agent-governance.sot.md`](https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/agent-governance.sot.md)): `spec context` 선행, `AGENTS.md <= 6KB`, `SKILL.md <= 180줄` Progressive Disclosure, Turn-1 `HARD STOP`, `bootstrap-state.json` 복구, `evals/` 회귀 평가
- **Human Governance** ([`human-governance.sot.md`](https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/human-governance.sot.md)): `Confirm 1/2/3` 승인, 자동 공개 발행 영구 차단, 기본 `PAUSED` 스케줄, `.bak` 백업 기반 설정 병합
- **Persona & Journey Governance** ([`persona-journey-governance.sot.md`](https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/persona-journey-governance.sot.md)): 5대 타겟 페르소나(`P1`–`P5`), 5단계 사용자 여정, 공개 표면 투명성 및 비개발자 용어 가드
- **Convention Governance** ([`convention-governance.sot.md`](https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/convention-governance.sot.md)): 4계층 네임스페이스 분리, Node 22 ESM + `node --test`, Conventional Commits, 단일 명령 SemVer 동기화(`npm run release:bump`)
- **Distribution Contract** ([`builder-distribution.sot.md`](https://github.com/modootoday/datalab-extension-autopilot/blob/main/.spec/sot/builder-distribution.sot.md)): 7종 멀티 호스트 루트 매니페스트 정합성과 제로 훅 계약

```bash
npm run check                   # 매니페스트 · 스킬 · 거버넌스 · 공개 표면 · 단위 테스트 · Specfold 전체 검증
npm test                        # Cross-OS 단위 테스트 (node --test)
npm run release:bump -- 0.1.1   # 모든 매니페스트·SKILL.md 버전 원자적 동기화
```

기여 절차는 [CONTRIBUTING.md](./CONTRIBUTING.md), 행동 강령은 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md), 보안 제보는 [SECURITY.md](./SECURITY.md), 변경 이력은 [CHANGELOG.md](./CHANGELOG.md)를 참고하세요.

</details>
