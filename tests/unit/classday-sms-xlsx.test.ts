import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import {
  buildClassdaySmsXlsx,
  CLASSDAY_SMS_MAX_VARS,
  CLASSDAY_SMS_SHEET_NAME,
} from "@/server/lib/classday-sms-xlsx";

/**
 * 관리자 엑셀 내보내기를 클래스데이 「문자관리 수신자」 업로드 양식에 맞춘다.
 * 시트 이름·안내문 병합·머리글 순서·전화번호 텍스트 보존·빈 칸 처리·변수 상한을 고정한다.
 */

function readBack(bytes: ArrayBuffer) {
  const book = XLSX.read(bytes, { type: "array", cellNF: true });
  const sheetName = book.SheetNames[0];
  const sheet = book.Sheets[sheetName];
  return { book, sheetName, sheet };
}

describe("buildClassdaySmsXlsx", () => {
  it("시트 이름이 SMS수신자다", () => {
    const bytes = buildClassdaySmsXlsx({ rows: [], varNames: [] });
    const { sheetName } = readBack(bytes);
    expect(sheetName).toBe(CLASSDAY_SMS_SHEET_NAME);
  });

  it("1~3행은 A:Q로 병합된다", () => {
    const bytes = buildClassdaySmsXlsx({ rows: [], varNames: ["학부모명"] });
    const { sheet } = readBack(bytes);
    const merges = sheet["!merges"] ?? [];
    expect(merges).toHaveLength(3);
    for (const rowIndex of [0, 1, 2]) {
      const merge = merges.find((m) => m.s.r === rowIndex);
      expect(merge).toBeDefined();
      expect(merge?.s.c).toBe(0); // A
      expect(merge?.e.c).toBe(16); // Q
      expect(merge?.e.r).toBe(rowIndex);
    }
  });

  it("4행 머리글은 이름·전화번호 다음에 변수 이름 순서다", () => {
    const bytes = buildClassdaySmsXlsx({
      rows: [],
      varNames: ["학부모명", "학교", "학년"],
    });
    const { sheet } = readBack(bytes);
    const aoa = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];
    expect(aoa[3]).toEqual(["이름", "전화번호", "학부모명", "학교", "학년"]);
  });

  it("전화번호는 텍스트 형식(@)으로 남아 앞자리 0이 사라지지 않는다", () => {
    const bytes = buildClassdaySmsXlsx({
      rows: [{ name: "김문사", phone: "010-1234-5678", vars: {} }],
      varNames: [],
    });
    const { sheet } = readBack(bytes);
    const cell = sheet["B5"];
    expect(cell).toBeDefined();
    expect(cell.t).toBe("s");
    expect(cell.z).toBe("@");
    expect(cell.v).toBe("010-1234-5678");
  });

  it("빈 학부모명·학교 칸은 빈 문자열로 들어간다", () => {
    const bytes = buildClassdaySmsXlsx({
      rows: [
        {
          name: "김문사",
          phone: "010-1234-5678",
          vars: { 학부모명: "", 학교: "", 학년: "5학년" },
        },
      ],
      varNames: ["학부모명", "학교", "학년"],
    });
    const { sheet } = readBack(bytes);
    const aoa = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" }) as unknown[][];
    expect((aoa[4] as unknown[]).slice(0, 5)).toEqual(["김문사", "010-1234-5678", "", "", "5학년"]);
  });

  it("변수는 최대 15개까지만 허용한다", () => {
    const fifteen = Array.from({ length: CLASSDAY_SMS_MAX_VARS }, (_, i) => `변수${i + 1}`);
    expect(() => buildClassdaySmsXlsx({ rows: [], varNames: fifteen })).not.toThrow();

    const sixteen = Array.from({ length: CLASSDAY_SMS_MAX_VARS + 1 }, (_, i) => `변수${i + 1}`);
    expect(() => buildClassdaySmsXlsx({ rows: [], varNames: sixteen })).toThrow();
  });
});
