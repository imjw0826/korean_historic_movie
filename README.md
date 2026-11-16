# korean_historic_movie (사극영화 시대별 정리)

## 1. 프로젝트 소개

한국 사극·역사영화를 영화 속 시대 배경 순서로 보여 주는 타임라인 웹사이트입니다. 개봉 연도가 아니라 영화가 다루는 역사적 사건의 시점을 기준으로 140여 편을 정리해, 어떤 시대를 다룬 영화가 있는지 한눈에 찾는 것이 목적입니다.

## 2. 기술 스택

- **웹사이트:** TypeScript, Vite, CSS
- **데이터:** 직접 조사한 영화 목록(`src/catalog.json`), 왓챠피디아 메타데이터·포스터
- **데이터 스크립트:** Node.js (`scripts/`)
- **배포:** GitHub Pages (GitHub Actions)

## 3. 이용 방법

**웹사이트:** https://imjw0826.github.io/korean_historic_movie/

- 가로 타임라인에서 시대별 주요 사건과 그 시기를 다룬 영화 포스터를 봅니다.
- 좌우 화살표로 바로 앞·뒤 시대의 영화로 이동합니다.
- 포스터를 누르면 해당 영화의 왓챠피디아 페이지가 새 창으로 열립니다.

로컬에서 실행하려면 Node.js가 필요합니다.

```bash
git clone https://github.com/imjw0826/korean_historic_movie.git
cd korean_historic_movie
npm install
npm run dev
```

영화 목록의 원본은 `yearly-movie-list.md`, 검증 기록은 `watcha-verification.md`에 있습니다.

## 4. 최근 업데이트

2026-10-31
