"use client";

import { useState } from "react";
import { uploadImageToLibrary } from "@/components/admin/media-upload";
import { MEDIA_FILE_INPUT_ACCEPT } from "@/lib/contracts";

import {
  AdminFieldGrid,
  AdminInlineNumber,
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
import type { MediaChoice } from "@/components/admin/media-panels";
import {
  createInstructorAction,
  createTeamAction,
  deleteInstructorAction,
  removeTeamMembershipAction,
  setTeamMembershipAction,
  updateInstructorAction,
} from "@/lib/actions/admin";

/** AD-006 강사 관리 화면의 입력 부분. */

const BIO_HINT = "한 줄에 한 항목씩 적으면 공개 화면에서 목록으로 보입니다.";

export function InstructorPhotoField({ choices, initialId, name = "photoMediaId", label = "강사 사진", hint }: { choices: readonly MediaChoice[]; initialId?: string | null; name?: string; label?: string; hint?: string }) {
  const [selected, setSelected] = useState(initialId ?? "");
  const [uploaded, setUploaded] = useState<MediaChoice[]>([]);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const allChoices = [...uploaded, ...choices];
  const photo = allChoices.find((choice) => choice.id === selected);
  async function upload(file: File | undefined) {
    if (!file) return;
    setPending(true);
    setMessage("");
    try {
      const result = await uploadImageToLibrary(file, "강사 사진");
      if (!result.ok) { setMessage(result.message); return; }
      setUploaded((previous) => [{ ...result.data, replaceRecommended: false }, ...previous]);
      setSelected(result.data.id);
      setMessage("사진을 올렸습니다.");
    } catch { setMessage("사진을 올리지 못했습니다. 다시 시도해 주세요."); }
    finally { setPending(false); }
  }
  return <div className="space-y-2 sm:col-span-2">
    <span className="block font-bold">{label}</span>{hint ? <p className="text-sm text-muted">{hint}</p> : null}
    <div className="rounded-md border border-dashed border-line p-4" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); void upload(event.dataTransfer.files[0]); }}>
      <p>사진을 끌어다 놓거나 파일을 선택하세요.</p>
      <input type="file" accept={MEDIA_FILE_INPUT_ACCEPT} disabled={pending} onChange={(event) => void upload(event.target.files?.[0])} className="mt-2 min-h-11 w-full" />
      {photo ? <img src={photo.url} alt={photo.alt} className="mt-2 h-32 w-24 object-cover" /> : null}
      <p role="status">{pending ? "사진을 올리는 중입니다." : message}</p>
    </div>
    <label className="block">보관함에서 고르기 <select name={name} value={selected} onChange={(event) => setSelected(event.target.value)} className="ml-2 min-h-11 rounded-md border border-line"><option value="">사진 없음(기본 이미지)</option>{allChoices.map((choice) => <option key={choice.id} value={choice.id}>{choice.filename}</option>)}</select></label>
  </div>;
}

export function InstructorCreateForm({
  photoChoices,
}: {
  photoChoices: readonly MediaChoice[];
}) {
  return (
    <AdminActionForm
      action={createInstructorAction}
      submitLabel="강사 추가"
      successMessage="강사를 추가했습니다. 소속 팀은 아래에서 지정합니다."
      resetOnSuccess
    >
      {({ fieldErrors }) => (
        <AdminFieldGrid>
          <AdminTextField
            name="name"
            label="성명"
            autoComplete="off"
            required
            errors={fieldErrors.name}
          />
          <AdminTextField
            name="profileCode"
            label="강사 고유 코드"
            hint="같은 코드는 쓸 수 없습니다. 예) tch-a"
            autoComplete="off"
            required
            errors={fieldErrors.profileCode}
          />
          <AdminTextField name="position" label="직책" autoComplete="off" errors={fieldErrors.position} />
          <InstructorPhotoField choices={photoChoices} />
          <div className="sm:col-span-2 lg:col-span-3">
            <AdminTextArea
              name="bio"
              label="직책 및 주요 약력"
              hint={BIO_HINT}
              errors={fieldErrors.bio}
            />
          </div>
        </AdminFieldGrid>
      )}
    </AdminActionForm>
  );
}

export function InstructorEditForm({
  instructorId,
  name,
  profileCode,
  bio,
  position,
  photoMediaId,
  photoChoices,
}: {
  instructorId: string;
  name: string;
  profileCode: string;
  bio: string | null;
  position: string | null;
  photoMediaId: string | null;
  photoChoices: readonly MediaChoice[];
}) {
  return (
    <AdminActionForm
      action={updateInstructorAction}
      submitLabel="강사 저장"
      successMessage="강사 정보를 저장했습니다."
    >
      {({ fieldErrors }) => (
        <>
          <input type="hidden" name="instructorId" value={instructorId} />
          <AdminFieldGrid>
            <AdminTextField
              name="name"
              label="성명"
              defaultValue={name}
              autoComplete="off"
              required
              errors={fieldErrors.name}
            />
            <AdminTextField
              name="profileCode"
              label="강사 고유 코드"
              defaultValue={profileCode}
              autoComplete="off"
              required
              errors={fieldErrors.profileCode}
            />
          <AdminTextField name="position" label="직책" defaultValue={position ?? ""} autoComplete="off" errors={fieldErrors.position} />
            <InstructorPhotoField choices={photoChoices} initialId={photoMediaId} />
            <div className="sm:col-span-2 lg:col-span-3">
              <AdminTextArea
                name="bio"
                label="직책 및 주요 약력"
                hint={BIO_HINT}
                defaultValue={bio ?? ""}
                errors={fieldErrors.bio}
              />
            </div>
          </AdminFieldGrid>
        </>
      )}
    </AdminActionForm>
  );
}

export function InstructorDeleteButton({
  instructorId,
  name,
}: {
  instructorId: string;
  name: string;
}) {
  return (
    <AdminConfirmButton
      action={deleteInstructorAction}
      hiddenFields={{ instructorId }}
      buttonLabel="강사 삭제"
      dialogTitle="강사를 삭제하시겠습니까?"
      confirmLabel="삭제하기"
      dialogBody={
        <>
          <p>
            <strong className="font-bold text-ink">{name}</strong> 강사와 그 팀 소속을
            모두 지웁니다.
          </p>
          <p>공개 강사진 화면에서도 바로 사라집니다. 되돌릴 수 없습니다.</p>
        </>
      }
    />
  );
}

export function TeamCreateForm() {
  return (
    <AdminActionForm
      action={createTeamAction}
      submitLabel="팀 추가"
      successMessage="팀을 추가했습니다."
      resetOnSuccess
    >
      {({ fieldErrors }) => (
        <AdminFieldGrid>
          <AdminTextField
            name="name"
            label="팀 이름"
            hint="예) 대치팀, 분당팀, 동탄팀, 컨설팅팀"
            autoComplete="off"
            required
            errors={fieldErrors.name}
          />
        </AdminFieldGrid>
      )}
    </AdminActionForm>
  );
}

/**
 * 소속 추가·순서 변경. 같은 강사를 여러 팀에 넣을 수 있고 팀마다 순서를 따로 둔다.
 * 이미 있는 (강사, 팀) 짝에 다시 저장하면 노출 순서만 바뀐다. (ASM-003)
 */
export function TeamMembershipForm({
  instructorOptions,
  teamOptions,
}: {
  instructorOptions: readonly AdminOption[];
  teamOptions: readonly AdminOption[];
}) {
  return (
    <AdminActionForm
      action={setTeamMembershipAction}
      submitLabel="소속 저장"
      successMessage="소속과 노출 순서를 저장했습니다."
    >
      {({ fieldErrors }) => (
        <AdminFieldGrid>
          <AdminSelectField
            name="instructorId"
            label="강사"
            options={instructorOptions}
            placeholder="강사 선택"
            required
            errors={fieldErrors.instructorId}
          />
          <AdminSelectField
            name="teamId"
            label="팀"
            options={teamOptions}
            placeholder="팀 선택"
            required
            errors={fieldErrors.teamId}
          />
          <AdminTextField
            name="displayOrder"
            label="이 팀에서의 노출 순서"
            type="number"
            min={0}
            max={999}
            defaultValue="0"
            hint="숫자가 작을수록 먼저 보입니다. 팀마다 따로 둡니다."
            errors={fieldErrors.displayOrder}
          />
        </AdminFieldGrid>
      )}
    </AdminActionForm>
  );
}

/** 한 줄에서 팀별 노출 순서만 고친다. */
export function MembershipOrderForm({
  instructorId,
  teamId,
  displayOrder,
}: {
  instructorId: string;
  teamId: string;
  displayOrder: number;
}) {
  return (
    <AdminInlineForm action={setTeamMembershipAction} submitLabel="순서 저장">
      <input type="hidden" name="instructorId" value={instructorId} />
      <input type="hidden" name="teamId" value={teamId} />
      <AdminInlineNumber
        name="displayOrder"
        label="노출 순서"
        defaultValue={displayOrder}
      />
    </AdminInlineForm>
  );
}

export function MembershipRemoveButton({
  instructorId,
  teamId,
  instructorName,
  teamName,
}: {
  instructorId: string;
  teamId: string;
  instructorName: string;
  teamName: string;
}) {
  return (
    <AdminConfirmButton
      action={removeTeamMembershipAction}
      hiddenFields={{ instructorId, teamId }}
      buttonLabel="소속 해제"
      dialogTitle="팀 소속을 해제하시겠습니까?"
      confirmLabel="해제하기"
      tone="normal"
      dialogBody={
        <>
          <p>
            <strong className="font-bold text-ink">{instructorName}</strong> 를{" "}
            <strong className="font-bold text-ink">{teamName}</strong> 에서 뺍니다.
          </p>
          <p>강사 자체는 지워지지 않습니다. 다른 팀 소속은 그대로 남습니다.</p>
        </>
      }
    />
  );
}
