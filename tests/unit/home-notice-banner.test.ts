import { beforeEach, describe, expect, it, vi } from "vitest";

const mocked = vi.hoisted(() => ({
  listNotices: vi.fn(),
}));
vi.mock("@/server/services/notices", () => ({ listNotices: mocked.listNotices }));

import { HOME_NOTICE_BANNER_SIZE, loadHomeNotices } from "@/lib/data/public-content";

describe("loadHomeNotices", () => {
  beforeEach(() => vi.clearAllMocks());

  it("고정 글을 먼저, 최신 글을 그 다음으로 지정한 건수만큼 요청한다", async () => {
    const items = [
      { id: "1", title: "고정 공지", isPinned: true, publishedAt: null, legacyWrId: null },
    ];
    mocked.listNotices.mockResolvedValue({ items, total: 1, page: 1, pageSize: HOME_NOTICE_BANNER_SIZE });

    const result = await loadHomeNotices();

    expect(mocked.listNotices).toHaveBeenCalledWith({ pageSize: HOME_NOTICE_BANNER_SIZE });
    expect(result).toEqual(items);
  });

  it("공지가 없으면 빈 목록을 돌려준다", async () => {
    mocked.listNotices.mockResolvedValue({ items: [], total: 0, page: 1, pageSize: HOME_NOTICE_BANNER_SIZE });

    const result = await loadHomeNotices();

    expect(result).toEqual([]);
  });

  it("DB 조회가 실패하면 빈 목록을 돌려준다", async () => {
    mocked.listNotices.mockRejectedValue(new Error("db down"));
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await loadHomeNotices();

    expect(result).toEqual([]);
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      "home_notice_load_failed",
      expect.objectContaining({ name: "Error" }),
    );

    consoleErrorSpy.mockRestore();
  });
});
