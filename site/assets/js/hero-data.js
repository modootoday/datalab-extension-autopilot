export const SLIDES = [
  {
    id: "problem",
    kicker: "01 · WHY AUTOPILOT",
    headline: "매주 반복되는 블로그 작업, 안전하게 덜어낼 수 없을까?",
    summary: "소재 발굴부터 사진 정리, 초상권 가림 확인, 공정위 점검까지 매주 쌓이던 수동 작업을 안전하게 줄입니다.",
    metricManual: "수동 운영 · 주 4시간+ 반복",
    metricAutopilot: "오토파일럿 · 주 5~10분 검수",
    cueIndices: [0, 1],
  },
  {
    id: "setup",
    kicker: "02 · 1-LINE SETUP",
    headline: "코딩 없이 한 줄 복사, 읽기 전용 진단부터 시작",
    summary: "터미널 명령어를 몰라도 AI 앱 채팅창에 한 줄만 붙여넣으면 환경 점검과 안전 폴더 세팅이 진행됩니다.",
    metricManual: "수동 설정 · 터미널/경로 시행착오",
    metricAutopilot: "한 줄 복사 · 확인 질문 3회 후 세팅",
    cueIndices: [2, 3],
  },
  {
    id: "firewall",
    kicker: "03 · HARD FIREWALL",
    headline: "자동 발행 영구 차단, 기본 일시정지로 안전 보장",
    summary: "자동 공개·예약 발행, 글 삭제, 댓글·공감, 광고 집행, 쿠키 저장을 막고 예약은 기본 일시정지로 시작합니다.",
    metricManual: "위험 도구 · 무분별 자동 발행",
    metricAutopilot: "임시저장 전용 · 기본 PAUSED",
    cueIndices: [4, 5],
  },
  {
    id: "pipeline",
    kicker: "04 · WEEKLY FLOW",
    headline: "평일 2분 자료 드롭, 주말 무인 임시저장 완성",
    summary: "평일엔 사진과 영수증만 넣어두고, 주말엔 위치정보 제거·2단계 초상권 보호·공정위 점검을 마친 초안이 준비됩니다.",
    metricManual: "주말 몰아쓰기 · 사진/표기 누락 위험",
    metricAutopilot: "EXIF 제거 · 2단계 초상권 · 자동 초안",
    cueIndices: [6, 7],
  },
  {
    id: "board",
    kicker: "05 · 5-TAB REVIEW",
    headline: "내 PC 전용 5탭 검수 보드에서 주 5~10분 최종 확인",
    summary: "Google 연동 없이 오프라인 Excel·Word 모드로도 동작하며, 최종 발행은 사람이 직접 여유 간격으로 진행합니다.",
    metricManual: "산발적 파일 · 발행 간격 불규칙",
    metricAutopilot: "127.0.0.1 보드 · 오프라인 Office 지원",
    cueIndices: [8, 9],
  },
  {
    id: "cost",
    kicker: "06 · TRANSPARENT COST",
    headline: "핵심 기능 100% 무료, 주말 무인 승인만 선택",
    summary: "빌더·로컬 보드·오프라인 Office·수동 승인 실행은 100% 무료이며, 확장 무인 승인 이용권만 선택형(월 3,300원~)입니다.",
    metricManual: "숨겨진 구독 · 불명확한 과금",
    metricAutopilot: "100% 무료(MIT) · 선택 월 3,300원~",
    cueIndices: [10, 11],
  },
  {
    id: "quickstart",
    kicker: "07 · 30-SEC QUICKSTART",
    headline: "지금 30초 만에 내 PC 맞춤 환경을 진단해 보세요",
    summary: "Claude, ChatGPT, Antigravity, Gemini, Cursor 어디서나 한 줄 프롬프트로 바로 시작할 수 있습니다.",
    metricManual: "복잡한 설치 · 앱별 충돌 우려",
    metricAutopilot: "크로스 OS · 30초 퀵스타트 준비",
    cueIndices: [12, 13],
  },
];

export const CUES = [
  {
    id: "cue_00",
    slideIndex: 0,
    file: "cue_00.mp3",
    fallbackMs: 11328,
    text: "네이버 블로그를 꾸준히 운영하려면 소재 발굴부터 사진 정리, 초상권 모자이크, 글쓰기까지 매주 몇 시간씩 반복 작업이 쌓입니다.",
  },
  {
    id: "cue_01",
    slideIndex: 0,
    file: "cue_01.mp3",
    fallbackMs: 8760,
    text: "그렇다고 검증되지 않은 자동 발행 도구를 쓰면 계정 저품질이나 공정위 표기 누락 같은 위험을 피하기 어렵습니다.",
  },
  {
    id: "cue_02",
    slideIndex: 1,
    file: "cue_02.mp3",
    fallbackMs: 9072,
    text: "데이터랩툴즈 블로그 오토파일럿 빌더는 터미널을 몰라도 사용 중인 AI 앱 채팅창에 한 줄만 붙여넣으면 설치가 시작됩니다.",
  },
  {
    id: "cue_03",
    slideIndex: 1,
    file: "cue_03.mp3",
    fallbackMs: 9648,
    text: "먼저 내 PC 환경을 읽기 전용으로 점검하고, 클라우드 동기화 충돌을 피한 안전 폴더에 쉬운 한국어 질문 3번을 거쳐 구축합니다.",
  },
  {
    id: "cue_04",
    slideIndex: 2,
    file: "cue_04.mp3",
    fallbackMs: 14808,
    text: "가장 중요한 약속은 안전입니다. 자동 공개 발행, 예약 발행, 글 삭제, 댓글과 공감, 광고 집행, 쿠키 저장은 시스템에서 영구 차단됩니다.",
  },
  {
    id: "cue_05",
    slideIndex: 2,
    file: "cue_05.mp3",
    fallbackMs: 9888,
    text: "브라우저 연결 커넥터와 물리적으로 분리되어 있으며, 모든 예약 스케줄은 기본 일시정지 상태로 시작해 원치 않는 실행을 막습니다.",
  },
  {
    id: "cue_06",
    slideIndex: 3,
    file: "cue_06.mp3",
    fallbackMs: 11352,
    text: "첫날 10분 세팅이 끝나면 평일에는 사진과 영수증만 폴더에 가볍게 넣어두세요. 자료가 없어도 주말에 검색 트렌드로 소재를 발굴합니다.",
  },
  {
    id: "cue_07",
    slideIndex: 3,
    file: "cue_07.mp3",
    fallbackMs: 11712,
    text: "주말 동안 사진 위치정보 제거, 행인 얼굴과 차량번호 모자이크, 공정위 표기 점검을 마친 뒤 네이버 임시저장함까지만 안전하게 저장합니다.",
  },
  {
    id: "cue_08",
    slideIndex: 4,
    file: "cue_08.mp3",
    fallbackMs: 12144,
    text: "완성된 초안은 내 PC 전용 로컬 5탭 검수 보드에서 한눈에 확인합니다. Google 연동 없이 오프라인 Excel과 Word 모드로도 완벽히 동작합니다.",
  },
  {
    id: "cue_09",
    slideIndex: 4,
    file: "cue_09.mp3",
    fallbackMs: 9864,
    text: "마지막 공개 발행은 사람이 직접 임시저장함을 열어 15~30분 이상 불규칙한 간격으로 진행해 계정 신뢰도를 지킵니다.",
  },
  {
    id: "cue_10",
    slideIndex: 5,
    file: "cue_10.mp3",
    fallbackMs: 10992,
    text: "빌더 플러그인, 로컬 5탭 검수 보드, 오프라인 Excel·Word 모드, 수동 승인 실행은 모두 100% 무료 오픈소스입니다.",
  },
  {
    id: "cue_11",
    slideIndex: 5,
    file: "cue_11.mp3",
    fallbackMs: 11184,
    text: "승인 팝업 없이 주말 무인 예약 실행을 돌릴 때만 데이터랩툴즈 헬퍼 확장 설정에서 월 3,300원부터 시작하는 자동승인 이용권을 선택할 수 있습니다.",
  },
  {
    id: "cue_12",
    slideIndex: 6,
    file: "cue_12.mp3",
    fallbackMs: 13608,
    text: "Windows, macOS, Linux 어디서나 Claude, ChatGPT, Antigravity, Gemini, Cursor와 충돌 없이 바로 시작할 수 있습니다.",
  },
  {
    id: "cue_13",
    slideIndex: 6,
    file: "cue_13.mp3",
    fallbackMs: 8472,
    text: "지금 30초 퀵스타트를 열어 한 줄 프롬프트를 복사하고, 안전하고 꾸준한 네이버 블로그 운영을 경험해 보세요.",
  },
];

export const FX_CLIPS = {
  manual: "fx_manual.mp3",
  autopilot: "fx_autopilot.mp3",
};

export const PALETTES = {
  light: {
    canvasBg: "#f8fafc",
    glowA: "rgba(3, 199, 90, 0.14)",
    glowB: "rgba(11, 107, 203, 0.08)",
    grid: "rgba(148, 163, 184, 0.16)",
    cardBg: "#ffffff",
    cardBorder: "#cbd5e1",
    surfaceMuted: "#f1f5f9",
    ink: "#0f172a",
    muted: "#475569",
    brand: "#03c75a",
    brandFg: "#046b32",
    brandSoft: "#f3faf5",
    brandBorder: "#9ad9b4",
    accentFg: "#0b6bcb",
    accentSoft: "#eff6ff",
    accentBorder: "#93c5fd",
    warnFg: "#b91c1c",
    warnSoft: "#fef2f2",
    warnBorder: "#fca5a5",
  },
  dark: {
    canvasBg: "#0f172a",
    glowA: "rgba(3, 199, 90, 0.18)",
    glowB: "rgba(56, 189, 248, 0.10)",
    grid: "rgba(148, 163, 184, 0.10)",
    cardBg: "#131c31",
    cardBorder: "#334155",
    surfaceMuted: "#1e293b",
    ink: "#f8fafc",
    muted: "#cbd5e1",
    brand: "#03c75a",
    brandFg: "#34d399",
    brandSoft: "rgba(3, 199, 90, 0.14)",
    brandBorder: "rgba(3, 199, 90, 0.40)",
    accentFg: "#60a5fa",
    accentSoft: "rgba(59, 130, 246, 0.16)",
    accentBorder: "rgba(96, 165, 250, 0.38)",
    warnFg: "#fca5a5",
    warnSoft: "rgba(239, 68, 68, 0.16)",
    warnBorder: "rgba(248, 113, 113, 0.42)",
  },
};

export function totalDurationMs() {
  return CUES.reduce((sum, cue) => sum + cue.fallbackMs, 0);
}

export function cueStartMs(index) {
  let acc = 0;
  for (let i = 0; i < index && i < CUES.length; i += 1) {
    acc += CUES[i].fallbackMs;
  }
  return acc;
}

export function cueAtProgress(ratio) {
  const total = totalDurationMs();
  const target = Math.max(0, Math.min(1, ratio)) * total;
  let acc = 0;
  for (let i = 0; i < CUES.length; i += 1) {
    acc += CUES[i].fallbackMs;
    if (target <= acc || i === CUES.length - 1) {
      return i;
    }
  }
  return 0;
}

export function formatTimeMs(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}
