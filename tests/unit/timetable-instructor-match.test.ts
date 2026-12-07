import { describe, expect, it } from "vitest";
import { matchInstructorByOwnerLabel } from "@/lib/view-models";

const instructors = [
  { name: "김문사", photo: null, teams: [{ teamName: "대치팀" }] },
  { name: "이사유", photo: null, teams: [{ teamName: "분당팀" }] },
];

describe("matchInstructorByOwnerLabel", () => {
  it("앞뒤 공백과 선생님·원장님·T 접미사를 떼고 맞춘다", () => {
    expect(matchInstructorByOwnerLabel(" 김문사 선생님 ", instructors)?.name).toBe(
      "김문사",
    );
    expect(matchInstructorByOwnerLabel("이사유 원장님", instructors)?.href).toBe(
      "/sub/abouttch2",
    );
    expect(matchInstructorByOwnerLabel("김문사 T", instructors)?.name).toBe("김문사");
  });

  it("동명이인이면 사진을 임의로 연결하지 않는다", () => {
    expect(
      matchInstructorByOwnerLabel("김문사", [...instructors, { ...instructors[0] }]),
    ).toBeNull();
  });

  it("공개 강사진에 없으면 null이다", () => {
    expect(matchInstructorByOwnerLabel("문해와 사유 연구팀", instructors)).toBeNull();
  });
});
