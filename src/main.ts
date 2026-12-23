import "./style.css";
import {
  centuryMarks,
  formatYearRange,
  siteMeta,
  sortedMovies,
  timelineEvents,
  timelineRange,
} from "./data";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("#app container was not found.");
}

let selectedIndex = Math.max(
  0,
  sortedMovies.findIndex((movie) => movie.title === "왕의 남자"),
);
let currentMovies = [...sortedMovies];
let searchQuery = "";
let searchDraft = "";
let trackWidth = 9600;
const trackPadding = 180;
let posterCards: HTMLAnchorElement[] = [];
let movieRanges: HTMLElement[] = [];
let timelineTrack: HTMLElement | null = null;
let timelineSection: HTMLElement | null = null;
let carouselWindow: HTMLElement | null = null;
let searchForm: HTMLFormElement | null = null;
let searchInput: HTMLInputElement | null = null;
let activeDetail: HTMLElement | null = null;
let activeTitleText: HTMLElement | null = null;
let activePeriodText: HTMLElement | null = null;
let activeYearText: HTMLElement | null = null;
let activeFocusText: HTMLElement | null = null;
let activeReleaseText: HTMLElement | null = null;
let activeCountText: HTMLElement | null = null;
let searchHint: HTMLElement | null = null;
let lastRenderedMovieId: string | null = null;
let hasMounted = false;
let liveRegion: HTMLElement | null = null;
let connectorLine: HTMLElement | null = null;
let touchStartX = 0;
let touchStartY = 0;
let touchCurrentX = 0;
let prefersReducedMotion = false;

const clampIndex = (index: number) =>
  Math.max(0, Math.min(index, currentMovies.length - 1));

const yearToRatio = (year: number) =>
  (year - timelineRange.start) / (timelineRange.end - timelineRange.start);

const yearToTrackX = (year: number) =>
  trackPadding + yearToRatio(year) * (trackWidth - trackPadding * 2);

const getOffsetX = (offset: number) => {
  const nearStep = Math.min(278, window.innerWidth * 0.28);
  const farStep = Math.min(396, window.innerWidth * 0.39);

  if (offset === 0) {
    return 0;
  }

  if (Math.abs(offset) === 1) {
    return offset * nearStep;
  }

  return offset * farStep;
};

const getOffsetScale = (offset: number) => {
  if (offset === 0) {
    return 1;
  }

  if (Math.abs(offset) === 1) {
    return 0.74;
  }

  return 0.52;
};

const getOffsetOpacity = (offset: number) => {
  if (offset === 0) {
    return 1;
  }

  if (Math.abs(offset) === 1) {
    return 0.72;
  }

  return 0.18;
};

const getOffsetBlur = (offset: number) => {
  if (offset === 0) {
    return 0;
  }

  if (Math.abs(offset) === 1) {
    return 0.4;
  }

  return 1.7;
};

const syncMeasurements = () => {
  trackWidth = Math.max(
    window.innerWidth * 5.4,
    (timelineRange.end - timelineRange.start) * 6.2,
    currentMovies.length * 84,
    9600,
  );
};

const syncMotionPreference = () => {
  prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.toggle("reduced-motion", prefersReducedMotion);
};

const getActivePosterMetrics = () => {
  const activePoster = posterCards[selectedIndex];

  if (!activePoster || !timelineSection) {
    return null;
  }

  const sectionRect = timelineSection.getBoundingClientRect();
  const posterTop = activePoster.offsetTop;
  const posterWidth = activePoster.offsetWidth;
  const posterHeight = posterWidth * 1.5;
  const posterBottom = posterTop + posterHeight;
  const posterCenterX = window.innerWidth / 2 - sectionRect.left;

  return { posterBottom, posterCenterX };
};

const preloadAdjacentPosters = () => {
  [selectedIndex - 1, selectedIndex + 1].forEach((index) => {
    if (index < 0 || index >= currentMovies.length) {
      return;
    }

    const preloadImage = new Image();
    preloadImage.src = posterSrc(currentMovies[index].posterUrl);
  });
};

const updateAnnouncement = () => {
  if (!liveRegion) {
    return;
  }

  const activeMovie = currentMovies[selectedIndex];
  if (!activeMovie) {
    liveRegion.textContent = searchQuery
      ? `"${searchQuery}" 검색 결과가 없습니다.`
      : "";
    return;
  }
  const periodText =
    activeMovie.settingStart === activeMovie.settingEnd
      ? `${activeMovie.settingStart}년`
      : `${activeMovie.settingStart}년부터 ${activeMovie.settingEnd}년`;

  liveRegion.textContent = `현재 ${selectedIndex + 1}번째 영화 ${activeMovie.title}. 시대 배경은 ${periodText}. 개봉 연도는 ${activeMovie.releaseYear}년.`;
};

const defaultHintMarkup = `<kbd aria-hidden="true">←</kbd><kbd aria-hidden="true">→</kbd> 키로 시대를 이동할 수 있어요`;

const setSearchHint = (message?: string, isError = false) => {
  if (!searchHint) {
    return;
  }

  searchHint.classList.toggle("is-error", isError);
  if (message) {
    searchHint.textContent = message;
  } else {
    searchHint.innerHTML = defaultHintMarkup;
  }
};

const chevronIcon = (direction: "left" | "right") => `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="${direction === "left" ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6"}" />
  </svg>
`;

const applySearch = () => {
  searchQuery = searchDraft.trim();

  currentMovies = [...sortedMovies];

  if (!searchQuery) {
    updateScene();
    return;
  }

  const keyword = searchQuery.toLowerCase();
  const matchedIndex = currentMovies.findIndex((movie) => {
    return (
      movie.title.toLowerCase().includes(keyword) ||
      movie.historicalFocus.toLowerCase().includes(keyword) ||
      movie.period.toLowerCase().includes(keyword)
    );
  });

  if (matchedIndex === -1) {
    if (liveRegion) {
      liveRegion.textContent = `"${searchQuery}" 검색 결과가 없습니다.`;
    }
    setSearchHint(`"${searchQuery}" 검색 결과가 없습니다.`, true);
    return;
  }

  setSearchHint();

  selectedIndex = matchedIndex;
  updateScene();
};

const escapeXml = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[ch] ?? ch);

/** 포스터를 못 불러올 때 쓰는 무채색 대체 이미지 (영화 제목을 넣어 어떤 영화인지 알 수 있게) */
const fallbackPoster = (title: string) => {
  const safe = escapeXml(title.length > 14 ? `${title.slice(0, 13)}…` : title);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300"><rect width="200" height="300" fill="#f5f5f5"/><rect x="10.5" y="10.5" width="179" height="279" rx="10" fill="none" stroke="rgba(0,0,0,0.08)"/><text x="100" y="146" text-anchor="middle" font-family="Pretendard, system-ui, sans-serif" font-size="17" font-weight="600" fill="#0a0a0a">${safe}</text><text x="100" y="172" text-anchor="middle" font-family="Pretendard, system-ui, sans-serif" font-size="11" fill="#737373">포스터를 불러오지 못했어요</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

/** 저장소에 받아 둔 포스터(posters/…)와 대체 이미지(/…)는 배포 경로(base) 기준으로 바꾼다. */
const posterSrc = (url: string) => {
  if (/^https?:\/\//.test(url)) return url;
  return `${import.meta.env.BASE_URL}${url.replace(/^\/+/, "")}`;
};

// 포스터 주소가 만료되거나 막히면 대체 이미지를 보여 준다 (error 이벤트는 버블링되지 않아 캡처 단계에서 받음)
document.addEventListener(
  "error",
  (event) => {
    const target = event.target;
    if (target instanceof HTMLImageElement && target.hasAttribute("data-poster") && !target.dataset.fallback) {
      target.dataset.fallback = "true";
      target.src = fallbackPoster(target.dataset.posterTitle ?? "");
    }
  },
  true,
);

const createPosterMarkup = () =>
  currentMovies
    .map((movie, index) => {
      const safeTitle = `${movie.title} · ${movie.historicalFocus}`;

      return `
        <a
          class="poster-card"
          data-card-index="${index}"
          href="${movie.link}"
          target="_blank"
          rel="noreferrer noopener"
          title="${safeTitle}"
        >
          <img src="${posterSrc(movie.posterUrl)}" alt="${movie.title} 포스터" loading="lazy" data-poster data-poster-title="${movie.title}" />
        </a>
      `;
    })
    .join("");

const createEventMarkup = () => {
  const sortedEvents = [...timelineEvents].sort((left, right) => left.year - right.year);
  const rowLastX: number[] = [];

  return sortedEvents
    .map((event) => {
      const x = yearToTrackX(event.year);
      let row = 0;

      while (rowLastX[row] !== undefined && x - rowLastX[row] < 128) {
        row += 1;
      }

      rowLastX[row] = x;

      return `
        <div
          class="timeline-event"
          style="left: ${x}px; --event-offset: ${row * 32}px"
        >
          <span class="timeline-event__line"></span>
          <span class="timeline-event__label">${event.label}</span>
        </div>
      `;
    })
    .join("");
};

const createCenturyMarkup = () =>
  centuryMarks
    .map(
      (year) => `
        <div class="century-mark" style="left: ${yearToTrackX(year)}px">
          <span class="century-mark__line"></span>
          <span class="century-mark__label">${year}</span>
        </div>
      `,
    )
    .join("");

const createRangeMarkup = () =>
  currentMovies
    .map((movie, index) => {
      const startX = yearToTrackX(movie.settingStart);
      const endX = yearToTrackX(movie.settingEnd);
      const rangeWidth = Math.max(endX - startX, 18);

      return `
        <span
          class="movie-range"
          data-range-index="${index}"
          style="left: ${startX}px; width: ${rangeWidth}px"
        ></span>
      `;
    })
    .join("");

const render = () => {
  syncMeasurements();

  app.innerHTML = `
    <main class="page-shell${hasMounted ? "" : " is-entering"}">
      <header class="page-header">
        <div class="page-header__top">
          <div class="page-header__title-block">
            <p class="page-header__eyebrow">
              <span class="page-header__badge">${sortedMovies.length}편</span>
              한국 역사영화 아카이브
            </p>
            <h1>${siteMeta.title}</h1>
            <p class="page-header__description">${siteMeta.description}</p>
            <p class="page-header__credit">
              <span>만든 사람 ${siteMeta.authorName}</span>
              <span class="page-header__divider" aria-hidden="true"></span>
              <a href="${siteMeta.githubUrl}" target="_blank" rel="noreferrer noopener">
                ${siteMeta.githubLabel}
              </a>
            </p>
          </div>

          <form class="header-search" data-search-form aria-label="영화 검색">
            <label class="header-search__label" for="movie-search">영화 검색</label>
            <div class="header-search__controls">
              <div class="header-search__field">
                <svg class="header-search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
                <input
                  id="movie-search"
                  class="header-search__input"
                  type="search"
                  placeholder="제목, 사건, 시대로 검색"
                  value="${searchDraft}"
                  data-search-input
                />
              </div>
              <button class="header-search__button" type="submit">검색</button>
            </div>
            <p class="header-search__hint" data-search-hint>${defaultHintMarkup}</p>
          </form>
        </div>
      </header>

      <section class="timeline-full" data-timeline-section aria-label="한국 역사영화 타임라인">
        <p class="sr-only" data-live-region aria-live="polite" aria-atomic="true"></p>
        <div class="carousel-stage">
          <button
            type="button"
            class="carousel-arrow carousel-arrow--left"
            data-direction="prev"
            aria-label="이전 영화"
          >
            ${chevronIcon("left")}
          </button>

          <div class="carousel-window">
            ${createPosterMarkup()}
          </div>

          <div class="active-detail" data-active-detail aria-live="polite">
            <p class="active-detail__period" data-period></p>
            <h2 class="active-detail__title" data-title></h2>
            <p class="active-detail__focus" data-focus></p>
            <div class="active-detail__meta">
              <span class="active-detail__year" data-year></span>
              <span class="active-detail__release" data-release></span>
              <span class="active-detail__count" data-count></span>
            </div>
          </div>

          <button
            type="button"
            class="carousel-arrow carousel-arrow--right"
            data-direction="next"
            aria-label="다음 영화"
          >
            ${chevronIcon("right")}
          </button>
        </div>

        <span class="timeline-connector" data-connector aria-hidden="true"></span>

        <div class="timeline-rail">
          <div class="timeline-track" data-track style="width: ${trackWidth}px">
            <div class="timeline-line"></div>
            ${createCenturyMarkup()}
            ${createRangeMarkup()}
            ${createEventMarkup()}
          </div>
        </div>
      </section>
    </main>
  `;
};

const bindDom = () => {
  posterCards = Array.from(
    document.querySelectorAll<HTMLAnchorElement>("[data-card-index]"),
  );
  movieRanges = Array.from(
    document.querySelectorAll<HTMLElement>("[data-range-index]"),
  );
  carouselWindow = document.querySelector<HTMLElement>(".carousel-window");
  searchForm = document.querySelector<HTMLFormElement>("[data-search-form]");
  searchInput = document.querySelector<HTMLInputElement>("[data-search-input]");
  timelineTrack = document.querySelector<HTMLElement>("[data-track]");
  timelineSection = document.querySelector<HTMLElement>("[data-timeline-section]");
  activeDetail = document.querySelector<HTMLElement>("[data-active-detail]");
  activeTitleText = document.querySelector<HTMLElement>("[data-title]");
  activePeriodText = document.querySelector<HTMLElement>("[data-period]");
  activeYearText = document.querySelector<HTMLElement>("[data-year]");
  activeFocusText = document.querySelector<HTMLElement>("[data-focus]");
  activeReleaseText = document.querySelector<HTMLElement>("[data-release]");
  activeCountText = document.querySelector<HTMLElement>("[data-count]");
  searchHint = document.querySelector<HTMLElement>("[data-search-hint]");
  liveRegion = document.querySelector<HTMLElement>("[data-live-region]");
  connectorLine = document.querySelector<HTMLElement>("[data-connector]");

  if (
    !timelineTrack ||
    !timelineSection ||
    !carouselWindow ||
    !searchForm ||
    !searchInput ||
    !activeDetail ||
    !activeTitleText ||
    !activePeriodText ||
    !activeYearText ||
    !activeFocusText ||
    !activeReleaseText ||
    !activeCountText ||
    !searchHint ||
    !liveRegion ||
    !connectorLine
  ) {
    throw new Error("Timeline UI was not initialized.");
  }

  document.querySelectorAll<HTMLButtonElement>("[data-direction]").forEach((button) => {
    button.addEventListener("click", () => {
      moveSelection(button.dataset.direction === "next" ? 1 : -1);
    });
  });

  searchInput.addEventListener("input", (event) => {
    searchDraft = (event.target as HTMLInputElement).value;
    if (searchHint?.classList.contains("is-error")) {
      setSearchHint();
    }
  });

  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    applySearch();
  });

  carouselWindow.addEventListener(
    "touchstart",
    (event) => {
      const touch = event.changedTouches[0];
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      touchCurrentX = touch.clientX;
    },
    { passive: true },
  );

  carouselWindow.addEventListener(
    "touchmove",
    (event) => {
      touchCurrentX = event.changedTouches[0].clientX;
    },
    { passive: true },
  );

  carouselWindow.addEventListener(
    "touchend",
    (event) => {
      const touch = event.changedTouches[0];
      const deltaX = touchCurrentX - touchStartX || touch.clientX - touchStartX;
      const deltaY = touch.clientY - touchStartY;

      if (Math.abs(deltaX) < 42 || Math.abs(deltaY) > 52) {
        return;
      }

      moveSelection(deltaX < 0 ? 1 : -1);
      touchStartX = 0;
      touchStartY = 0;
      touchCurrentX = 0;
    },
    { passive: true },
  );
};

const drawConnector = () => {
  if (
    !timelineSection ||
    !activeDetail ||
    !connectorLine
  ) {
    return;
  }

  const activeRange = movieRanges[selectedIndex];
  const posterMetrics = getActivePosterMetrics();

  if (!activeRange || !posterMetrics) {
    return;
  }

  const sectionRect = timelineSection.getBoundingClientRect();
  const detailRect = activeDetail.getBoundingClientRect();
  const rangeRect = activeRange.getBoundingClientRect();
  const startY = detailRect.bottom - sectionRect.top + 14;
  const endX = posterMetrics.posterCenterX;
  const endY = rangeRect.top + rangeRect.height / 2 - sectionRect.top;

  connectorLine.style.left = `${endX}px`;
  connectorLine.style.top = `${startY}px`;
  connectorLine.style.height = `${Math.max(0, endY - startY)}px`;
  connectorLine.style.opacity = "1";
};

const updateScene = () => {
  if (
    !timelineTrack ||
    !activeTitleText ||
    !activePeriodText ||
    !activeYearText ||
    !activeFocusText ||
    !activeReleaseText
  ) {
    return;
  }

  const activeMovie = currentMovies[selectedIndex];
  const centerX = window.innerWidth / 2;
  const activeX = yearToTrackX(activeMovie.settingStart);
  const translateX = centerX - activeX;

  posterCards.forEach((card, index) => {
    const offset = index - selectedIndex;
    const clampedOffset = Math.max(-2, Math.min(2, offset));
    const hidden = Math.abs(offset) > 2;
    const translate = getOffsetX(clampedOffset);
    const translateY = Math.abs(clampedOffset) * 12;
    const scale = getOffsetScale(clampedOffset);
    const opacity = getOffsetOpacity(clampedOffset);
    const blur = getOffsetBlur(clampedOffset);

    card.classList.toggle("is-active", offset === 0);
    card.classList.toggle("is-hidden", hidden);
    card.setAttribute("aria-current", offset === 0 ? "true" : "false");
    card.style.transform = `translate3d(calc(-50% + ${translate}px), ${translateY}px, 0) scale(${scale})`;
    card.style.opacity = hidden ? "0" : `${opacity}`;
    card.style.filter = `blur(${blur}px) saturate(${offset === 0 ? 1 : 0.84})`;
    card.style.zIndex = `${20 - Math.abs(offset)}`;
    card.style.pointerEvents = hidden ? "none" : "auto";
    card.style.transitionDuration = prefersReducedMotion ? "0ms" : "";
  });

  movieRanges.forEach((range, index) => {
    range.classList.toggle("is-active", index === selectedIndex);
  });

  timelineTrack.style.transform = `translate3d(${translateX}px, 0, 0)`;
  activeTitleText.textContent = activeMovie.title;
  activePeriodText.textContent = activeMovie.period;
  activeYearText.textContent = formatYearRange(
    activeMovie.settingStart,
    activeMovie.settingEnd,
  );
  activeFocusText.textContent = activeMovie.historicalFocus;
  activeReleaseText.textContent = `개봉 ${activeMovie.releaseYear}`;
  if (activeCountText) {
    activeCountText.textContent = `${selectedIndex + 1} / ${currentMovies.length}`;
  }

  if (activeDetail && lastRenderedMovieId !== activeMovie.id) {
    if (lastRenderedMovieId !== null && !prefersReducedMotion) {
      activeDetail.classList.remove("is-swapping");
      void activeDetail.offsetWidth;
      activeDetail.classList.add("is-swapping");
    }
    lastRenderedMovieId = activeMovie.id;
  }

  const posterMetrics = getActivePosterMetrics();
  if (posterMetrics && activeDetail) {
    const detailTop = posterMetrics.posterBottom + 44;
    activeDetail.style.top = `${detailTop}px`;
  }

  drawConnector();
  preloadAdjacentPosters();
  updateAnnouncement();
};

const moveSelection = (direction: number) => {
  selectedIndex = clampIndex(selectedIndex + direction);
  updateScene();
};

const mount = () => {
  syncMotionPreference();
  render();
  bindDom();
  updateScene();
  hasMounted = true;
};

window.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveSelection(-1);
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    moveSelection(1);
  }

  if (event.key === "Home") {
    event.preventDefault();
    selectedIndex = 0;
    updateScene();
  }

  if (event.key === "End") {
    event.preventDefault();
    selectedIndex = currentMovies.length - 1;
    updateScene();
  }
});

window.addEventListener("resize", () => {
  mount();
});

window
  .matchMedia("(prefers-reduced-motion: reduce)")
  .addEventListener("change", () => {
    syncMotionPreference();
    updateScene();
  });

mount();
