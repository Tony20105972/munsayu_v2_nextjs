import { describe, expect, test } from "vitest";
import { selectInstructorsByTeamKeyword } from "@/lib/view-models";

const daechiOrder = [
  "김윤환", "김민주", "김보민", "김세현", "김지민", "박선미", "박윤주",
  "석혜선", "신서진", "유 현", "원다현", "정건우", "최은지", "최지나",
];

describe("PG-005 대치팀 강사 카드", () => {
  test("관리자가 저장한 대치팀 14명 순서와 카드 자료를 함께 유지한다", () => {
    const instructors = [...daechiOrder].reverse().map((name, index) => ({
      id: `daechi-${index}`,
      name,
      bio: `${name} 약력`,
      photo: { url: `/test/${index}.jpg`, alt: `${name} 사진` },
      teams: [{ teamId: "daechi", teamName: "대치팀", displayOrder: daechiOrder.indexOf(name) + 1 }],
    }));
    instructors.push({
      id: "both",
      name: "두 팀 강사",
      bio: "두 팀 약력",
      photo: { url: "/test/both.jpg", alt: "두 팀 사진" },
      teams: [
        { teamId: "bundang", teamName: "분당팀", displayOrder: 1 },
        { teamId: "daechi", teamName: "대치팀", displayOrder: 15 },
      ],
    });
    instructors.push({
      id: "bundang-only",
      name: "분당 전용",
      bio: "분당 약력",
      photo: { url: "/test/bundang.jpg", alt: "분당 사진" },
      teams: [{ teamId: "bundang", teamName: "분당팀", displayOrder: 2 }],
    });

    const cards = selectInstructorsByTeamKeyword(instructors, "대치");

    expect(cards.map((card) => card.name)).toEqual([...daechiOrder, "두 팀 강사"]);
    expect(cards[0]).toMatchObject({
      name: "김윤환",
      careers: ["김윤환 약력"],
      photo: { src: "/test/13.jpg", alt: "김윤환 사진" },
    });
    expect(cards.at(-1)).toMatchObject({
      name: "두 팀 강사",
      careers: ["두 팀 약력"],
      photo: { src: "/test/both.jpg", alt: "두 팀 사진" },
    });
  });
});
