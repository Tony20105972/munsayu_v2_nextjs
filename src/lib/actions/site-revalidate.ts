"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/action-result";
import { success, toFailure } from "@/lib/actions/internal";
import { requireAdminFromCookies } from "@/server/auth/server-component-session";

/** 관리자 첫 화면의 "홈페이지 즉시 반영" 버튼. 공개 화면 전체를 다시 그리게 한다. */
export async function revalidateHomepageAction(): Promise<ActionResult> {
  try {
    await requireAdminFromCookies();
    revalidatePath("/", "layout");
    return success();
  } catch (error) {
    return toFailure(error);
  }
}
