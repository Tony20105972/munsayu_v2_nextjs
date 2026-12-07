/** 임시: 시간표 엑셀 가져오기 — 정식 시간표 관리가 생기면 지운다 */
import { requireAdmin } from "@/server/auth";
import { errorResponse } from "@/server/http";
import { timetableBackup } from "@/server/services/timetable-import";

export async function GET(request: Request) {
  try {
    await requireAdmin(request);
    const bytes = await timetableBackup();
    return new Response(bytes, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="timetable-backup.xlsx"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
