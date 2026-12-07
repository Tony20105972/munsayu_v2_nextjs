import { describe, expect, it } from "vitest";
import { splitEventTarget } from "@/lib/view-models";

describe("설명회 대상 학년", () => {
  it("첫 줄의 대상 학년만 분리한다", () => {
    expect(splitEventTarget("대상： 예비초, 초1 · 초6 / 중1\n안내 내용")).toEqual({ grades: ["예비초", "초1", "초6"], body: "안내 내용" });
  });
  it("대상 줄이 없으면 원문을 유지한다", () => {
    expect(splitEventTarget("안내\n대상: 초1")).toEqual({ grades: [], body: "안내\n대상: 초1" });
    expect(splitEventTarget(null)).toEqual({ grades: [], body: null });
  });
});
