import { smsSubscriptionExportSchema } from "@/lib/contracts";
import { requireAdmin } from "@/server/auth";
import { exportSmsSubscriptionsXlsx } from "@/server/services/sms-subscriptions";
import { errorResponse, parseSearchParams } from "@/server/http";

/** AD-013 설명회 알림 신청 엑셀 — 클래스데이 「문자관리 수신자」 업로드 양식. */
export async function GET(request: Request): Promise<Response> {
  try {
    const admin = await requireAdmin(request);
    const filter = parseSearchParams(request, smsSubscriptionExportSchema);
    const result = await exportSmsSubscriptionsXlsx(admin.id, filter);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
    return new Response(result.bytes, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="sms-subscriptions-${today}.xlsx"; filename*=UTF-8''${encodeURIComponent(`문자알림신청_${today}.xlsx`)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
