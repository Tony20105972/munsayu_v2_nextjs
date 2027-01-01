"use client";

import { useId, useRef, useState } from "react";

import {
  AdminFieldGrid,
  AdminInlineSelect,
  AdminSelectField,
  AdminTextArea,
  AdminTextField,
  type AdminOption,
} from "@/components/admin/fields";
import {
  AdminActionForm,
  AdminConfirmButton,
  AdminInlineForm,
} from "@/components/admin/forms";
import {
  createCourseAction,
  deleteCourseAction,
  setCourseIntakeAction,
  updateCourseAction,
} from "@/lib/actions/admin";

/** AD-007 시간표·강좌 관리 화면의 입력 부분. */

const INTAKE_OPTIONS: AdminOption[] = [
  { value: "true", label: "접수중" },
  { value: "false", label: "접수마감" },
];

export type CourseFormDefaults = {
  campusId: string;
  title: string;
  sectionTitle: string | null;
  gradeTitle: string | null;
  scheduleText: string | null;
  /** `date` 입력값 (한국 시간 기준 날짜) */
  startDate: string;
  endDate: string;
  ownerLabel: string | null;
  detailBody: string | null;
  displayOrder: number;
  intakeOpen: boolean;
};

function CourseFields({
  defaults,
  campusOptions,
  instructorTeams,
  fieldErrors,
}: {
  defaults: CourseFormDefaults;
  campusOptions: readonly AdminOption[];
  instructorTeams: readonly {
    name: string;
    instructors: readonly { name: string }[];
  }[];
  fieldErrors: Record<string, string[]>;
}) {
  return (
    <AdminFieldGrid>
      <AdminSelectField
        name="campusId"
        label="지점"
        options={campusOptions}
        defaultValue={defaults.campusId}
        placeholder="지점 선택"
        required
        errors={fieldErrors.campusId}
      />
      <AdminTextField
        name="sectionTitle"
        label="구분 섹션"
        hint="예) 정규강좌, 특강, 진단평가"
        defaultValue={defaults.sectionTitle ?? ""}
        autoComplete="off"
        errors={fieldErrors.sectionTitle}
      />
      <AdminTextField
        name="gradeTitle"
        label="학년 대분류"
        hint="같은 값끼리 공개 시간표에서 한 묶음으로 보입니다. 예) 초등학교 4학년"
        defaultValue={defaults.gradeTitle ?? ""}
        autoComplete="off"
        errors={fieldErrors.gradeTitle}
      />
      <AdminTextField
        name="title"
        label="강좌 제목"
        defaultValue={defaults.title}
        autoComplete="off"
        required
        errors={fieldErrors.title}
      />
      <AdminTextField
        name="scheduleText"
        label="강의시간"
        hint="예) 화,수,목,금 15/18시"
        defaultValue={defaults.scheduleText ?? ""}
        autoComplete="off"
        errors={fieldErrors.scheduleText}
      />
      <StartDateField
        defaultValue={defaults.startDate}
        errors={fieldErrors.startDate}
      />
      <AdminTextField
        name="endDate"
        label="종료일"
        type="date"
        defaultValue={defaults.endDate}
        errors={fieldErrors.endDate}
      />
      <InstructorOwnerField
        defaultValue={defaults.ownerLabel ?? ""}
        teams={instructorTeams}
        errors={fieldErrors.ownerLabel}
      />
      <AdminTextField
        name="displayOrder"
        label="출력 순서"
        type="number"
        min={0}
        max={9999}
        defaultValue={String(defaults.displayOrder)}
        hint="숫자가 작을수록 공개 시간표에서 먼저 보입니다."
        errors={fieldErrors.displayOrder}
      />
      <AdminSelectField
        name="intakeOpen"
        label="접수 상태"
        hint="관리자가 직접 바꿉니다. 정원으로 자동 마감하지 않습니다."
        options={INTAKE_OPTIONS}
        defaultValue={defaults.intakeOpen ? "true" : "false"}
        required
        errors={fieldErrors.intakeOpen}
      />
      <div className="sm:col-span-2">
        <AdminTextArea
          name="detailBody"
          label="상세 내용"
          hint="여러 줄로 입력할 수 있습니다."
          defaultValue={defaults.detailBody ?? ""}
          errors={fieldErrors.detailBody}
        />
      </div>
    </AdminFieldGrid>
  );
}

/** 날짜 입력칸은 기기에 따라 지우는 버튼이 없어 따로 둔다. */
function StartDateField({
  defaultValue,
  errors,
}: {
  defaultValue: string;
  errors?: readonly string[];
}) {
  const wrapper = useRef<HTMLDivElement>(null);

  return (
    <div ref={wrapper}>
      <AdminTextField
        name="startDate"
        label="개강일"
        type="date"
        hint="비워 두면 공개 화면에 ‘개강일 추후 안내’로 보입니다."
        defaultValue={defaultValue}
        errors={errors}
      />
      <button
        type="button"
        onClick={() => {
          const input = wrapper.current?.querySelector("input");
          if (input) input.value = "";
        }}
        className="u-btn u-tap-target mt-2 inline-flex cursor-pointer items-center justify-center rounded-md border border-brand bg-surface px-4 py-2 text-sm font-bold text-brand hover:bg-canvas focus-visible:bg-canvas"
      >
        개강일 비우기
      </button>
    </div>
  );
}

function InstructorOwnerField({
  defaultValue,
  teams,
  errors,
}: {
  defaultValue: string;
  teams: readonly { name: string; instructors: readonly { name: string }[] }[];
  errors?: readonly string[];
}) {
  const id = useId();
  const knownNames = new Set(
    teams.flatMap((team) => team.instructors.map((instructor) => instructor.name)),
  );
  const [direct, setDirect] = useState(
    defaultValue !== "" && !knownNames.has(defaultValue),
  );

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-bold text-ink">
        담당 선생님
      </label>
      <p className="mt-0.5 text-xs text-muted">
        강사진에서 고르면 시간표에 선생님 사진이 함께 나옵니다. 강사진 이름을 바꾸면 이
        칸도 다시 골라 주세요.
      </p>
      {direct ? (
        <div className="mt-1 flex gap-2">
          <input
            id={id}
            name="ownerLabel"
            defaultValue={defaultValue}
            autoComplete="off"
            className="w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm text-ink"
          />
          <button
            type="button"
            onClick={() => setDirect(false)}
            className="shrink-0 rounded-md border border-line px-2 text-xs font-bold text-ink"
          >
            목록
          </button>
        </div>
      ) : (
        <select
          id={id}
          name="ownerLabel"
          defaultValue={defaultValue}
          onChange={(event) => {
            if (event.target.value === "__direct__") setDirect(true);
          }}
          className="mt-1 w-full rounded-md border border-line bg-surface px-2 py-1.5 text-sm text-ink"
        >
          <option value="">선택하지 않음</option>
          {teams.map((team) => (
            <optgroup key={team.name} label={team.name}>
              {team.instructors.map((instructor) => (
                <option key={`${team.name}-${instructor.name}`} value={instructor.name}>
                  {instructor.name}
                </option>
              ))}
            </optgroup>
          ))}
          <option value="__direct__">직접 입력</option>
        </select>
      )}
      {errors?.length ? (
        <p className="mt-1 text-xs font-bold text-red-700">{errors.join(" ")}</p>
      ) : null}
    </div>
  );
}

export function CourseCreateForm({
  defaults,
  campusOptions,
  instructorTeams,
}: {
  defaults: CourseFormDefaults;
  campusOptions: readonly AdminOption[];
  instructorTeams: readonly {
    name: string;
    instructors: readonly { name: string }[];
  }[];
}) {
  return (
    <AdminActionForm
      action={createCourseAction}
      submitLabel="공개"
      secondarySubmitLabel="임시저장"
      successMessage="강좌를 저장했습니다."
      resetOnSuccess
    >
      {({ fieldErrors }) => (
        <CourseFields
          defaults={defaults}
          campusOptions={campusOptions}
          instructorTeams={instructorTeams}
          fieldErrors={fieldErrors}
        />
      )}
    </AdminActionForm>
  );
}

export function CourseEditForm({
  courseId,
  defaults,
  campusOptions,
  instructorTeams,
}: {
  courseId: string;
  defaults: CourseFormDefaults;
  campusOptions: readonly AdminOption[];
  instructorTeams: readonly {
    name: string;
    instructors: readonly { name: string }[];
  }[];
}) {
  return (
    <AdminActionForm
      action={updateCourseAction}
      submitLabel="공개"
      secondarySubmitLabel="임시저장"
      successMessage="강좌를 저장했습니다."
    >
      {({ fieldErrors }) => (
        <>
          <input type="hidden" name="courseId" value={courseId} />
          <CourseFields
            defaults={defaults}
            campusOptions={campusOptions}
            instructorTeams={instructorTeams}
            fieldErrors={fieldErrors}
          />
        </>
      )}
    </AdminActionForm>
  );
}

/** BZ-001 접수중 / 접수마감 수동 전환. 자동 전환은 없다. (Q-ADM-05) */
export function CourseIntakeForm({
  courseId,
  intakeOpen,
}: {
  courseId: string;
  intakeOpen: boolean;
}) {
  return (
    <AdminInlineForm action={setCourseIntakeAction} submitLabel="변경">
      <input type="hidden" name="courseId" value={courseId} />
      <AdminInlineSelect
        name="intakeOpen"
        label="접수 상태"
        options={INTAKE_OPTIONS}
        defaultValue={intakeOpen ? "true" : "false"}
      />
    </AdminInlineForm>
  );
}

export function CourseDeleteButton({
  courseId,
  title,
  applicationCount,
}: {
  courseId: string;
  title: string;
  applicationCount: number;
}) {
  return (
    <AdminConfirmButton
      action={deleteCourseAction}
      hiddenFields={{ courseId }}
      buttonLabel="삭제"
      dialogTitle="강좌를 삭제하시겠습니까?"
      confirmLabel="삭제하기"
      requiresConfirmation={applicationCount > 0}
      confirmationLabel="신청도 함께 삭제되는 것을 확인했습니다."
      dialogBody={
        <>
          <p>
            <strong className="font-bold text-ink">{title}</strong> 을 지웁니다.
          </p>
          {applicationCount > 0 ? (
            <>
              <p>신청 {applicationCount}건도 함께 삭제됩니다. 되돌릴 수 없습니다.</p>
              <a
                href={`/api/admin/applications/export?kind=course&courseId=${courseId}`}
                className="inline-flex rounded border border-line bg-canvas px-2 py-1 font-bold text-brand hover:bg-line/40"
              >
                먼저 엑셀로 받기
              </a>
            </>
          ) : (
            <p>신청 기록이 없으므로 지울 수 있습니다. 되돌릴 수 없습니다.</p>
          )}
        </>
      }
    />
  );
}
