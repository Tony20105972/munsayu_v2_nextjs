"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { CourseReservationDialog } from "@/components/public/course-reservation-dialog";
import { EventNoticeForm } from "@/components/home/event-notice-form";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { CAMPUSES, type Campus } from "@/lib/site-config";
import { compareGradeTitles, type CourseCardView, type CourseGroupView } from "@/lib/view-models";

export function Timetable({
  groups,
  retentionPolicy,
  smsRetentionPolicy,
  campus,
  coursePaths,
}: {
  groups: readonly CourseGroupView[];
  retentionPolicy: string;
  smsRetentionPolicy: string;
  campus: Campus;
  coursePaths: readonly [string, string][];
}) {
  const courses = useMemo(() => groups.flatMap((group) => group.courses), [groups]);
  const grades = [...new Set(courses.map((course) => course.gradeTitle))].sort(compareGradeTitles);
  const [grade, setGrade] = useState("전체");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<CourseCardView | null>(null);
  const [reservation, setReservation] = useState(false);
  const [notice, setNotice] = useState(false);
  const router = useRouter();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const id = new URLSearchParams(window.location.search).get("course");
      const course = courses.find((item) => item.id === id);
      if (course) setSelected(course);
      else if (id) {
        const path = new Map(coursePaths).get(id);
        if (path && path !== campus.timetablePath)
          router.replace(`${path}?course=${encodeURIComponent(id)}`);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [campus.timetablePath, coursePaths, courses, router]);
  const visible = useMemo(
    () =>
      courses.filter((course) => {
        const needle = query.trim().toLowerCase();
        return (
          (grade === "전체" || course.gradeTitle === grade) &&
          (!needle ||
            [course.title, course.ownerLabel, course.gradeTitle, course.sectionTitle]
              .join(" ")
              .toLowerCase()
              .includes(needle))
        );
      }),
    [courses, grade, query],
  );
  function open(course: CourseCardView) {
    setSelected(course);
    const url = new URL(window.location.href);
    url.searchParams.set("course", course.id);
    window.history.replaceState(null, "", url);
  }
  function close() {
    setSelected(null);
    const url = new URL(window.location.href);
    url.searchParams.delete("course");
    window.history.replaceState(null, "", url);
  }
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-8 @container">
        <section className="rounded-[20px] bg-[linear-gradient(120deg,#1f3350,#334f72)] px-6 py-12 text-center sm:py-16">
          <span className="rounded-lg bg-white px-3 py-1.5 text-sm font-extrabold text-accent">
            문해와 사유 {campus.name}
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            초등 문해력 수강신청 시간표
          </h1>
        </section>
        <nav aria-label="시간표 지점 선택" className="mt-8 grid grid-cols-3 gap-2">
          {CAMPUSES.map((item) => (
            <Link
              key={item.id}
              href={item.timetablePath}
              aria-current={item.id === campus.id ? "page" : undefined}
              className={
                item.id === campus.id
                  ? "rounded-xl bg-brand px-4 py-4 text-center text-lg font-bold text-white"
                  : "rounded-xl bg-canvas px-4 py-4 text-center text-lg font-bold text-muted hover:bg-line"
              }
            >
              {item.name}
            </Link>
          ))}
        </nav>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {["전체", ...grades].map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={grade === item}
              onClick={() => setGrade(item)}
              className={
                grade === item
                  ? "rounded-full bg-ink px-4 py-2 text-sm font-bold text-white"
                  : "rounded-full border border-line px-4 py-2 text-sm font-bold text-muted hover:border-accent"
              }
            >
              {item}
            </button>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-b border-line">
          <h2 className="border-b-4 border-ink pb-3 text-xl font-extrabold">
            {campus.name} 강좌
          </h2>
          <label className="mb-3 w-full max-w-md">
            <span className="sr-only">강좌 검색</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="강좌명·담당·학년·구분 검색"
              className="w-full rounded-full border border-line px-5 py-3 text-sm text-ink outline-offset-2 focus:outline-accent"
            />
          </label>
        </div>
        <ul className="mt-4 divide-y divide-line">
          {visible.map((course) => (
            <li key={course.id}>
              <CourseRow course={course} onOpen={() => open(course)} />
            </li>
          ))}
        </ul>
        {visible.length === 0 ? (
          <p className="py-12 text-center text-muted">조건에 맞는 강좌가 없습니다.</p>
        ) : null}
      </div>
      {!selected && !notice ? (
        <FloatingActions onNotice={() => setNotice(true)} />
      ) : null}
      {selected ? (
        <CourseDetail
          course={selected}
          campus={campus}
          onClose={close}
          onReserve={() => setReservation(true)}
        />
      ) : null}
      {reservation && selected ? (
        <CourseReservationDialog
          course={selected}
          retentionPolicy={retentionPolicy}
          onClose={() => setReservation(false)}
        />
      ) : null}
      {notice ? (
        <NoticeDialog
          retentionPolicy={smsRetentionPolicy}
          onClose={() => setNotice(false)}
        />
      ) : null}
    </>
  );
}

function CourseRow({ course, onOpen }: { course: CourseCardView; onOpen: () => void }) {
  const [day, time] = splitSchedule(course.scheduleText);
  return (
    <article className="relative grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl px-2 py-5 hover:bg-[#fdf4ec] @5xl:grid-cols-[96px_150px_minmax(0,1fr)_120px_150px_170px] @5xl:items-center @5xl:gap-4">
      <TeacherPhoto course={course} />
      <div className="hidden text-[17px] font-semibold leading-snug @5xl:block">
        {course.instructor ? (
          <>
            <Link
              href={course.instructor.href}
              className="relative z-10 hover:underline"
            >
              {course.instructor.name}
            </Link>
            <br />
            <span className="text-sm font-normal text-muted">선생님</span>
          </>
        ) : (
          course.ownerLabel
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-bold text-accent">{course.sectionTitle}</p>
        <h3 className="break-keep mt-1 text-lg font-bold leading-snug text-ink">
          {course.title}
          {!course.intakeOpen ? (
            <span className="ml-2 inline-block rounded-full border border-line bg-canvas px-2 py-0.5 align-middle text-xs text-muted">
              접수마감
            </span>
          ) : null}
        </h3>
        <p className="mt-1 break-keep text-sm text-muted @5xl:hidden">
          {course.instructor?.name ?? course.ownerLabel} · {day} {time} ·{" "}
          {openingLabel(course.startDateText)}
        </p>
      </div>
      <p className="hidden text-right font-semibold @5xl:block">
        {openingLabel(course.startDateText)}
      </p>
      <p className="hidden text-center @5xl:block">
        <small className="block text-sm text-muted">{day}</small>
        <b>{time}</b>
      </p>
      <button
        type="button"
        onClick={onOpen}
        className="u-btn u-tap-target col-span-2 mt-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm font-bold text-ink hover:border-brand hover:text-brand @5xl:col-auto @5xl:mt-0"
      >
        상세 및 예약 <span aria-hidden="true">›</span>
      </button>
    </article>
  );
}
function TeacherPhoto({ course }: { course: CourseCardView }) {
  return (
    <div className="row-span-2 grid size-[72px] place-items-center overflow-hidden rounded-xl bg-[#e3e9f2] text-xl font-extrabold text-[#1f3350] @5xl:size-24">
      {course.instructor ? (
        <Image
          src={course.instructor.photo.src}
          alt={course.instructor.photo.alt}
          width={96}
          height={96}
          className="size-full object-cover object-top"
        />
      ) : (
        "문사"
      )}
    </div>
  );
}
function CourseDetail({
  course,
  campus,
  onClose,
  onReserve,
}: {
  course: CourseCardView;
  campus: Campus;
  onClose: () => void;
  onReserve: () => void;
}) {
  const titleId = useId();
  const [copied, setCopied] = useState(false);
  const [day, time] = splitSchedule(course.scheduleText);
  async function copy() {
    await navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
  }
  return (
    <ModalDialog
      open
      onClose={onClose}
      titleId={titleId}
      mobileSheet
      panelClassName="sm:max-w-[580px]"
    >
      <div className="flex items-center border-b border-line px-6 py-3 pr-16">
        <button
          type="button"
          onClick={copy}
          className="text-sm font-bold text-brand hover:underline"
        >
          {copied ? "복사됨" : "링크 복사"}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-7 py-6">
        <p className="font-bold text-accent">
          {course.gradeTitle} · {course.sectionTitle}
        </p>
        <h2 id={titleId} className="mt-2 text-2xl font-extrabold leading-tight">
          {course.title}
        </h2>
        <p className="mt-3 break-keep text-sm leading-relaxed text-muted">
          {course.instructor ? (
            <Link
              href={course.instructor.href}
              className="font-bold text-ink underline decoration-accent underline-offset-4"
            >
              {course.instructor.name} 선생님
            </Link>
          ) : (
            course.ownerLabel
          )}{" "}
          · {course.campusName} · {day} {time} · {openingLabel(course.startDateText)}
          {course.startDateText.startsWith("개강일") ? null : ` (${course.periodText})`}
        </p>
        <section className="mt-7">
          <h3 className="font-extrabold">수업 소개</h3>
          <div className="formatted-detail mt-3 whitespace-pre-line text-sm leading-7 text-ink">
            {course.detailBody ?? "수업 소개를 준비하고 있습니다."}
          </div>
        </section>
      </div>
      <div
        className={`grid gap-3 border-t border-line p-4 ${campus.telHref ? "grid-cols-2" : "grid-cols-1"}`}
      >
        <button
          type="button"
          disabled={!course.intakeOpen}
          onClick={onReserve}
          className="u-btn u-tap-target rounded-lg bg-brand px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
        >
          {course.intakeOpen ? "수강 예약" : "접수마감"}
        </button>
        {campus.telHref ? (
          <a
            href={campus.telHref}
            className="u-btn u-tap-target rounded-lg border border-line px-4 py-3 text-center font-bold text-ink"
          >
            상담 전화
          </a>
        ) : null}
      </div>
    </ModalDialog>
  );
}
function NoticeDialog({
  retentionPolicy,
  onClose,
}: {
  retentionPolicy: string;
  onClose: () => void;
}) {
  const titleId = useId();
  return (
    <ModalDialog open onClose={onClose} titleId={titleId} mobileSheet>
      <div className="min-h-0 overflow-y-auto p-6 pt-16">
        <h2 id={titleId} className="text-xl font-extrabold">
          문자알림 신청
        </h2>
        <div className="mt-5">
          <EventNoticeForm retentionPolicy={retentionPolicy} />
        </div>
      </div>
    </ModalDialog>
  );
}
function FloatingActions({ onNotice }: { onNotice: () => void }) {
  return (
    <div className="fixed right-5 bottom-5 z-30 flex flex-col gap-2">
      <a
        href={CAMPUSES[0].telHref}
        className="grid size-[52px] place-items-center rounded-full bg-ink text-sm font-bold text-white shadow-lg sm:h-auto sm:w-auto sm:px-5 sm:py-4"
      >
        <span className="sm:hidden">☎</span>
        <span className="hidden sm:inline">대치 전화상담</span>
      </a>
      <a
        href={CAMPUSES[1].telHref}
        className="grid size-[52px] place-items-center rounded-full bg-[#1f3350] text-sm font-bold text-white shadow-lg sm:h-auto sm:w-auto sm:px-5 sm:py-4"
      >
        <span className="sm:hidden">☎</span>
        <span className="hidden sm:inline">분당 전화상담</span>
      </a>
      <button
        type="button"
        onClick={onNotice}
        className="grid size-[52px] place-items-center rounded-full bg-accent text-sm font-bold text-white shadow-lg sm:h-auto sm:w-auto sm:px-5 sm:py-4"
      >
        <span className="sm:hidden">✉</span>
        <span className="hidden sm:inline">문자알림 신청</span>
      </button>
    </div>
  );
}
/** 개강일이 비어 있으면 「개강」을 두 번 쓰지 않는다. */
function openingLabel(text: string): string {
  return text.startsWith("개강일") ? text : `개강 ${text}`;
}

function splitSchedule(text: string): [string, string] {
  const matched = text.match(/^(.+?)(\s+(?:(?:오전|오후)\s*)?\d.*)$/);
  return matched ? [matched[1].trim(), matched[2].trim()] : [text, ""];
}
