/**
 * 레거시에서 받아 둔 공개 이미지의 단일 등록부.
 *
 * - 파일은 `public/images/` 아래에 커밋돼 있다. 외부 호스트를 직접 가리키지 않는다.
 * - `alt` 는 레거시 원문 그대로다. 근거: `docs/evidence/assets/legacy-image-map.md` (EV-0012)
 * - 권리: 학원 귀속으로 확정(D6). `photo-*` 형식과 홈 배경 3장은 Unsplash 추정이며
 *   `docs/legacy/legacy-assets.json` 에 그렇게 기록돼 있다.
 */

export type ImageAsset = {
  src: string;
  /** 레거시 원문 alt. 장식용이면 빈 문자열이다. */
  alt: string;
};

/** 공통 헤더 로고. 레거시 `seo/logo_munsau.png`. */
export const LOGO_IMAGE = {
  src: "/images/brand/logo-munsayu.png",
  alt: "문사유 아카데미 로고",
  width: 800,
  height: 172,
} as const;

/**
 * `/sub/*` 공통 상단 배경. 레거시도 CSS background 였다.
 * (`img/photo-1541339907198-e08756dedf3f.avif`)
 */
export const SUB_HERO_BACKGROUND = "/images/hero/sub-hero.avif";

/** 홈 상단 배경 3장. 레거시는 CSS background 로 돌아가는 슬라이드였다. */
export const HOME_HERO_BACKGROUNDS = [
  "/images/hero/home-slide-1.jpeg",
  "/images/hero/home-slide-2.avif",
  "/images/hero/home-slide-3.jpeg",
] as const;

/**
 * 캐러셀 슬라이드 한 장의 사진+문구. 레거시 Bootstrap 캐러셀(`#facilityCarouselDeachi1`
 * `#facilityCarouselBundang1`, `data-bs-interval="4000"`)을 2026-12-04 운영 사이트에서
 * 다음 버튼을 4번씩 눌러 관찰했다(OBSERVED, 읽기 전용). 슬라이드마다 제목·설명이 서로
 * 달라 `alt` 하나로는 담을 수 없었다.
 */
export type FacilitySlidePhoto = ImageAsset & {
  heading: string;
  body: string;
};

/**
 * `/sub/Facility` 학원 사진 8장. 레거시는 지점 탭마다 4장씩 슬라이드로 돌렸다.
 * `alt` 는 레거시처럼 빈 문자열이다(장식용). (EV-0012)
 */
export const FACILITY_SLIDE_PHOTOS: Record<string, readonly FacilitySlidePhoto[]> = {
  daechi: [
    {
      src: "/images/facility/facility-01.jpg",
      alt: "",
      heading: "공간은 간결하게, 생각은 깊이 있게.",
      body: "문해와 사유 대치는 밝은 색조와 투명한 시야, 절제된 목재의 온기를 담았습니다",
    },
    {
      src: "/images/facility/facility-02.jpg",
      alt: "",
      heading: "열린 시야, 정돈된 동선",
      body: "유리 파티션을 따라 교실로 이어지는 길. 공간의 흐름이 한눈에 들어오고, 이동하는 자리와 공부하는 자리는 구분됩니다. 밝고 단정한 분위기 속에서 교실을 찾고 오가는 시간이 자연스럽게 이어집니다.",
    },
    {
      src: "/images/facility/facility-03.jpg",
      alt: "",
      heading: "자신의 책과 글에 집중하는 자리",
      body: "개별 책상과 간결한 교실 구성은 아이가 자신의 책을 펼치고 글을 쓰는 데 시선을 두게 합니다. 과한 장식보다 차분한 배경을, 복잡한 배치보다 자리 사이의 여유를 소중히 여겼습니다.",
    },
    {
      src: "/images/facility/facility-04.jpg",
      alt: "",
      heading: "배움의 자리와 운영의 자리를 구분합니다",
      body: "교실과 구분된 교무 공간, 입구에서 이어지는 안내 데스크. 아이들이 배우는 자리와 학부모가 문의하는 흐름을 나누었습니다. 방문 안내부터 수업을 준비하는 일까지 각 공간의 역할을 분명하게 담았습니다.",
    },
  ],
  bundang: [
    {
      src: "/images/facility/facility-05.jpg",
      alt: "",
      heading: "분책을 가까이, 배움을 편안하게.",
      body: "문해와 사유 분당은 북카페와 독서 자리를 중심으로 책이 가까운 일상을 만듭니다.",
    },
    {
      src: "/images/facility/facility-06.jpg",
      alt: "",
      heading: "책을 고르는 순간부터 시작되는 독서",
      body: "손이 닿는 곳에 책이 있고, 펼쳐 읽을 자리가 있습니다. 문해와 사유 분당의 북카페는 아이가 관심 가는 책을 직접 고르고 잠시 머물러 읽을 수 있는 공간입니다. 책을 만나는 일이 특별한 과제가 아닌 익숙한 일상이 되도록 했습니다.",
    },
    {
      src: "/images/facility/facility-07.jpg",
      alt: "",
      heading: "아이마다 편안한 읽기 자리",
      body: "테이블에 책을 펼쳐 읽는 자리부터 서가 곁에 앉아 책장을 넘기는 자리까지. 다양한 독서 자리가 아이를 기다립니다. 밝은 색조와 목재의 온기 속에서, 책을 고른 뒤 편안히 앉아 읽는 시간이 이어집니다.",
    },
    {
      src: "/images/facility/facility-08.jpg",
      alt: "",
      heading: "배움에 집중하고, 이동은 편안하게",
      body: "교실을 오가는 길과 책을 읽고 글을 쓰는 자리를 구분했습니다. 아이들이 이동하는 흐름과 교사가 곁으로 다가가는 여유를 함께 살펴, 배움에 집중하면서도 편안하게 오갈 수 있도록 했습니다.",
    },
  ],
};

/**
 * `/sub/Facility` 공간 카드 사진. 레거시가 `images.unsplash.com` 을 핫링크하던 자리이고
 * 지금은 같은 사진을 내려받아 `public/images/facility/stock-*.jpg` 로 커밋해 두었다.
 * 레거시가 두 자리에서 같은 파일을 재사용한 것도 그대로 따른다. (EV-0012)
 *
 * `책과 글을 위한 교실` 칸은 원본이 Unsplash 에서 404 라 받지 못했다. 레거시 운영
 * 사이트에서도 이 칸이 깨져 있다. 사진 대신 CSS 처리로 둔다(`null`). // ASM-079
 */
export const FACILITY_FEATURE_PHOTOS: Record<string, ImageAsset | null> = {
  "절제된 색감과 따뜻한 소재": {
    src: "/images/facility/stock-01.jpg",
    alt: "절제된 색감과 따뜻한 소재",
  },
  "시야가 이어지는 공간": {
    src: "/images/facility/stock-02.jpg",
    alt: "시야가 이어지는 공간",
  },
  "책과 글을 위한 교실": null,
  "역할이 분명한 동선": {
    src: "/images/facility/stock-03.jpg",
    alt: "역할이 분명한 동선",
  },
  "책과 가까워지는 북카페": {
    src: "/images/facility/stock-04.jpg",
    alt: "책과 가까워지는 북카페",
  },
  "편안하게 머무는 독서 자리": {
    src: "/images/facility/stock-02.jpg",
    alt: "편안하게 머무는 독서 자리",
  },
  "아이의 움직임까지 세심하게": {
    src: "/images/facility/stock-05.jpg",
    alt: "아이의 움직임까지 세심하게",
  },
  "머무는 시간 내내 쾌적하게": {
    src: "/images/facility/stock-03.jpg",
    alt: "머무는 시간 내내 쾌적하게",
  },
};

/** `/sub/about` 1번 탭의 사진. 레거시 Unsplash 사진을 내려받아 커밋해 두었다. (EV-0012) */
export const ABOUT_INTRO_PHOTO: ImageAsset = {
  src: "/images/about/class-scene.jpg",
  alt: "문사유 수업현장",
};

/**
 * 강사 사진 등록부.
 *
 * 키는 레거시 강사 식별용 이름이고, 값은 커밋된 파일 경로다. 관리자가 보관함에서
 * 사진을 지정하기 전까지 이 등록부가 기본 사진을 대신한다. (AD-015)
 * 레거시는 같은 사진을 `/sub/abouttch1`·`/sub/abouttch2` 에 다른 이름으로 중복
 * 업로드해 두었는데, 신규에서는 **한 파일을 두 화면이 함께 쓴다**.
 */
export const INSTRUCTOR_PHOTOS: Record<string, string> = {
  "kim-yoonhwan": "/images/instructors/kim-yoonhwan.jpg",
  "kim-minju": "/images/instructors/kim-minju.jpg",
  "kim-bomin": "/images/instructors/kim-bomin.jpg",
  "kim-sehyun": "/images/instructors/kim-sehyun.jpg",
  "kim-jimin": "/images/instructors/kim-jimin.jpg",
  "park-sunmi": "/images/instructors/park-sunmi.jpg",
  "shin-seojin": "/images/instructors/shin-seojin.jpg",
  "yoo-hyun": "/images/instructors/yoo-hyun.jpg",
  "won-dahyun": "/images/instructors/won-dahyun.jpg",
  "jung-geonwoo": "/images/instructors/jung-geonwoo.jpg",
  "choi-eunji": "/images/instructors/choi-eunji.jpg",
  "choi-jina": "/images/instructors/choi-jina.jpg",
  "seok-hyeseon": "/images/instructors/seok-hyeseon.jpg",
  "munsayu-class": "/images/instructors/munsayu-class.jpg",
};

/**
 * 레거시 강사 이름 → 사진 키.
 * DB 의 `photoMediaId` 가 비어 있어도 레거시 명단과 이름이 같으면 사진이 붙는다.
 */
export const INSTRUCTOR_PHOTO_KEY_BY_NAME: Record<string, string> = {
  "김윤환 원장": "kim-yoonhwan",
  "김민주 선생님": "kim-minju",
  "김보민 선생님": "kim-bomin",
  "김세현 선생님": "kim-sehyun",
  "김지민 선생님": "kim-jimin",
  "박선미 선생님": "park-sunmi",
  "신서진 선생님": "shin-seojin",
  "유 현 선생님": "yoo-hyun",
  "원다현 선생님": "won-dahyun",
  "정건우 선생님": "jung-geonwoo",
  "최은지 선생님": "choi-eunji",
  "최지나 선생님": "choi-jina",
  "석혜선 선생님": "seok-hyeseon",
  "문해와 사유": "munsayu-class",
};

/**
 * 사진이 지정되지 않은 강사의 자리표시.
 * 레거시도 사진이 없는 강사 자리에 이 로고 이미지를 넣어 두었다
 * (`석혜선 선생님 사진` 과 `문해와 사유 사진` 이 바이트 단위로 같은 파일이다). // ASM-080
 */
export const INSTRUCTOR_PHOTO_FALLBACK = "/images/instructors/munsayu-class.jpg";

/**
 * 강사 1명의 사진을 고른다.
 *
 * 순서: 관리자가 보관함에서 지정한 사진 → 레거시 이름 매핑 → 자리표시 로고.
 * 보관함이 비어 있어도(DB 를 막 만든 상태) 레거시 매핑으로 사진이 붙는다. (AD-015 복원력)
 */
export function resolveInstructorPhoto(instructor: {
  name: string;
  /** AD-015 보관함에서 지정한 사진. 지정하지 않았으면 `null`. */
  photo: { url: string; alt: string } | null;
}): ImageAsset {
  if (instructor.photo) {
    return { src: instructor.photo.url, alt: instructor.photo.alt };
  }

  const legacyKey = INSTRUCTOR_PHOTO_KEY_BY_NAME[instructor.name];
  return {
    src: legacyKey ? INSTRUCTOR_PHOTOS[legacyKey] : INSTRUCTOR_PHOTO_FALLBACK,
    alt: `${instructor.name} 사진`,
  };
}

/* ------------------------------------------------------------------ *
 * AD-015 기본값 — DB 를 읽지 못하거나 아직 비어 있을 때 쓰는 화면 기본 내용.
 * 관리자가 저장한 값이 있으면 그 값이 이깁니다.
 * ------------------------------------------------------------------ */

/** 메인 배너 슬라이드 1장의 화면용 모양. DB 행과 코드 기본값이 같은 모양을 쓴다. */
export type HomeBannerView = {
  id: string;
  /** 배경 사진 주소. 없으면 화면이 단색 배경으로 그린다. */
  backgroundUrl: string | null;
  eyebrow: string;
  headline: string;
  body: string;
  primaryLabel: string;
  primaryHref: string;
  secondaryLabel: string;
  secondaryHref: string;
};

/**
 * 관리자가 배너를 하나도 만들지 않았을 때 쓰는 기본 3장.
 *
 * 레거시 홈 배너는 **슬라이드마다 문구·버튼이 다르다.** Phase 3 에서는 1번 슬라이드
 * 문구를 3장에 그대로 복사해 2·3번 문구가 사라져 있었다. Phase 5 동등성 검증에서
 * 레거시 HTML 을 다시 읽어 세 장을 각각 복원했다. (EV-0015)
 *
 * 2·3번 슬라이드에는 레거시에도 버튼이 하나뿐이라 보조 버튼을 비워 둔다.
 */
export const DEFAULT_HOME_BANNERS: readonly HomeBannerView[] = [
  {
    id: "default-1",
    backgroundUrl: HOME_HERO_BACKGROUNDS[0],
    eyebrow: "ELEMENTARY LITERACY PROGRAM",
    headline: "읽은 것을 이해하고,\n자기 생각으로 표현하는 힘",
    body: "어휘·독해·사고 토론·글쓰기를 하나의 흐름으로 연결합니다.\n읽은 내용을 바탕으로 생각을 나누고, 근거를 갖춘 글로 정리합니다.",
    primaryLabel: "문해력 진단 신청",
    // 레거시는 구글 폼으로 바로 나갔다. 신규는 진단 안내 화면을 거쳐 관리자가 설정한
    // 폼으로 보낸다(ASM-082). 레거시 홈 버튼의 폼 주소가 `/sub/abouttch3` 의 주소와
    // 달라 원장님 확인이 필요하다. (open-questions Q-ADM-15)
    primaryHref: "/sub/abouttch3",
    secondaryLabel: "교육과정 알아보기",
    secondaryHref: "/sub/schedule.n",
  },
  {
    id: "default-2",
    backgroundUrl: HOME_HERO_BACKGROUNDS[1],
    eyebrow: "EXPERT TEACHERS & CURRICULUM",
    headline: "아이의 생각을 듣고,\n다음 질문을 이끄는 강사진",
    body: "어디까지 이해했는지, 어떤 근거로 판단했는지 함께 살핍니다.\n질문과 피드백으로 아이가 스스로 설명하고 고쳐 쓰도록 돕습니다.",
    primaryLabel: "강사진·교육 철학 보기",
    primaryHref: "/sub/abouttch1",
    secondaryLabel: "",
    secondaryHref: "",
  },
  {
    id: "default-3",
    backgroundUrl: HOME_HERO_BACKGROUNDS[2],
    eyebrow: "THINKING & WRITING CLINIC",
    headline: "질문으로 생각을 넓히고,\n토론과 글쓰기로 다듬습니다",
    body: "같은 글을 읽고 서로 다른 생각을 나눕니다. 근거를 들어 설명하고, 토론에서 다듬은 생각을 글로 정리합니다.\n작성한 글은 강사와 함께 읽으며 보완합니다.",
    primaryLabel: "토론·글쓰기 과정 보기",
    primaryHref: "/sub/about",
    secondaryLabel: "",
    secondaryHref: "",
  },
];

/** 시설안내 사진 1장의 화면용 모양. */
export type FacilityPhotoView = {
  id: string;
  url: string;
  /** 설명. 비어 있으면 장식용 사진으로 보고 빈 `alt` 로 그린다(레거시와 같다). */
  caption: string;
};

/**
 * 관리자가 시설 사진을 하나도 등록하지 않았을 때 쓰는 기본값.
 * 지금 커밋돼 있는 지점별 4장 그대로다. (EV-0012)
 *
 * `caption` 에는 레거시 슬라이드 설명을 넣는다 — `prisma/seed.ts` 가 이 값을 그대로
 * `FacilityPhoto.caption` 에 복사하므로, 관리자가 사진을 바꾸지 않는 한 운영 DB 에도
 * 같은 문구가 남는다. 슬라이드 **제목**은 DB 에 저장하는 칸이 없어(AD-015 사진은
 * 설명 한 줄만 받는다) `FACILITY_SLIDE_CAPTIONS` 에 따로 두고 사진 주소로 찾는다.
 */
export const DEFAULT_FACILITY_PHOTOS: Record<string, readonly FacilityPhotoView[]> =
  Object.fromEntries(
    Object.entries(FACILITY_SLIDE_PHOTOS).map(([campusKey, photos]) => [
      campusKey,
      photos.map((photo, index) => ({
        id: `default-${campusKey}-${index + 1}`,
        url: photo.src,
        caption: photo.body,
      })),
    ]),
  );

/**
 * 레거시 캐러셀 슬라이드 제목. 사진 주소(`/images/facility/facility-0N.jpg`)로 찾는다.
 * 관리자가 기본 4장을 다른 사진으로 바꾸면 그 사진은 제목 없이 설명만 보여 준다.
 */
export const FACILITY_SLIDE_CAPTIONS: Record<string, { heading: string; body: string }> =
  Object.fromEntries(
    Object.values(FACILITY_SLIDE_PHOTOS)
      .flat()
      .map((photo) => [photo.src, { heading: photo.heading, body: photo.body }]),
  );
