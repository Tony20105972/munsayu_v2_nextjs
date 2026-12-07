import { expect, test } from "@playwright/test";
import { loginAsAdmin, submitUntilTextVisible, unique } from "./helpers";

test.describe("P8 공개 화면 정렬과 임시저장", () => {
  test("PG-005/006 강사 카드는 팀별 저장 순서로 보인다", async ({ page }) => {
    await page.goto("/sub/abouttch1");
    await expect(page.locator("main h3")).toHaveText([
      "가상강사A",
      "가상강사B",
    ]);

    await page.goto("/sub/abouttch2");
    await expect(page.locator("main h3")).toHaveText([
      "가상강사C",
      "가상강사A",
    ]);
  });

  test("AD-007 임시저장 강좌는 숨기고 공개 저장하면 시간표에 보인다", async ({ page }) => {
    const title = unique("임시강좌-");
    await loginAsAdmin(page);
    await page.goto("/admin/courses");
    const form = page.locator("section", { hasText: "강좌 추가" }).locator("form");
    await form.getByLabel("지점").selectOption({ label: "대치본원" });
    await form.getByLabel("강좌 제목").fill(title);

    await submitUntilTextVisible(
      page,
      "임시저장",
      "임시저장했습니다. 공개 화면에는 보이지 않습니다.",
    );
    await page.goto("/sub/schedule.n");
    await expect(page.getByText(title)).toHaveCount(0);

    await page.goto("/admin/courses");
    const row = page.getByRole("row").filter({ hasText: title });
    await row.getByText("수정").click();
    await submitUntilTextVisible(page, "공개", "강좌를 저장했습니다.");
    await page.goto("/sub/schedule.n");
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  });

  test("AD-003 임시저장 설명회는 숨기고 공개 저장하면 목록에 보인다", async ({ page }) => {
    const title = unique("임시설명회-");
    await loginAsAdmin(page);
    await page.goto("/admin/events");
    const form = page.locator("section", { hasText: "설명회 추가" }).locator("form");
    await form.getByLabel("설명회 제목").fill(title);
    await form.getByLabel("관리 코드").fill(unique("DRAFT-"));
    await form.getByLabel("개최 일시").fill("2027-06-01T10:00");
    await form.getByLabel("지점").selectOption({ label: "대치본원" });

    await submitUntilTextVisible(
      page,
      "임시저장",
      "임시저장했습니다. 공개 화면에는 보이지 않습니다.",
    );
    await page.goto("/sub/Presentation");
    await expect(page.getByText(title)).toHaveCount(0);

    await page.goto("/admin/events");
    const row = page.getByRole("row").filter({ hasText: title });
    await row.getByRole("link", { name: "수정·집계" }).click();
    await submitUntilTextVisible(page, "공개", "설명회를 저장했습니다.");
    await page.goto("/sub/Presentation");
    await expect(page.getByText(title)).toBeVisible();
  });
});
