import { describe, expect, it } from "vitest";
import { compareGradeTitles } from "@/lib/view-models";

describe("학년 묶음 정렬(compareGradeTitles)", () => {
  it("초등 → 중등, 숫자 오름차순, 같은 숫자면 예비가 먼저 오도록 정렬한다", () => {
    const input = ["중1", "예비초6", "초6", "예비초", "초5", "예비중1", "예비초5"];
    expect([...input].sort(compareGradeTitles)).toEqual([
      "예비초",
      "예비초5",
      "초5",
      "예비초6",
      "초6",
      "예비중1",
      "중1",
    ]);
  });

  it("풀어 쓴 이름과 띄어쓰기도 같은 규칙으로 읽는다", () => {
    const input = ["중학교 1학년", "초등학교 4학년", "예비 초 6"];
    expect([...input].sort(compareGradeTitles)).toEqual([
      "초등학교 4학년",
      "예비 초 6",
      "중학교 1학년",
    ]);
  });

  it("규칙으로 읽을 수 없는 이름은 맨 뒤에 원래 순서대로 남긴다", () => {
    const input = ["논술 특강", "초5", "학년 구분 없음", "초6"];
    expect([...input].sort(compareGradeTitles)).toEqual([
      "초5",
      "초6",
      "논술 특강",
      "학년 구분 없음",
    ]);
  });
});
