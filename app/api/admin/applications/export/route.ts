import { applicationExportSchema } from "@/lib/contracts";
import { requireAdmin } from "@/server/auth";
import { exportApplicationsXlsx } from "@/server/services/applications-admin";
import { errorResponse, parseSearchParams } from "@/server/http";

/** AD-013 현재 필터 결과 전체 엑셀 내보내기. 감사기록을 남긴다. (ASM-006) */
export async function GET(request: Request): Promise<Response> {
  try {
    const admin = await requireAdmin(request);
    const filter = parseSearchParams(request, applicationExportSchema);
    const result = await exportApplicationsXlsx(admin.id, filter);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
    const prefix = filter.kind === "course" ? "강좌신청" : "설명회신청";
    return new Response(result.bytes, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="applications-${today}.xlsx"; filename*=UTF-8''${encodeURIComponent(`${prefix}_${today}.xlsx`)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
