# 시설안내(PG-004) 동등성 검증 — facility-kakao-interactions

> 대상: `https://munsayu.com/sub/Facility`(레거시) ↔ `http://localhost:3000/sub/Facility`(신규)
> 날짜: 2026-12-04 · 작업: `feat/facility-kakao-interactions`
> 레거시에는 **GET·화면 관찰만** 했다(Playwright, 읽기 전용). 관리자 경로 접근·폼 제출 없음.
> 증거 스크린샷: `docs/evidence/facility/*.png` · 레거시 DOM 스냅샷: `docs/evidence/dom/phase1-facility.yml`(Phase 1)

---

## 1. 비교 방법

- 1440·390 두 폭에서 전체 화면 스크린샷(레거시·V2, 대치/분당 각각).
- 레거시 캐러셀은 다음 버튼을 4번씩 눌러 슬라이드 4장의 제목·사진·설명을 받았다(OBSERVED).
- 레거시 주요 요소는 `getComputedStyle` 스크립트로 색·폰트·여백·radius·shadow·배경을 뽑았다(눈대중 금지).
- 레거시가 `data-bs-ride="carousel" data-bs-interval="4000"` 을 쓰는 것을 확인해 자동 넘김 간격을 그대로 썼다.

---

## 2. 차이 목록과 처리

| # | 차이 | 근거 | 처리 |
|---|---|---|---|
| 1 | V2 는 사진 4장을 2×2 정적 그리드로 보여 줬다. 레거시는 Bootstrap 캐러셀(다음/이전 버튼, 점 표시기, 4000ms 자동 넘김, 슬라이드마다 다른 제목+설명)이었다. | OBSERVED — `#facilityCarouselDeachi1`/`#facilityCarouselBundang1`, 다음 버튼 4회 클릭 | **고침.** `FacilityCarousel`(`src/components/public/facility-carousel.tsx`) 신설. 크로스페이드, 점 클릭, 다음/이전, 스와이프, 방향키, `aria-label`, `prefers-reduced-motion` 에서 자동 넘김 끔. 슬라이드 문구는 `FACILITY_SLIDE_PHOTOS`(src/lib/images.ts)에 4장씩 추가 |
| 2 | 캐러셀 카드 안에 "서울시 강남구 대치동 987-14(도곡로515) 2층 · 방문 상담 02-563-5972" 줄이 V2 에만 있었다. 레거시 해당 위치에는 이 문구가 없다(주소는 푸터에만 있다). | OBSERVED — `phase1-facility.yml` 159~163행에 주소가 footer 안에만 있음 | **고침.** 캐러셀 카드에서 제거(중복). 푸터는 그대로 유지(공통 컴포넌트, 변경 범위 아님) |
| 3 | 공간 카드(ATMOSPHERE 등) 사진: 레거시 운영 사이트에서는 **8장 전부** Bootstrap `ratio` 유틸리티 버그로 높이가 0px 이 되어 화면에 보이지 않는다(책과 글을 위한 교실 칸은 그와 별개로 Unsplash 404 이기도 하다). V2 는 3/4 칸에 실제 사진을 보여 준다. | OBSERVED — `getBoundingClientRect().height === 0`, `getComputedStyle().height === '0px'`, 부모 `.ratio.ratio-16x10` 도 height 0 | **ASM.** 버그를 그대로 재현하면 화면이 더 나빠지므로 V2 의 현재 동작(사진 표시)을 유지한다. 깨진 404 칸만 ASM-079 그대로 CSS placeholder 유지 |
| 4 | 카톡상담 카드: 레거시는 남색 그라데이션(`#0f2d52→#1e3a8a`) 배경 + 호박색(`#ffc107`) 제목 + 호박색 pill 버튼(말풍선 아이콘, `padding:16px 24px`, `border-radius:8px`, `font-size:20px/700`). V2 는 흰 바탕 테두리 카드 + 작은 주황 버튼이었다. | OBSERVED — `getComputedStyle` on `a[href*="pf.kakao.com"]`·부모 div | **고침(카톡상담 디자인 이식).** `.facility-contact-card` 페이지 전용 CSS 변수로 그라데이션·호박색을 재현(`app/globals.css`). 사이트 공통 `--color-accent`(주황)와 다른 값이라 전역 토큰에는 넣지 않았다 |
| 5 | 레거시 모바일(390px)에서는 GNB 드롭다운이 접히지 않고 오른쪽에 그대로 펼쳐져 390+390=780px 가로 스크롤이 생긴다(OBSERVED, 새로 연 탭에서도 재현됨). | OBSERVED — `document.documentElement.scrollWidth===780`, `clientWidth===390` | **범위 밖.** 공통 헤더 구조 변경은 금지 범위라 손대지 않았다. V2 헤더는 이 버그가 없다(스크린샷으로 확인) |
| 6 | 레거시 모바일에서 캐러셀·카드·카톡 카드는 스크롤로 진입하기 전까지 보이지 않는다(스크롤 반응형 reveal). 스크롤을 흉내 내지 않고 찍은 첫 캡처에서는 빈칸으로 보였다. | OBSERVED — 스크롤 루프 전/후 비교 캡처(`legacy-390-daechi-fresh.png` vs `legacy-390-daechi-scrolled.png`) | 비교에만 참고. V2 는 이런 reveal 애니메이션이 없어 즉시 보인다(개선, 범위 밖 변경 아님) |
| 7 | 캐러셀 슬라이드 제목·설명 8쌍(대치 4 + 분당 4) 문구 | OBSERVED | **고침.** `FACILITY_SLIDE_PHOTOS` 의 `heading`/`body` 로 추가, 공백 정규화 후 레거시 원문과 1:1 |
| 8 | 캐러셀 이전/다음 버튼(화살표 아이콘), 점 표시기 | OBSERVED — `fa-solid fa-chevron-left/right`, `.carousel-control-icon-box` | **고침.** 새 아이콘 라이브러리 없이 인라인 SVG 쉐브론으로 재현, 점은 `--color-accent` 토큰 사용 |

해결 0건 남음. 전부 고치거나 ASM/범위 밖으로 분류했다.

---

## 3. 가져온 사진

- `/images/facility/facility-01.jpg` ~ `facility-08.jpg` 8장은 이미 Phase 3 에서 레거시 `KakaoTalk_*.jpg` 원본을 내려받아 커밋해 둔 상태였다(학원 귀속, 재확인만 함).
- 공간 카드용 `stock-0N.jpg` 5장(Unsplash 대체)도 기존 그대로, 추가로 받은 사진 없음.

## 4. 서체

- 레거시는 `"Noto Sans KR", sans-serif` 웹폰트. V2 는 ASM-041(시스템 글꼴 묶음만 사용, 기존 결정)을 그대로 따른다 — 이번 작업에서 바꾸지 않았다.

## 5. 지점 탭

- 대치본원·분당점 각각 재확인. 두 탭 모두 캐러셀 4슬라이드 + 공간 카드 4칸 + 카톡 카드 구조가 동일하고 문구만 다르다. 본문은 Phase 5(ASM-081 해소, EV-0015)에서 이미 확보한 값과 일치했다.
