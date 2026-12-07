import { redirect } from "next/navigation";

/**
 * 「들어온 신청 확인」이 강좌 신청·설명회 신청으로 나뉘었다(항목 1).
 * 기존 통합 주소는 설명회 신청 화면으로 보낸다.
 */
export default function AdminApplicationsPage() {
  redirect("/admin/applications/event");
}
