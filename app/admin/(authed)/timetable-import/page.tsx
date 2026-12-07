/** 임시: 시간표 엑셀 가져오기 — 정식 시간표 관리가 생기면 지운다 */
import { TimetableImport } from "@/components/admin/timetable-import";
import { AdminPageHeading } from "@/components/admin/ui";

export default function TimetableImportPage() {
  return (
    <>
      <AdminPageHeading
        featureId="임시 기능"
        title="시간표 엑셀로 한 번에 바꾸기"
        description="엑셀 파일을 먼저 확인한 뒤 시간표에 반영합니다."
      />
      <TimetableImport />
    </>
  );
}
