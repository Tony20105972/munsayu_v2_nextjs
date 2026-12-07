import { describe, expect, it } from "vitest";
import { courseUpsertSchema, eventUpsertSchema, instructorUpsertSchema } from "@/lib/contracts/admin";

describe("P8 parity field contracts", () => {
  it("rejects a course end date before its start date", () => {
    const result = courseUpsertSchema.safeParse({ campusId: "clxxxxxxxxxxxxxxxxxxxxxxx", title: "윈터캠프", startDate: "2027-01-05T00:00:00+09:00", endDate: "2027-01-04T00:00:00+09:00" });
    expect(result.success).toBe(false);
  });

  it("limits the new display fields", () => {
    expect(instructorUpsertSchema.safeParse({ name: "가상 강사", profileCode: "teacher", position: "가".repeat(41) }).success).toBe(false);
    expect(eventUpsertSchema.safeParse({ campusId: null, managementCode: "E-1", title: "설명회", startsAt: new Date(), statusOptionId: "clxxxxxxxxxxxxxxxxxxxxxxx", detailBody: "가".repeat(5001) }).success).toBe(false);
  });
});
