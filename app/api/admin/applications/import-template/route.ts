import { requireAdmin } from "@/server/auth";
import { applicationImportTemplate } from "@/server/services/application-import";
import { errorResponse } from "@/server/http";

export async function GET(request: Request): Promise<Response> {
  try { await requireAdmin(request); const kind = new URL(request.url).searchParams.get("kind"); if (kind !== "course" && kind !== "event") return new Response("Bad Request", { status: 400 }); const bytes = applicationImportTemplate(kind); return new Response(bytes, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${kind}-import-template.xlsx"`, "Cache-Control": "no-store" } }); } catch (error) { return errorResponse(error); }
}
