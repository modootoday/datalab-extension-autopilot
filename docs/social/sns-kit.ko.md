# SNS 공유 키트 — 데이터랩툴즈 블로그 오토파일럿 빌더 (Threads · X · 커뮤니티)

> **공식 명칭**: 데이터랩툴즈 블로그 오토파일럿 / 데이터랩툴즈 블로그 오토파일럿 빌더 (`DataLab Tools Blog Autopilot Builder`)  
> **공식 안내 페이지 (1차 유입 권장)**: https://autopilot.datalab.tools/  
> **GitHub 저장소 (오픈소스 MIT)**: https://github.com/modootoday/datalab-extension-autopilot  
> **시각 자산 위치**: [`docs/social/`](./)  
> - 링크 카드 / GitHub OG 프리뷰: `og-github-social-preview.png` (`1280×640`, 2:1)  
> - X 단일 와이드 카드: `x-hero-card.png` (`1200×675`, 16:9)  
> - Threads · X 캐러셀 6종: `carousel-01-hook.png` ~ `carousel-06-cta.png` (`1080×1350`, 4:5)

### 플랫폼별 글자 수 제한 기준 (모든 문구 검증 완료)

| 플랫폼 | 공식 제한 | 계산 규칙 · 실무 기준 |
| :--- | :--- | :--- |
| **Threads** | **500자 / 포스트** (댓글 동일) | 일반 문자 1자, 이모지는 UTF-8 바이트 수(4바이트 이상) 반영. 주제 태그 최대 1개(50자). 텍스트 첨부 시 최대 10,000자 가능. |
| **X (구 Twitter)** | 무료 **280 가중치** / Premium 25,000자 | **한글·한자·이모지 = 2**, 영문·숫자·공백 = 1, **모든 URL = 23(`t.co`)**. 한글만 쓰면 최대 약 140자. 무료 계정 게시 및 피드 "더 보기" 잘림 방지를 위해 **전 항목 ≤ 270 가중치**로 맞춤. |
| **카카오톡 오픈채팅** | 단문 접힘 약 **500자** (최대 50,000자) | "전체보기" 접힘 없이 한눈에 읽히도록 **≤ 400자** 유지. |

---

## 1. Threads (스레드) 공유 세트 — 전 항목 500자 이하

### A안 · 6장 캐러셀 메인 포스트 (추천 — 저장·공유 극대화)
> **첨부 이미지**: `carousel-01-hook.png` → `carousel-02-problem.png` → `carousel-03-install.png` → `carousel-04-journey.png` → `carousel-05-trust-cost.png` → `carousel-06-cta.png`  
> **게시 팁**: 본문에는 링크를 빼고, 게시 직후 첫 댓글에 공식 안내 페이지(`autopilot.datalab.tools`)와 한 줄 복사 문장을 답니다. 주제 태그는 `네이버블로그` 또는 `AI자동화` 중 **1개**만 지정하세요.

**본문 (그대로 복사)**
```text
네이버 블로그 준비부터 임시저장까지 AI가 맡아주는 무료 오픈소스,
'데이터랩툴즈 블로그 오토파일럿 빌더 v0.2.2'을 공개했습니다.

코딩 0줄로 최소 핵심 안전 뼈대만 세팅하고, 글쓰기 규칙은 내 폴더에서 내 방식대로 키웁니다. 안전 업그레이드 시 내 설정도 그대로 보존됩니다.

자동 발행은 코드로 영구 차단! 평일에 사진·영수증만 넣으면 주말에 교차검증 → 2단계 초상권 보호 → EXIF 제거 → 공정위 점검 후 '임시저장함'에만 쌓아둡니다.

사람은 주 5~10분, 로컬 5탭 보드에서 확인 후 직접 발행하세요. 빌더·보드(Excel·Word 포함)는 100% 무료(MIT), 무인 자동승인 이용권(월 3,300원~)만 선택입니다. 링크·복사는 첫 댓글 ↓
```

**첫 댓글 (게시 직후 바로 등록)**
```text
공식 안내 페이지 (한 줄 원클릭 복사 · 앱별 다운로드 링크):
https://autopilot.datalab.tools/

GitHub 저장소 (무료 MIT):
https://github.com/modootoday/datalab-extension-autopilot

AI 채팅창에 아래 한 줄만 복사해서 붙여넣으면 시작됩니다:

"https://github.com/modootoday/datalab-extension-autopilot 저장소를 내 AI 앱에 설치하고, Node.js나 Git이 없으면 설치 방법부터 안내한 뒤 내 PC 환경 점검과 첫 확인 질문부터 시작해 줘."

확인 질문 3번에 답하기 전까지 PC 파일·설정은 1건도 바꾸지 않습니다.
```

---

### B안 · 연속 스레드 (타래 5편 — 텍스트 중심, 1번에 `carousel-01-hook.png` 첨부)

**1/5**
```text
네이버 블로그를 꾸준히 못 쓰는 이유는 글솜씨보다 '준비 과정' 때문입니다.

사진 고르기, 행인 얼굴·차량번호 가림 확인, 사진 위치정보(EXIF) 지우기, 공정위 표기 점검까지 매번 직접 하다 보면 금방 지칩니다.
그렇다고 자동 발행 봇을 돌리자니 저품질과 계정 제재가 걸리죠.

그래서 "준비는 AI가, 발행은 사람이" 원칙으로 '데이터랩툴즈 블로그 오토파일럿 빌더'를 무료 오픈소스(MIT)로 공개했습니다. (타래)
```

**2/5**
```text
설치는 터미널 없이 문장 한 줄로 시작합니다.

공식 안내 페이지(autopilot.datalab.tools)에서 설치 문장을 복사해 AI 앱에 붙여넣으세요.
Claude Desktop(Code 탭), ChatGPT Desktop(Codex 탭), Claude Code, Codex CLI, Gemini CLI, Antigravity, Cursor, Windsurf를 지원합니다.

먼저 PC를 읽기 전용으로 진단해 OneDrive·iCloud 충돌을 피한 안전 폴더('데이터랩툴즈')를 제안하고, Node.js·Git이 없으면 설치법부터 안내합니다.
```

**3/5**
```text
세팅이 끝나면 일주일 운영에 쓰는 시간은 5~10분이면 충분합니다.

• 평일 0~2분: 사진·영수증·메모를 폴더에 드롭 (비워둬도 주말에 트렌드 자동 발굴)
• 금~일 자동: 출처 교차검증 + 초상권 가림(로컬 CV 블러·수동 게이트) + EXIF 제거 + 공정위 점검 후 임시저장
• 편한 시간 5~10분: 로컬 5탭 검수 보드 확인 후 15~30분+ 불규칙 간격으로 직접 발행
```

**4/5**
```text
하지 않는 일도 처음부터 못 박았습니다.

✕ 자동 공개 발행 · 예약 발행
✕ 기존 글 삭제 · 임의 수정
✕ 댓글 · 공감 · 이웃 자동 등록
✕ 네이버 로그인 쿠키 저장
✕ 영수증 없는 '내돈내산' 표기

예약은 기본 일시정지(PAUSED)로 시작하고, 보드에서 1클릭 비상정지(PAUSE_ALL)로 즉시 멈출 수 있습니다.
브라우저 확장이나 Google 계정 없이도 로컬 Excel·Word 보드로 바로 시작할 수 있습니다.
```

**5/5**
```text
빌더는 최소 핵심 안전 뼈대만 관리하며, 안전 업그레이드 시 내 규칙·프로필·초안·알림 설정을 그대로 보존합니다.
로컬 5탭 보드·Excel·Word 모드·수동 승인 실행은 100% 무료(MIT), 주말 무인 확장 승인 생략용 이용권(월 3,300원~)만 선택입니다.

공식 안내 페이지 (1클릭 복사 · 설치 가이드):
https://autopilot.datalab.tools/

GitHub 저장소:
https://github.com/modootoday/datalab-extension-autopilot
```

---

### C안 · 초단문 저장 유도형 (이미지 `carousel-03-install.png` 1장 첨부)
```text
코딩 없이 네이버 블로그 '무인 임시저장' 세팅하는 무료 오픈소스 v0.2.2.
데이터랩툴즈 블로그 오토파일럿 빌더입니다.

AI 채팅창에 한 줄 복사 → 확인 질문 3번 → 끝.
• 자동 발행 · 예약발행 · 댓글 · 쿠키 저장 영구 차단
• 최소 핵심 안전 뼈대 구축 · 업그레이드 시 내 규칙/설정 보존
• 2단계 초상권 가림 보호(로컬 CV 블러·수동 게이트) & EXIF 제거
• Win · Mac · Linux 무료 MIT (Claude · ChatGPT Codex · Gemini · Antigravity)

주말에 써보실 분은 저장해 두세요. 공식 페이지·복사 문장은 첫 댓글 ↓
```

---

## 2. X (구 Twitter) 공유 세트 — 전 항목 무료 계정 280 가중치 이하

### A안 · 단일 와이드 카드 + 답글 타래 5편 (추천 — 무료/유료 모두 무잘림)
> **첨부 이미지**: `x-hero-card.png` (`1200×675`, 16:9)  
> **게시 팁**: 1/5 메인 트윗에는 링크 없이 `x-hero-card.png`만 붙여 피드 노출을 확보하고, 2/5 답글에 공식 안내 페이지(`https://autopilot.datalab.tools/`) OG 카드를 붙입니다.

**메인 트윗 (1/5)**
```text
코딩 0줄. AI 앱에 한 줄만 붙여넣으면 네이버 블로그 무인 '임시저장' 환경이 세팅됩니다.

데이터랩툴즈 블로그 오토파일럿 빌더 (무료 MIT)
- 자동 발행·댓글·쿠키 저장 영구 차단
- 초상권 가림 보호 & EXIF 제거
- Win/Mac/Linux · Claude/Codex/Gemini/Antigravity

링크·설치 ↓
```

**답글 (2/5 — 공식 사이트 OG 카드 노출)**
```text
공식 안내 페이지 (한 줄 원클릭 복사 · 앱 다운로드):
https://autopilot.datalab.tools/

GitHub (v0.2.2 MIT):
https://github.com/modootoday/datalab-extension-autopilot

터미널 없이 시작하려면 위 사이트의 한 줄 프롬프트를 Claude Code 탭이나 ChatGPT Codex 탭에 붙여넣으세요.
```

**답글 (3/5 — 신뢰 경계 · 최소 코어 · 투명한 비용)**
```text
datalab-extension-mcp와 분리된 로컬 빌더(127.0.0.1)입니다.

- 최소 안전 뼈대 + 업그레이드 시 내 설정 보존
- 클라우드 자동 회피 · Excel/Word 보드
- 기본 PAUSED + PAUSE_ALL 비상정지
- 빌더 무료 / 자동승인(월 3,300원~)만 선택
```

**답글 (4/5 — 개발자 CLI: Claude Code · Antigravity)**
```text
Claude Code:
claude plugin marketplace add modootoday/datalab-extension-autopilot
claude plugin install datalab-extension-autopilot@datalab-autopilot --scope user

Antigravity:
루트 plugin.json을 로컬 플러그인으로 추가하세요.
```

**답글 (5/5 — 개발자 CLI: Codex · Gemini CLI)**
```text
Codex CLI / ChatGPT Codex:
codex plugin marketplace add https://github.com/modootoday/datalab-extension-autopilot
codex plugin add datalab-extension-autopilot@datalab-autopilot

Gemini CLI:
gemini extensions install https://github.com/modootoday/datalab-extension-autopilot --auto-update --consent
```

---

### B안 · X 4장 이미지 그리드 포스트
> **첨부 이미지 4장**: `carousel-01-hook.png`, `carousel-03-install.png`, `carousel-04-journey.png`, `carousel-05-trust-cost.png`

```text
블로그 소재 정리·초상권 가림 확인·EXIF 제거·임시저장만 AI에게 맡기고 발행은 직접 하는 무료 오픈소스 '데이터랩툴즈 블로그 오토파일럿 빌더'를 공개했습니다.

AI 앱 한 줄 복사 → 확인 3회 → 주 5분 검수 완성.
공식 사이트는 답글 ↓ #네이버블로그 #AI자동화
```

---

### C안 · 글로벌 AI/개발자 커뮤니티용 영문 X 포스트
> **첨부 이미지**: `og-github-social-preview.png` (`1280×640`)

**Main Post (EN)**
```text
DataLab Tools Blog Autopilot Builder (v0.2.2, MIT) — minimal core starter + upgrade-safe Naver Blog draft-only plugin for Claude, Codex, Gemini CLI & Antigravity.

- Hard-blocks auto-publish, spam & cookies
- EXIF strip + 2-tier privacy + 5-tab board

Links ↓
```

**Reply (EN)**
```text
Official guide & 1-click prompt copy:
https://autopilot.datalab.tools/

GitHub repo & v0.2.2 release:
https://github.com/modootoday/datalab-extension-autopilot

AI-readable summary (llms.txt):
https://autopilot.datalab.tools/llms.txt
```

---

## 3. 카카오톡 오픈채팅 · 커뮤니티 (네이버 카페 · 디스콰이엇 등) 공유 세트

### A안 · 오픈채팅 / 단톡방 짧은 공유형 ("전체보기" 접힘 방지, 400자 이하)
```text
네이버 블로그 준비·초상권 가림·EXIF 제거·임시저장까지 내 PC에서 자동 세팅해 주는 무료 오픈소스 '데이터랩툴즈 블로그 오토파일럿 빌더 v0.2.2'입니다.

• 최소 핵심 안전 뼈대만 세팅하고 안전 업그레이드 시 내 규칙·프로필·설정을 그대로 보존
• 자동 발행·예약발행·댓글 영구 차단 (임시저장까지만 자동, 발행은 직접)
• 코딩 없이 Claude Desktop·ChatGPT Codex 등에 한 줄 복사 / 빌더·보드 100% 무료 (MIT)

안내와 한 줄 복사 버튼:
https://autopilot.datalab.tools/
```

### B안 · 블로그 · AI 커뮤니티 소개글 템플릿 (네이버 카페 · 디스콰이엇 · 긱뉴스)
```text
[무료 오픈소스] 코딩 없이 한 줄로 세팅하는 네이버 블로그 무인 임시저장 환경 — 데이터랩툴즈 블로그 오토파일럿 빌더

블로그를 꾸준히 운영하다 보면 글 자체보다 사진 정리, 행인 얼굴·차량번호 가림 확인(로컬 CV 선택 시 자동 블러, 기본은 업로드 전 수동 가림 게이트), 사진 위치정보(EXIF) 제거, 공정위 표기 확인 같은 반복 작업에서 가장 먼저 지칩니다. 반대로 자동 발행 봇은 저품질과 계정 제재 위험 때문에 선뜻 쓰기 어렵습니다.

그래서 "준비는 AI가, 최종 발행은 사람이 직접"이라는 원칙으로 내 PC(127.0.0.1)에 독립된 블로그 자동화 환경을 만들어 주는 '데이터랩툴즈 블로그 오토파일럿 빌더'(MIT 오픈소스)를 공개했습니다.

1. 터미널 없이 한 줄 복사로 시작
사용 중인 AI 앱(Claude Desktop Code 탭, ChatGPT Desktop Codex 탭, Claude Code, Codex CLI, Gemini CLI, Google Antigravity 등) 채팅창에 문장 한 줄을 붙여넣으면 PC 환경을 읽기 전용으로 먼저 진단하고, 쉬운 한국어 확인 질문 3번을 거쳐 설치합니다.

2. 계정 안전 · 최소 핵심 뼈대 · 업그레이드 보존
자동 공개·예약 발행, 글 삭제, 댓글·공감·이웃 자동 등록, 로그인 쿠키 저장, 영수증 없는 '내돈내산' 표기는 코드 수준에서 영구 차단됩니다. v0.2.0부터 빌더는 최소 핵심 안전 뼈대만 세팅하고, 글쓰기 문체와 업종 규칙은 내 폴더에서 직접 키웁니다. 안전 업그레이드를 실행해도 기존 규칙·프로필·임시저장 초안·비상정지(PAUSE_ALL)·알림 설정은 덮어쓰지 않고 보존됩니다. 모든 예약 스케줄은 기본 일시정지(PAUSED) 상태로 시작합니다.

3. 주 5~10분 검수 루틴 & 투명한 비용
평일에 사진·영수증만 넣어두면(비워둬도 트렌드 자동 발굴) 주말에 초안을 임시저장함에 쌓아둡니다. 빌더, 로컬 5탭 검수 보드, 오프라인 Excel/Word 모드, 수동 승인 실행은 모두 무료(MIT)이며, 주말 무인 예약 실행 시 확장 승인 팝업만 생략하고 싶을 때 헬퍼 확장의 자동승인 이용권(1시트 월 3,300원~)을 선택할 수 있습니다.

• 공식 안내 페이지 (1클릭 복사 · 앱별 공식 링크): https://autopilot.datalab.tools/
• GitHub 저장소 (MIT): https://github.com/modootoday/datalab-extension-autopilot
```
