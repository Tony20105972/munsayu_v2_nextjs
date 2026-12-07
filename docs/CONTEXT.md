# MUNSAYU V2 — 작업 컨텍스트 (세션 시작 시 이 파일만 읽는다)

> 갱신 규칙: 작업이 끝날 때마다 **이 파일만** 갱신한다. 상세는 각 보고서·ADR에 남긴다.
> 마지막 갱신 2026-12-07 (카이로스 관리자 개편 이식 2/3: 신청 확인과 연락 처리) · 규약은 `CLAUDE.md`, 설계는 `docs/BLUEPRINT.md`, 계획·Gate는 `docs/MIGRATION_PLAN.md`.

## 1. 프로젝트와 현재 상태

- 2026-12-07 P8 동일화 PR-A: `/sub/abouttch1`은 대치팀 저장 순서, 임시저장 강좌·설명회는 공개·신청/예약에서 숨김.
- 관리자 저장 버튼은 누른 제출값을 보존하며, 임시저장 뒤 공개 저장은 `PUBLISHED`로 전환한다.
- `VERCEL_ENV=production|preview`에서는 가짜 시드를 차단한다. `verify:all`의 기존 AD-013 CSV 기대 2건은 현재 XLSX 구현과 불일치한다.

- 원본 `https://munsayu.com` (PHP) → 목표 Next.js 16 App Router + TS strict + Prisma/PostgreSQL. PHP 소스·DB 접근 불가, **블랙박스 마이그레이션**(관찰된 HTML·JS·HTTP·흐름 근거로 재구현).
- 현재 Phase **7 — Cutover 준비 / `GATE_CHECK`**(Gate **5/5 통과**, 방법 대체 2건은 사용자 인정 — ADR-009). 보고서 `docs/reports/phase-7-report.md`. **실제 전환은 하지 않았다.** 남은 것은 사람이 눌러 보는 점검과 결정 D7·D8·D4.
- **Phase 7 은 사용자 지시로 `main` 에 병합했다** (2026-11-15, PR #8 squash → `d64b931`). CI `verify`·GitGuardian 통과 상태였다. 병합 뒤 `main` 자동 배포도 Ready 이고 스테이징 점검 32건을 다시 통과했다. **다만 `docs/PHASE.md` 의 Phase 7 사람 승인 칸은 아직 ☐ 다** — 승인 기록은 사람만 채운다. 그래서 상태는 `APPROVED` 가 아니라 `GATE_CHECK` 로 둔다.
- Phase 0~6 **전부 승인·병합 완료**. Phase 6 은 PR #7(2026-11-15), 보고서 `docs/reports/phase-6-report.md`.
- 작업 브랜치는 `main` 에서 새로 딴다. `release/phase-7` 은 병합됐고 지우지 않았다. Phase 6 결과(모바일 LCP 604~636ms, 보안 헤더·CSV 상한)는 `phase-6-report.md`.
- **스테이징 구축·검증 완료 (2026-11-16)** — Vercel **production 환경**이 스테이징이다(`https://munsayu-v2-nextjs.vercel.app`, 커스텀 도메인 없음, 로그인 보호 `all`). 마이그레이션 4건 적용 → 시드 → 관리자 `stagingadmin` → 레거시 공지 2건. **점검 32건 통과 · 사진 올리기 통과 · 되돌리기 8초/14초**. 전문은 증거 `EV-0019`.
- **스테이징에서 처음 드러난 결함 7건 전부 수정** — `CRON_SECRET` 공백으로 배포 거부 · 보호 우회 쿠키 헤더 때문에 점검 11건 거짓 실패 · `bootstrap:admin` 이 **로그인할 수 없는 아이디**를 만들던 것 · **CSP `connect-src` 가 업로드를 막던 것** · 보호 우회 헤더의 CORS 충돌 · **Blob 저장소 하나로는 공개·비공개를 함께 담을 수 없던 것(ADR-008 가정 오류)** · 운영 오류 기록에 이름만 남던 것. 자세한 것은 보고서 8장.
- **Blob 저장소는 두 개다** (ADR-009 결정 3) — 공개 사진 `BLOB_PUBLIC_READ_WRITE_TOKEN`·`BLOB_PUBLIC_STORE_ID`(저장소 `munsayu-v2-public`), 이력서·검사 전 원본 `BLOB_*`(또는 `BLOB_PRIVATE_*`). **이름을 섞으면 이력서가 공개 주소로 열린다.** `tests/unit/storage-blob-store-split.test.ts` 8건이 고정.
- 독립 리뷰 차단 3건 수정: **예약 파기가 「자동 파기 사용」 스위치를 무시**(꺼져 있어도 지웠다) · **모든 브랜치 배포가 같은 DB 를 마이그레이션**(`VERCEL_ENV=production` 가드 추가) · 계약 문서 누락(openapi·migration-matrix). 운영 빌드에서 예약 경로가 정적 생성되던 결함도 수정(`connection()`).
- Phase 7 코드 변경 3건: **Vercel Blob 저장 어댑터 신설**(`STORAGE_ADAPTER=vercel-blob`, 공개는 public·이력서/임시는 private, 서명된 PUT 티켓으로 바이트가 함수를 지나가지 않음) · **배포 시 마이그레이션 자동 실행**(`vercel.json` `buildCommand` + `scripts/migrate-deploy.mjs`, 직접 접속 주소 사용) · **자동 파기 예약 경로**(`GET /api/cron/privacy-purge`, `CRON_SECRET` Bearer, 하루 1회 03:00 KST).
- **스테이징 점검 묶음 준비** — `tests/staging/smoke.spec.ts` 32건(공개 16개 200·운영 보안 헤더·robots/sitemap·308 5건·410 4건·관리자 401·파기 예약 404). `playwright.config.ts` 를 `STAGING_BASE_URL` 유무로 갈라, 스테이징 모드에서는 로컬 서버와 **행을 지우는 `globalSetup` 을 돌리지 않는다.** 로컬 운영 빌드로 먼저 32건 통과(`EV-0016`), 이어서 **스테이징 호스트에서 32건 통과**(`EV-0019`). Preview 마이그레이션 가드는 `EV-0017`, Production 적용 경로는 `EV-0019`.
- 그 밖에 `scripts/bootstrap-admin.ts`(첫 관리자 1명, 임시 비밀번호는 터미널에 한 번만) 신설, Preview 배포 재활성(`vercel.json`), `.env.example` 에 `BLOB_*`·`CRON_SECRET`·`BOOTSTRAP_ADMIN_*`·`DATABASE_URL_UNPOOLED` 추가.
- Phase 7 신규 문서 5종: `docs/migration-checklist.md`(사전 준비·전환 순서·직후 확인) · `docs/rollback-plan.md`(조건·절차·소요 시간·전환 중 유입 신청) · `docs/legacy-records-handling.md`(이관 불가 기록 처리) · `docs/monitoring-plan.md`(선택지·비용만, 연결은 사람 승인 후) · `docs/reports/final-status.md`. `docs/ADMIN_GUIDE.md` 는 사진 외 전 메뉴(10~21장)까지 완성.
- 신규 ASM-098~102. 신규 질문 `Q-ADM-21`(보관 CSV 파기 기한). **전환을 막는 결정은 D7(DNS 권한)·D8(일정)·D4(메일 업체)** — 중요도 순 질문은 `final-status.md` 5장.
- 사람 승인 없이 다음 Phase로 넘어가지 않는다. `docs/PHASE.md`의 승인 칸·결정 내용은 사람만 채운다.

## 2. 확정 결정 (D = `docs/PHASE.md` 결정표, ADR = `docs/decisions/`)

| #       | 결정                                                                                        |
| ------- | ------------------------------------------------------------------------------------------- |
| D1      | 원본 사진·서버 백업 확보 불가 → 레거시 데이터 이관 없음 (ADR-003)                           |
| D2      | PostgreSQL + Prisma 신규 구축 (ADR-003)                                                     |
| D3      | 배포는 Vercel 전제, DB·이미지 저장소는 어댑터 분리 — 기본안 ASM-008 (ADR-003)               |
| D4      | 문자 발송 없음. 계정 기능용 메일만 (MailAdapter + console/Resend) (ADR-004)                 |
| D5      | 단일 관리자 역할, 관리자가 계정 추가·삭제 (ADR-003)                                         |
| D6      | 레거시 이미지는 학원 귀속, 폰트는 라이선스 확인 전 대체 (ADR-004)                           |
| D7·D8   | 도메인·DNS 권한, 전환 일정 — **미정** (Phase 7 전)                                          |
| D9      | 설명회: 수동 상태 전환, 정원 미강제, 1건 최대 2명, 의도적 재신청 허용 (ADR-004)             |
| D10     | 운영 DB 를 스테이징과 **따로** 둔다 — 전환 때 운영용 Neon 프로젝트 신설 (ADR-009)           |
| ADR-002 | Phase 1 Gate의 관찰 가능 범위                                                               |
| ADR-005 | 인증 설계와 비밀번호 해시(argon2id)                                                         |
| ADR-006 | 공지 본문 편집기와 HTML 정리기(sanitize-html)                                               |
| ADR-007 | Phase 5 관리자 범위 변경 — AD-009·AD-011·AD-014 포함                                        |
| ADR-008 | 관리자 이미지 업로드·보관함, 삭제와 「숨기기」 (AD-015)                                     |
| ADR-009 | 운영 DB 분리(D10)와 Phase 7 Gate 2·5 **대체 인정** (서명된 PUT 주소 · 모니터링은 계획 수립) |
| ADR-010 | 관리자 비밀번호 바꾸기·초기화 (AD-016) — 세션 전부 끊기, 임시 비밀번호 1회 표시, 변경 강제  |

## 3. 유효한 ASM (전문·근거는 `docs/reports/open-questions.md`)

- ASM-001 설명회 상태 3종을 관리자가 수동 전환, 정원 미강제, 1건 최대 2명
- ASM-002 회원은 가입·로그인·찾기·수정·탈퇴, 신청은 비회원도 가능
- ASM-003 강사는 여러 팀 소속 가능, 팀별 노출 순서를 둔다
- ASM-004 자체 접속자 집계 없음, 분석 ID 환경 변수만
- ASM-005 설명회 관리 코드는 자동 생성 + 관리자 수정 가능
- ASM-006 CSV는 현재 필터 결과 전체를 내보내고 다운로드를 기록
- ASM-008 Vercel 전제, DB·이미지 저장소는 어댑터로 분리
- ASM-009 설명회 개인정보 보존 기준은 강좌와 동일, 파기 시각은 관리자 설정
- ASM-010 메일은 기본 console 어댑터, Resend는 환경 변수로 선택
- ASM-011 레거시 폰트 대신 오픈 라이선스 대체 폰트
- ASM-012 로컬·테스트 DB는 `.tmp/pgdata` PostgreSQL 16 (포트 55433), CI는 `postgres:16`
- ASM-013 `/sub/Check`는 이름·연락처로 강좌·설명회를 함께 보여 주고 건별 취소
- ASM-014 비밀번호는 argon2id로 저장
- ASM-016 Unsplash 9칸은 같은 사진을 로컬 제공, 삭제된 1칸은 CSS 대체
- ASM-017 1MB 초과 레거시 이미지는 긴 변 2000px로 줄여 커밋
- ASM-021 console 메일은 운영에서 제목·가린 수신자만 기록
- ASM-022 요청 횟수 제한은 메모리 카운터 60회/60초
- ASM-023 메일 링크 기준 주소는 `APP_BASE_URL` (기본 `http://localhost:3000`)
- ASM-025 관리자 입력은 공유 계약 `src/lib/contracts/admin.ts`
- ASM-040 주 메뉴 하위 항목은 관찰된 공개 경로로 채움
- ASM-041 시스템 글꼴 묶음만 사용
- ASM-043 `/sub/abouttch2`는 분당 강사진, `/sub/abouttch3`은 문해력 진단 안내
- ASM-044 강좌·설명회 상세보기는 카드 안에서 펼침
- ASM-046 홈 히어로 제목을 `h1`으로 올림
- ASM-048 학원 소개 2번 탭 PROJECT COSMO 확인, 3번 탭은 상담 절차·학원 안내까지 반영(폼은 ASM-096)
- ASM-050 오시는 길에 지도 iframe 없이 링크만
- ASM-051 강사 카드의 수강 예약 링크를 항상 노출
- ASM-052 설명회 동의 문구는 강좌 문구에서 목적·항목·보유기간만 변경
- ASM-053 예약 확인 주의사항 5개는 레거시 문구 그대로
- ASM-054 공지 목록에 검색 없음
- ASM-055 회원가입 2단계·정보 수정은 계약 스키마만 따름
- ASM-056 회원가입 약관 상자는 레거시 문구 그대로
- ASM-070 공지 작성자 칸은 `문사유` 고정
- ASM-071 지점 미지정 설명회는 `지점 공통 / 온라인` 묶음
- ASM-072 강사 약력은 줄바꿈을 항목 구분으로 보고 목록화
- ASM-073 공개 헤더는 로그인·회원가입만, 로그인 상태 미표시
- ASM-075 화면은 지점 **이름**으로 DB 지점을 찾음
- ASM-077 분석 스크립트 형식은 GA4(gtag.js) 가정
- ASM-078 관리자 계정 묶음은 `role === "ADMIN"`으로 추림
- ASM-079 `/sub/Facility` 「책과 글을 위한 교실」은 CSS 배경
- ASM-080 사진 없는 강사 자리에 학원 로고
- ASM-082 문해력 진단 버튼은 `AppSetting.diagnosis.cta.externalUrl`의 구글 폼으로 이동
- ASM-083 상담 유형 기본값 `COSMO 스펙트럼 진단평가 예약`·`일반 상담`
- ASM-084 상담 학생 학년은 예비초~초6
- ASM-085 강사 지원 서류는 PDF·DOCX·HWP·HWPX, 기본 10MB, **파일 내용으로** 형식 확인
- ASM-086 알림 신청은 개인정보·수신 동의를 따로 받고 문자 발송은 없음
- ASM-087 강사 지원 상태 기본값 `접수`·`검토중`·`완료`
- ASM-088 `/sub/Recruit`는 설정을 켜면 푸터 RESERVE 묶음에만 노출
- ASM-089 게시판은 공지사항 하나만 (그누보드 설정 미이관)
- ASM-090 레거시 공지 가져오기는 개인정보로 보이는 글을 건너뛰고 번호만 보고
- ASM-091 HEIC 변환은 시도만 하고 HEVC는 안내로 반환, AVIF 기반 HEIF는 변환됨
- ASM-092 자동 배너는 첫 슬라이드만 보조기기에 읽힘
- ASM-093 시설 공간 카드 4칸은 코드 고정, 관리자 교체는 지점 갤러리로 한정
- ASM-094 다중 프레임 GIF는 전체를 저장하되 한 장 높이 계산에 자동 검증 없음
- ASM-095 공개 화면 title·description·canonical·og 는 화면별로 다르게 (레거시는 전 화면 동일)
- ASM-096 `/sub/about` 상담·진단 신청 폼은 사용자 재확인 전까지 되살리지 않음
- ASM-097 CSV 내보내기는 한 번에 2만 줄까지, 넘으면 거절하고 범위를 좁히라고 안내
- ASM-098 저장소는 `STORAGE_ADAPTER` 로 고르고 운영은 `vercel-blob`. **Blob 저장소는 공개용·비공개용 둘**이고 환경 변수 이름을 영역별로 나눈다 (ADR-009 결정 3)
- ASM-099 배포할 때 `prisma migrate deploy` 자동 실행, 직접 접속 주소(`DATABASE_URL_UNPOOLED`) 사용
- ASM-100 자동 파기는 Vercel Cron 이 하루 한 번 `GET /api/cron/privacy-purge` 를 `CRON_SECRET` Bearer 로 호출. 「자동 파기 사용」이 꺼져 있으면 지우지 않고, 감사기록에 `source=SCHEDULED` 로 남긴다
- ASM-101 전환 직전 보관 CSV 보유 기간 기본안 6개월 (Q-ADM-21)
- ASM-102 감시(가동·오류·건수)는 선택지와 비용만 적고 연결은 사람 승인 후

해소·무효: ASM-040·049·081(EV-0015 관찰값으로 교체) · ASM-007(AD-010·AD-011 범위 포함) · 015(AD-014 구현) · 020 · 024(→025) · 047(AD-010 구현) · 058 · 074 · 076.

## 4. 기능 ID 상태 (전부 구현·테스트 통과. 동등성 확인만 Phase 5에 남음 — `docs/reports/migration-status.md`)

| 구분     | ID                                                                                                                                                                                                                                                                                                          | 비고                                              |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| PG 14/14 | 001 홈 · 002 about · 003 Location · 004 Facility · 005~007 abouttch1~3 · 008 schedule.n · 009 schedule.g · 010 Presentation · 011 Check · 012 notice · 013 login · 014 register                                                                                                                             | `app/(public)/**`                                 |
| FM 3/3   | 001 강좌 신청 · 002 설명회 예약(신규 설계) · 003 회원 lifecycle                                                                                                                                                                                                                                             | `src/server/services/*applications*, accounts.ts` |
| BZ 2/2   | 001 마감 상태 신청 차단 · 002 개인정보 보유 문구·파기 연동                                                                                                                                                                                                                                                  | `services/courses.ts, events.ts, privacy.ts`      |
| AD 16/16 | 001 로그인 · 002 회원·관리자 계정 · 003 설명회 · 004 상태 전환 · 005 예약자 집계 · 006 강사·팀 · 007 강좌 · 008 강좌 신청 · 009 상담 · 010 알림 신청 · 011 강사 지원 · 012 분석 ID 자리 · 013 개인정보·CSV·파기 · 014 공지 · 015 이미지 관리(올리기·교체·삭제·숨기기) · 016 비밀번호 바꾸기·초기화(ADR-010) | `app/admin/(authed)/**`                           |
| RT 4/4   | 001 공지 308 · 002 인증 308 · 003 외부 진단 링크 · 004 `/uAdmin`·`/adm` 410                                                                                                                                                                                                                                 | `proxy.ts`                                        |

## 5. 폴더 구조 (요약)

```
app/(public)/**          공개 화면        app/admin/(authed)/**  관리자 화면       app/api/**  Route Handler
src/components/{home,public,admin,account,layout,ui}/   src/lib/{contracts,actions,data}/  공유 Zod·Server Action
src/server/{services,adapters,auth,lib}/  db.ts         prisma/{schema.prisma,migrations,seed.ts}
tests/{unit,integration,e2e,visual}/      docs/{contracts,decisions,reports,evidence,legacy,photo}/
```

- P8-동일화 PR-B: 강사 직책, 강좌 운영기간·담당·상세, 설명회 상세·안내·노출 순서를 추가했다. 공개 설명회는 지점별 묶음 대신 한 목록이다.
- 임시 기능: 관리자 시간표에서 「엑셀로 한 번에 바꾸기」로 대치점·분당점 배정 엑셀을 미리보기 후 반영한다. 정식 시간표 관리가 생기면 관련 파일을 제거한다.
- 신규 ASM-103·104, ASM-044 해소 및 ASM-071 대체 기록은 `docs/reports/open-questions.md`에 있다.
- 마이그레이션 `20261207090000_p8_parity_fields`는 선택 칼럼만 더하며 기존 행을 바꾸지 않는다.
- **카이로스 이식 2/3(관리자 업무 감사 [승인] A·B항)**: `CourseApplication`·`EventReservation`·`ConsultationApplication`·`InstructorApplication`·`SmsSubscription`에 `contactedAt`·`contactNote` 추가(마이그레이션 `20261207062501_add_contact_tracking`, ADD COLUMN만). 「들어온 신청 확인」을 `/admin/applications/course`(반별 명단) · `/admin/applications/event`(설명회 명단)로 분리했다. 두 명단은 이름·연락처를 가리지 않고 바로 보여 주며([승인] B항), 페이지 제한 없이 전체를 보여 주고 같은 반/설명회 안의 재신청을 이름+학교+연락처(설명회는 이름+연락처, 숫자만)로 묶어 "중복 N건" 배지로 펼쳐 본다. 반 이름("지점_강좌명_강의시간")은 목록·명단이 `formatCourseClassName` 하나를 같이 쓴다. 다섯 신청 종류 전부에 「연락함」 체크·메모(저장은 같은 버튼)와 「연락 안 한 것만」 필터를 더했고, 알림 신청은 학년으로 거른 연락처를 한 번에 복사하는 기능을 더했다(복사는 CSV 내보내기와 같은 등급으로 기록). 파기 실행은 `contactNote`도 함께 비운다. 기존 마스킹·「원문 보기」 경로(`/api/admin/applications` 계열, `listApplications`/`revealApplication`)는 테스트로 고정돼 있어 그대로 둔다.

## 6. 자주 쓰는 명령

| 목적                             | 명령                                                                                                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DB 켜기·끄기                     | `npm run db:start` / `npm run db:stop` (포트 55433)                                                                                                             |
| 마이그레이션·시드                | `npm run db:deploy` · `npm run db:seed` · `npm run db:reset`                                                                                                    |
| 개발 서버                        | `npm run dev` (http://localhost:3000, 관리자 `/admin/login`)                                                                                                    |
| 빠른 검사                        | `npm run check` (typecheck + lint + 변경분 단위 테스트)                                                                                                         |
| 단위·통합                        | `npm run test:unit` · `npm run test:integration`                                                                                                                |
| 기능별 통합                      | `npm run test:feature -- ad-015` (파일명 일부, 예: `fm-001`, `pg-012`)                                                                                          |
| E2E                              | `npm run e2e`                                                                                                                                                   |
| 시각 회귀 전체 / 한 화면         | `npm run e2e:visual` / `npm run e2e:visual:page -- PG-001`                                                                                                      |
| 전체 검증                        | `npm run verify:all` (assets + check + 전체 테스트 + E2E + 시각 회귀)                                                                                           |
| 로그인 잠금 풀기(로컬 전용)      | `npm run db:unlock` · `npm run db:unlock -- <아이디>`                                                                                                           |
| 보조                             | `npm run check:assets` · `npm run build:media-registry` · `npm run import:notices -- --dry-run`                                                                 |
| 첫 관리자 1명 만들기             | `BOOTSTRAP_ADMIN_ID=<아이디> BOOTSTRAP_ADMIN_EMAIL=<메일> npm run bootstrap:admin` (임시 비밀번호는 터미널에 한 번만)                                           |
| 직접 접속 주소로 마이그레이션    | `npm run db:deploy:direct` (`DATABASE_URL_UNPOOLED` 우선)                                                                                                       |
| 스테이징 점검 32건               | `STAGING_BASE_URL=<주소> VERCEL_AUTOMATION_BYPASS_SECRET=<열쇠> npm run e2e:staging` (아무것도 만들지 않는다. 32통과 + 올리기 1건 건너뜀)                       |
| 스테이징에 사진 한 장 올려 보기  | 위 두 변수 + `STAGING_ADMIN_ID`·`STAGING_ADMIN_PASSWORD`·`STAGING_UPLOAD_IMAGE` 를 주고 `npx playwright test --project=staging blob-upload` (**자료를 만든다**) |
| 스테이징 환경 변수를 별도 파일로 | `npx vercel env pull --environment=production --yes .env.staging` → 명령마다 `DOTENV_CONFIG_PATH=.env.staging` (끝나면 지운다)                                  |

통합·E2E 테스트는 DB가 켜져 있어야 한다. 환경 변수 키 이름과 첫 관리자 계정 만드는 방법은 `docs/LOCAL_DEV.md`.
