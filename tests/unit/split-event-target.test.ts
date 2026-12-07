import { describe, expect, it } from "vitest";
import { splitEventTarget } from "@/lib/view-models";

describe("설명회 대상 학년", () => {
  it("첫 줄의 대상 학년만 분리한다", () => {
    expect(splitEventTarget("대상： 초5 · 초6 / 중1\n안내 내용")).toEqual({ grades: ["초5", "초6", "중1"], body: "안내 내용" });
  });
  it("예비 학년 표기는 같은 학년으로 맞춘다", () => {
    expect(splitEventTarget("대상: 예비초6, 예비중1\n안내 내용")).toEqual({ grades: ["초6", "중1"], body: "안내 내용" });
  });
  it("띄어쓰기가 있어도 같은 학년으로 맞춘다", () => {
    expect(splitEventTarget("대상: 예비 초 6, 예비 중 1\n안내 내용")).toEqual({ grades: ["초6", "중1"], body: "안내 내용" });
  });
  it("거를 수 없는 학년은 무시한다", () => {
    expect(splitEventTarget("대상: 예비초, 초1, 초6\n안내 내용")).toEqual({ grades: ["초6"], body: "안내 내용" });
  });
  it("대상 줄이 없으면 원문을 유지한다", () => {
    expect(splitEventTarget("안내\n대상: 초1")).toEqual({ grades: [], body: "안내\n대상: 초1" });
    expect(splitEventTarget(null)).toEqual({ grades: [], body: null });
  });
});
