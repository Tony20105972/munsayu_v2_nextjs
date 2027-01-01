"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { EventReservationDialog } from "@/components/public/event-reservation-dialog";
import { ModalDialog } from "@/components/ui/modal-dialog";
import { CAMPUSES } from "@/lib/site-config";
import {
  EVENT_GRADES,
  resolveSpeakers,
  splitEventTarget,
  splitSpeakerNames,
  type EventCardView,
  type EventGrade,
  type SpeakerDisplayItem,
} from "@/lib/view-models";

type SpeakerLink = { name: string; href: string };

/**
 * PG-010 설명회 목록.
 * 시각 기준: docs/design/munsayu-events.reference.html. 카이로스 시간표(Timetable)와
 * 같은 줄 목록·컨테이너 쿼리(@container/@5xl) 틀을 그대로 쓴다.
 */
export function EventList({
  groups: events,
  speakerLinks,
  retentionPolicy,
}: {
  groups: readonly EventCardView[];
  speakerLinks: readonly SpeakerLink[];
  /** 관리자 보존 설정의 현재 문구. 예약 모달의 「보유기간」에 그대로 쓴다. (BZ-002) */
  retentionPolicy: string;
}) {
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [campus, setCampus] = useState("전체");
  const [grade, setGrade] = useState<"전체" | EventGrade>("전체");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<EventCardView | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const id = new URLSearchParams(window.location.search).get("event");
      const event = events.find((item) => item.id === id);
      if (event) {
        setTab(isPast(event.startsAt) ? "past" : "upcoming");
        setSelected(event);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [events]);

  const isUpcoming = (event: EventCardView) => !isPast(event.startsAt);

  const inTab = useMemo(
    () => events.filter((event) => (tab === "past" ? !isUpcoming(event) : isUpcoming(event))),
    [events, tab],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return inTab
      .filter((event) => {
        if (campus !== "전체" && event.campusName !== campus) return false;
        if (grade !== "전체" && !splitEventTarget(event.detailBody).grades.includes(grade))
          return false;
        if (!needle) return true;
        return [
          event.title,
          event.campusName,
          event.venueName,
          splitSpeakerNames(event.speaker).join(" "),
        ]
          .join(" ")
          .toLowerCase()
          .includes(needle);
      })
      .sort((left, right) =>
        tab === "past"
          ? new Date(right.startsAt).getTime() - new Date(left.startsAt).getTime()
          : new Date(left.startsAt).getTime() - new Date(right.startsAt).getTime(),
      );
  }, [inTab, campus, grade, query, tab]);

  function open(event: EventCardView) {
    setSelected(event);
    const url = new URL(window.location.href);
    url.searchParams.set("event", event.id);
    window.history.replaceState(null, "", url);
  }
  function close() {
    setSelected(null);
    setApplyOpen(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("event");
    window.history.replaceState(null, "", url);
  }

  const emptyWho = `${campus === "전체" ? "" : `${campus} `}${grade === "전체" ? "" : `${grade} 대상 `}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 @container">
      <section className="rounded-[20px] bg-[linear-gradient(120deg,var(--color-banner-start),var(--color-banner-end))] px-6 py-12 text-center sm:py-16">
        <span className="rounded-lg bg-white px-3 py-1.5 text-sm font-extrabold text-accent">
          문해와 사유 대치본원 · 분당점 · 동탄점
        </span>
        <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
          현장설명회 예약
        </h2>
      </section>

      <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-b border-line">
        <div role="tablist" aria-label="설명회 구분" className="flex gap-7">
          {([
            ["upcoming", "예정된 설명회"],
            ["past", "지난 설명회"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => {
                setTab(key);
                setGrade("전체");
              }}
              className={
                tab === key
                  ? "border-b-[3px] border-ink pb-3.5 text-xl font-bold text-ink"
                  : "border-b-[3px] border-transparent pb-3.5 text-xl font-bold text-muted hover:text-ink"
              }
            >
              {label}
              <span className="ml-1 text-sm text-accent">
                {events.filter((event) => (key === "past" ? !isUpcoming(event) : isUpcoming(event))).length}
              </span>
            </button>
          ))}
        </div>
        <label className="mb-3 w-full max-w-md">
          <span className="sr-only">설명회 검색</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="설명회 이름, 선생님, 지점·장소 검색"
            className="w-full rounded-full border border-line px-5 py-3 text-sm text-ink outline-offset-2 focus:outline-accent"
          />
        </label>
      </div>

      <div className="mt-5 space-y-2.5">
        <ChipRow
          label="지점"
          values={["전체", ...CAMPUSES.map((item) => item.name)]}
          current={campus}
          onPick={setCampus}
        />
        <ChipRow
          label="학년"
          values={["전체", ...EVENT_GRADES]}
          current={grade}
          onPick={(value) => setGrade(value as "전체" | EventGrade)}
        />
      </div>

      {visible.length === 0 ? (
        <p className="py-12 text-center text-muted">
          {tab === "past"
            ? `${emptyWho}지난 설명회가 없습니다.`
            : `${emptyWho}예정된 설명회가 없습니다. 문자알림을 신청하시면 새 설명회 소식을 보내 드립니다.`}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-line">
          {visible.map((event) => (
            <li key={event.id}>
              <EventRow event={event} speakerLinks={speakerLinks} onOpen={() => open(event)} />
            </li>
          ))}
        </ul>
      )}

      {selected ? (
        <EventDetail
          event={selected}
          speakerLinks={speakerLinks}
          onClose={close}
          onReserve={() => setApplyOpen(true)}
        />
      ) : null}
      {applyOpen && selected ? (
        <EventReservationDialog
          event={selected}
          retentionPolicy={retentionPolicy}
          onClose={() => setApplyOpen(false)}
        />
      ) : null}
    </div>
  );
}

function isPast(startsAt: string): boolean {
  return new Date(startsAt).getTime() < Date.now();
}

function ChipRow({
  label,
  values,
  current,
  onPick,
}: {
  label: string;
  values: readonly string[];
  current: string;
  onPick: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={`${label}로 거르기`} className="flex flex-wrap items-center gap-2">
      <span className="min-w-8 text-sm font-bold text-muted">{label}</span>
      {values.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={current === value}
          onClick={() => onPick(value)}
          className={
            current === value
              ? "min-h-11 rounded-full bg-ink px-4 text-sm font-bold text-white"
              : "min-h-11 rounded-full border border-line px-4 text-sm font-bold text-muted hover:border-accent"
          }
        >
          {value}
        </button>
      ))}
    </div>
  );
}

/** 강사진과 맞는 항목만 링크로 보여 준다. 항목 사이는 「 · 」로 띄어 쓴다. */
function SpeakerNames({
  speakers,
  linkClassName = "hover:underline",
}: {
  speakers: readonly SpeakerDisplayItem[];
  linkClassName?: string;
}) {
  return (
    <>
      {speakers.map((item, index) => (
        <span key={`${item.text}-${index}`}>
          {index > 0 ? " · " : ""}
          {item.href ? (
            <Link href={item.href} className={linkClassName}>
              {item.text}
            </Link>
          ) : (
            item.text
          )}
        </span>
      ))}
    </>
  );
}

function statusChip(event: EventCardView): { label: string; className: string } {
  if (isPast(event.startsAt)) {
    return { label: "종료", className: "border-line bg-canvas text-muted" };
  }
  if (event.isClosed) {
    return { label: event.statusLabel, className: "border-line bg-canvas text-muted" };
  }
  return { label: event.statusLabel, className: "border-[#cfe2d6] bg-[#e8f1eb] text-brand" };
}

function EventThumb({ event }: { event: EventCardView }) {
  const past = isPast(event.startsAt);
  const date = new Date(event.startsAt);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const day = parts.find((part) => part.type === "day")?.value ?? "";

  return (
    <div
      aria-hidden="true"
      className={`relative row-span-2 flex size-[72px] flex-col items-center justify-center overflow-hidden rounded-xl bg-[linear-gradient(120deg,var(--color-banner-start),var(--color-banner-end))] text-white @5xl:size-24 ${past ? "grayscale opacity-75" : ""}`}
    >
      {event.posterMedia ? (
        <Image
          src={event.posterMedia.src}
          alt=""
          fill
          sizes="96px"
          className="object-cover object-top"
        />
      ) : (
        <>
          <span className="text-xs font-bold text-accent-soft">{month}월</span>
          <span className="text-2xl font-extrabold leading-none @5xl:text-[34px]">{day}</span>
        </>
      )}
    </div>
  );
}

function EventRow({
  event,
  speakerLinks,
  onOpen,
}: {
  event: EventCardView;
  speakerLinks: readonly SpeakerLink[];
  onOpen: () => void;
}) {
  const past = isPast(event.startsAt);
  const st = statusChip(event);
  const speakers = resolveSpeakers(event.speaker, speakerLinks);
  const target = splitEventTarget(event.detailBody);
  const date = new Date(event.startsAt);
  const dateFmt = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
  }).format(date);
  const weekday = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", weekday: "short" }).format(
    date,
  );
  const time = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  const canApply = !past && !event.isClosed;

  return (
    <article
      className={`relative grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl px-2 py-5 hover:bg-[#fdf4ec] @5xl:grid-cols-[96px_150px_minmax(0,1fr)_120px_140px_190px] @5xl:items-center @5xl:gap-4 ${past ? "opacity-90" : ""}`}
    >
      <EventThumb event={event} />
      <div className={`hidden text-base font-semibold leading-snug @5xl:block ${past ? "text-muted" : ""}`}>
        <SpeakerNames speakers={speakers} />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-muted">
          <span className="mr-1.5 inline-block rounded-md bg-[#e9eef5] px-1.5 py-0.5 text-xs font-bold text-[#1f3350]">
            {event.campusName}
          </span>
          {target.grades.length ? (
            <>
              <span className="font-bold text-accent">{target.grades.join("·")}</span>
              {" · "}
            </>
          ) : null}
          {event.venueName}
        </p>
        <h3 className={`break-keep mt-1 text-[19px] font-bold leading-snug ${past ? "text-muted" : "text-ink"}`}>
          {event.title}
          <span
            className={`ml-2 inline-block rounded-full border px-2.5 py-0.5 align-middle text-xs font-bold ${st.className}`}
          >
            {st.label}
          </span>
        </h3>
        <p className="mt-1 break-keep text-sm text-muted @5xl:hidden">
          {dateFmt}({weekday}) {time}
          {speakers.length ? (
            <>
              {" · "}
              <SpeakerNames speakers={speakers} />
            </>
          ) : null}
        </p>
      </div>
      <p className={`hidden text-right text-[17px] font-semibold @5xl:block ${past ? "text-muted" : ""}`}>
        {dateFmt}
      </p>
      <div className={`hidden text-center @5xl:block ${past ? "text-muted" : ""}`}>
        <small className="block text-sm text-muted">{weekday}요일</small>
        <b className="text-lg font-bold">{time}</b>
      </div>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${event.title} ${canApply ? "상세 및 신청" : "상세 보기"}`}
        className="u-btn u-tap-target relative col-span-2 mt-2 rounded-lg border border-line bg-surface px-4 py-3 text-sm font-bold text-ink hover:border-brand hover:text-brand @5xl:col-auto @5xl:mt-0"
      >
        {canApply ? "상세 및 신청" : "상세 보기"} <span aria-hidden="true">›</span>
      </button>
    </article>
  );
}

function EventDetail({
  event,
  speakerLinks,
  onClose,
  onReserve,
}: {
  event: EventCardView;
  speakerLinks: readonly SpeakerLink[];
  onClose: () => void;
  onReserve: () => void;
}) {
  const titleId = useId();
  const [copied, setCopied] = useState(false);
  const past = isPast(event.startsAt);
  const st = statusChip(event);
  const target = splitEventTarget(event.detailBody);
  const speakers = resolveSpeakers(event.speaker, speakerLinks);
  const date = new Date(event.startsAt);
  const dateFmt = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
  }).format(date);
  const weekday = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", weekday: "short" }).format(
    date,
  );
  const time = new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  const eventCampus = CAMPUSES.find((item) => item.name === event.campusName);
  // 번호가 없는 지점은 다른 지점 번호를 대신 걸지 않는다.
  const telHref = eventCampus ? eventCampus.telHref : CAMPUSES[0].telHref;
  const canApply = !past && !event.isClosed;

  async function copy() {
    await navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
  }

  return (
    <ModalDialog open onClose={onClose} titleId={titleId} mobileSheet panelClassName="sm:max-w-[600px]">
      <div className="flex items-center border-b border-line px-6 py-3 pr-16">
        <button type="button" onClick={copy} className="text-sm font-bold text-brand hover:underline">
          {copied ? "복사됨" : "링크 복사"}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <header className="border-b border-line px-7 pt-1 pb-6">
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-accent">
            <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${st.className}`}>
              {st.label}
            </span>
            {dateFmt} ({weekday}) {time}
          </p>
          <h2 id={titleId} className="mt-2 text-2xl font-extrabold leading-tight">
            {event.title}
          </h2>
          <p className="mt-2.5 break-keep text-[15px] text-ink-soft">
            {event.campusName} · {event.venueName}
            {target.grades.length ? ` · 대상 ${target.grades.join("·")}` : ""}
            {speakers.length ? (
              <>
                {" · "}
                <SpeakerNames speakers={speakers} linkClassName="font-bold text-brand underline underline-offset-2" />
              </>
            ) : null}
          </p>
        </header>

        {event.posterMedia ? (
          <figure className="mx-7 mt-4 overflow-hidden rounded-xl border border-line bg-canvas">
            <img
              src={event.posterMedia.src}
              alt={event.posterMedia.alt}
              className="block max-h-[520px] w-full object-contain"
            />
            <a
              href={event.posterMedia.src}
              target="_blank"
              rel="noopener"
              className="block border-t border-line bg-surface px-3 py-2 text-right text-xs text-muted hover:text-brand"
            >
              포스터 원본 보기 ↗
            </a>
          </figure>
        ) : null}

        <div className="px-7 py-6">
          <h3 className="mb-3.5 text-[17px] font-extrabold">설명회 안내</h3>
          <div className="text-[15px] leading-7 text-ink">{renderFormattedDetail(target.body)}</div>
          {event.noticeBody ? (
            <div className="mt-4.5 rounded-lg border border-line bg-canvas p-4 text-sm leading-relaxed whitespace-pre-line text-ink-soft">
              <strong className="mb-1 block text-ink">안내 사항</strong>
              {event.noticeBody}
            </div>
          ) : null}
        </div>
      </div>
      <div
        className={`grid gap-3 border-t border-line p-4 ${telHref ? "grid-cols-2" : "grid-cols-1"}`}
      >
        <button
          type="button"
          disabled={!canApply}
          onClick={onReserve}
          className="u-btn u-tap-target rounded-lg bg-brand px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
        >
          {past ? "종료된 설명회" : canApply ? "설명회 신청" : event.statusLabel}
        </button>
        {telHref ? (
          <a
            href={telHref}
            className="u-btn u-tap-target rounded-lg border border-line px-4 py-3 text-center font-bold text-ink"
          >
            상담 전화
          </a>
        ) : null}
      </div>
    </ModalDialog>
  );
}

/* ------------------------------------------------------------------ */
/* 상세 본문 서식(formatted-detail). 시간표와 같은 규칙으로 새로 만든다.     */
/* ------------------------------------------------------------------ */

function renderFormattedDetail(text: string | null): ReactNode {
  const trimmed = (text ?? "").trim();
  if (!trimmed) {
    return <p>자세한 안내는 상담센터로 문의해 주세요.</p>;
  }

  const lines = text!.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let list: { marker: "o" | "d"; items: string[] } | null = null;
  let tableRows: string[] = [];
  let key = 0;

  function flushList() {
    if (!list) return;
    const current = list;
    blocks.push(
      <ul key={`l${key++}`} className="mb-1.5 list-none space-y-1 p-0">
        {current.items.map((item, index) => (
          <li
            key={index}
            className={
              current.marker === "o"
                ? "relative pl-5 before:absolute before:top-[0.62em] before:left-0.5 before:size-2 before:rounded-full before:border-[1.6px] before:border-accent-soft before:content-['']"
                : "relative pl-5 text-muted before:absolute before:left-1 before:content-['–']"
            }
          >
            {item}
          </li>
        ))}
      </ul>,
    );
    list = null;
  }

  function flushTable() {
    if (!tableRows.length) return;
    blocks.push(renderDetailTable(tableRows, key++));
    tableRows = [];
  }

  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith("|")) {
      flushList();
      tableRows.push(line);
      continue;
    }
    flushTable();
    if (!line) {
      flushList();
      blocks.push(<div key={`g${key++}`} className="h-2.5" />);
      continue;
    }
    if (line.startsWith("※")) {
      flushList();
      blocks.push(
        <p key={`n${key++}`} className="mb-3 border-l-[3px] border-accent bg-[#fdf1e6] px-3.5 py-2.5 font-bold text-ink">
          {line}
        </p>,
      );
      continue;
    }
    const num = line.match(/^(\d{1,2})[.)]\s+(.*)$/);
    if (num) {
      flushList();
      blocks.push(
        <div key={`num${key++}`} className="my-3.5 flex gap-3">
          <b className="min-w-6 font-extrabold text-accent-soft">{num[1].padStart(2, "0")}</b>
          <span className="font-extrabold text-ink">{num[2]}</span>
        </div>,
      );
      continue;
    }
    const bullet = line.match(/^([○●•])\s*(.*)$/);
    const dash = line.match(/^[-*]\s+(.*)$/);
    if (bullet || dash) {
      const marker: "o" | "d" = bullet ? "o" : "d";
      const content = bullet ? bullet[2] : (dash as RegExpMatchArray)[1];
      if (!list || list.marker !== marker) {
        flushList();
        list = { marker, items: [] };
      }
      list.items.push(content);
      continue;
    }
    flushList();
    blocks.push(
      <p key={`p${key++}`} className="mb-1.5">
        {line}
      </p>,
    );
  }
  flushList();
  flushTable();

  return <>{blocks}</>;
}

function renderDetailTable(rows: readonly string[], keyBase: number): ReactNode {
  type Cell = { text: string; rowSpan: number; merged: boolean };
  const grid: (Cell | null)[][] = [];
  const colRef: (Cell | undefined)[] = [];

  rows.forEach((line) => {
    const cells = line.replace(/^\||\|$/g, "").split("|").map((value) => value.trim());
    const current: (Cell | null)[] = [];
    cells.forEach((value, index) => {
      if (value === "^" && colRef[index]) {
        (colRef[index] as Cell).rowSpan += 1;
        (colRef[index] as Cell).merged = true;
        current[index] = null;
        return;
      }
      const cell: Cell = { text: value, rowSpan: 1, merged: false };
      colRef[index] = cell;
      current[index] = cell;
    });
    grid.push(current);
  });

  return (
    <table key={`t${keyBase}`} className="my-3 w-full border-collapse text-sm">
      <tbody>
        {grid.map((cells, rowIndex) => (
          <tr key={rowIndex}>
            {cells.map((cell, cellIndex) =>
              cell ? (
                <td
                  key={cellIndex}
                  rowSpan={cell.rowSpan}
                  className={
                    cellIndex === 0
                      ? "w-21 border border-line bg-[#fbeadb] px-2.5 py-2 text-center font-bold whitespace-nowrap"
                      : cell.merged
                        ? "border border-line bg-surface px-2.5 py-2 text-center font-extrabold"
                        : "border border-line px-2.5 py-2"
                  }
                >
                  {cell.text}
                </td>
              ) : null,
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
