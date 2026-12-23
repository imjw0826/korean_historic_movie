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

2026-12-23

- 고구려 배경 〈살수〉가 '조선' 구간에 들어가 있던 분류를 바로잡고, 같은 실수가 다시 생기지 않도록 목록 생성 스크립트에 확인을 넣었습니다.
- 포스터를 저장소에 받아 두는 `scripts/cache-posters.mjs`와 GitHub Actions의 **Cache Watcha posters** 작업을 추가했습니다. 왓챠 포스터 주소는 서명값이 붙어 있어 만료될 수 있습니다. Actions 탭에서 이 작업을 실행하면 포스터가 `public/posters/`에 저장되고 목록이 그 파일을 가리킵니다.
- 포스터를 불러오지 못하면 영화 제목이 적힌 회색 대체 이미지를 보여 줍니다. 대체 이미지 경로가 배포 주소(`/korean_historic_movie/`)를 따르지 않던 문제도 고쳤습니다.

2026-10-31
