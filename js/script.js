/* eslint-disable no-undef */
/* 위 라인은 템플릿 환경에 따라 필요 없으면 지워도 됨 */

/**
 * 기본 설정 (초 단위)
 */
const DEFAULTS = {
  focus: 25 * 60,
  rest: 5 * 60,
  long: 15 * 60,
  cycles: 4,
};

/**
 * 타이머 상태
 */
const state = {
  mode: "focus", // "focus" | "rest" | "long"
  running: false,
  timeLeft: 0,
  finishedFocus: 0,
  tickHandle: null,
};

/**
 * DOM 참조
 * (script 태그에 defer를 걸었으므로 바로 실행해도 안전함)
 */
const cardEl = document.querySelector(".cp-card");
const titleEl = document.querySelector(".cp-title");
const imageEl = document.querySelector(".cp-image");

const prevButton = document.querySelector(".cp-ctrl-prev");
const playButton = document.querySelector(".cp-ctrl-play");
const nextButton = document.querySelector(".cp-ctrl-next");

const playIconEl = playButton.querySelector(".icon-play");
const pauseIconEl = playButton.querySelector(".icon-pause");

const hoursEl = document.querySelector(".cp-hours");
const minutesEl = document.querySelector(".cp-minutes");
const secondsEl = document.querySelector(".cp-seconds");

const pillFocusEl = document.querySelector(".cp-pill-focus");
const pillRestEl = document.querySelector(".cp-pill-rest");
const pillCycleEl = document.querySelector(".cp-pill-cycle");

/**
 * 유틸: 초 → 시/분/초로 표시
 */
const renderNumbers = (totalSeconds) => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  hoursEl.textContent = String(hours).padStart(2, "0");
  minutesEl.textContent = String(minutes).padStart(2, "0");
  secondsEl.textContent = String(seconds).padStart(2, "0");
};

/**
 * 모드/라벨 표시 업데이트
 */
const renderLabels = () => {
  const isFocus = state.mode === "focus";
  const isRest = !isFocus;

  // 카드 색상
  cardEl.classList.remove("cp-accent-red", "cp-accent-green");
  cardEl.classList.add(isFocus ? "cp-accent-red" : "cp-accent-green");

  // 제목
  titleEl.textContent = isRest ? "“Chillin’”" : "“Cookin’ today”";

  const focusMinutes = Math.round(DEFAULTS.focus / 60);
  const restMinutes = Math.round(DEFAULTS.rest / 60);

  // Focus 회차 표시는 (현재 집중 중일 때만 +1) 로직 유지
  const displayFocusCount = isFocus
    ? Math.min(state.finishedFocus + 1, DEFAULTS.cycles)
    : Math.min(state.finishedFocus, DEFAULTS.cycles);

  pillFocusEl.textContent = `💼 ${focusMinutes} Min`;
  pillRestEl.textContent = `☕ ${restMinutes} Min`;
  pillCycleEl.textContent = `⏳ ${displayFocusCount}/${DEFAULTS.cycles}`;

  // pill 활성 상태
  pillFocusEl.classList.remove("active");
  pillRestEl.classList.remove("active");
  if (isFocus) {
    pillFocusEl.classList.add("active");
  } else {
    pillRestEl.classList.add("active");
  }
};

/**
 * 모드별 이미지/회전
 */
const updateRotation = () => {
  if (state.running) {
    imageEl.classList.add("rotating");
  } else {
    imageEl.classList.remove("rotating");
  }
};

const applyTheme = () => {
  const isRest = state.mode !== "focus";

  // 이미지 파일은 index.html과 같은 폴더에 tomato.png / vinyl.png 를 두면 된다.
  if (isRest) {
    imageEl.setAttribute("src", "vinyl.png");
    imageEl.setAttribute("alt", "vinyl");
  } else {
    imageEl.setAttribute("src", "tomato.png");
    imageEl.setAttribute("alt", "tomato");
  }

  updateRotation();
};

/**
 * 타이머 종료 후 모드 전환
 */
const completeSessionAndSwitch = () => {
  if (state.mode === "focus") {
    state.finishedFocus += 1;

    if (state.finishedFocus >= DEFAULTS.cycles) {
      state.mode = "long";
    } else {
      state.mode = "rest";
    }
  } else if (state.mode === "rest") {
    state.mode = "focus";
  } else if (state.mode === "long") {
    // 한 세트 완전히 끝난 뒤 초기화
    state.mode = "focus";
    state.running = false;
    state.finishedFocus = 0;
    state.timeLeft = 0;

    if (state.tickHandle !== null) {
      clearInterval(state.tickHandle);
      state.tickHandle = null;
    }

    // 버튼 아이콘 다시 ▶ 로
    playIconEl.style.display = "inline-block";
    pauseIconEl.style.display = "none";

    applyTheme();
    renderLabels();
    renderNumbers(0);
    return;
  }

  state.timeLeft = DEFAULTS[state.mode];
  applyTheme();
  renderLabels();
  renderNumbers(state.timeLeft);
};

/**
 * 1초에 한 번씩 호출되는 tick
 */
const tick = () => {
  if (!state.running) {
    return;
  }

  if (state.timeLeft > 0) {
    state.timeLeft -= 1;
    renderNumbers(state.timeLeft);
    return;
  }

  completeSessionAndSwitch();
};

/**
 * 시작/일시정지 토글
 */
const toggleStartPause = () => {
  if (!state.running && state.timeLeft <= 0) {
    state.timeLeft = DEFAULTS[state.mode];
    renderNumbers(state.timeLeft);
  }

  state.running = !state.running;

  const showPlay = !state.running;
  playIconEl.style.display = showPlay ? "inline-block" : "none";
  pauseIconEl.style.display = showPlay ? "none" : "inline-block";

  updateRotation();

  if (state.running) {
    if (state.tickHandle !== null) {
      clearInterval(state.tickHandle);
    }
    state.tickHandle = setInterval(() => {
      tick();
    }, 1000);
  } else if (state.tickHandle !== null) {
    clearInterval(state.tickHandle);
    state.tickHandle = null;
  }
};

/**
 * 다음 모드로 건너뛰기 (⏭)
 */
const skipForward = () => {
  if (state.mode === "focus") {
    state.finishedFocus += 1;
    const shouldLong =
      state.finishedFocus % DEFAULTS.cycles === 0 && state.finishedFocus > 0;
    state.mode = shouldLong ? "long" : "rest";
  } else {
    state.mode = "focus";
  }

  state.timeLeft = DEFAULTS[state.mode];
  applyTheme();
  renderLabels();
  renderNumbers(state.timeLeft);
};

/**
 * 이전 모드로 건너뛰기 (⏮)
 */
const skipBack = () => {
  if (state.mode !== "focus") {
    state.mode = "focus";
  } else {
    state.mode = "rest";
  }

  state.timeLeft = DEFAULTS[state.mode];
  applyTheme();
  renderLabels();
  renderNumbers(state.timeLeft);
};

/**
 * 초기화: 기본 라벨/숫자 세팅
 */
const init = () => {
  state.mode = "focus";
  state.running = false;
  state.timeLeft = DEFAULTS.focus;
  state.finishedFocus = 0;

  renderLabels();
  renderNumbers(state.timeLeft);
  applyTheme();

  // 이벤트 리스너
  playButton.addEventListener("click", () => {
    toggleStartPause();
  });

  prevButton.addEventListener("click", () => {
    skipBack();
  });

  nextButton.addEventListener("click", () => {
    skipForward();
  });
};

init();
