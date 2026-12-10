import "server-only";
import * as XLSX from "xlsx";

export const CLASSDAY_SMS_SHEET_NAME = "SMS수신자";
export const CLASSDAY_SMS_MAX_VARS = 15;

/** 안내문 병합 범위는 A:Q(0~16열) — 변수 개수와 상관없이 고정이다. */
const GUIDE_LAST_COL = 16;

/**
 * 안내 문구 3행. 클래스데이 실제 업로드 양식 원본(`docs/contracts/classday-sms-template.xlsx`)을
 * 아직 확보하지 못해 **추정 문구**다(CLAUDE.md 2장 등급상 UNKNOWN, 사용자 승인 2026-12-10).
 * 원본 파일을 받으면 이 세 줄만 바꾸면 된다.
 */
const GUIDE_ROWS: readonly string[] = [
  "클래스데이 문자관리 수신자 업로드 양식입니다. 아래 안내를 확인한 뒤 올려 주세요.",
  "A열(이름)·B열(전화번호)은 비워 둘 수 없습니다. 전화번호는 010-1234-5678처럼 하이픈을 넣은 텍스트로 입력하세요(앞자리 0이 사라지지 않도록 텍스트 형식입니다).",
  "C열부터는 문자 내용에 쓰는 치환 변수입니다. 4행 머리글에 변수 이름을 적고 5행부터 값을 넣으세요. 변수는 최대 15개까지 사용할 수 있습니다.",
];

export type ClassdaySmsRow = {
  name: string;
  phone: string;
  vars: Record<string, string>;
};

export type ClassdaySmsXlsxInput = {
  rows: readonly ClassdaySmsRow[];
  varNames: readonly string[];
};

/** 관리자 엑셀 내보내기를 클래스데이 「문자관리 수신자」 업로드 양식에 맞춘 단일 시트로 만든다. */
export function buildClassdaySmsXlsx({ rows, varNames }: ClassdaySmsXlsxInput): ArrayBuffer {
  if (varNames.length > CLASSDAY_SMS_MAX_VARS) {
    throw new Error(`클래스데이 변수는 최대 ${CLASSDAY_SMS_MAX_VARS}개까지만 둘 수 있습니다.`);
  }

  const headerRow = ["이름", "전화번호", ...varNames];
  const dataRows = rows.map((row) => [
    row.name,
    row.phone,
    ...varNames.map((name) => row.vars[name] ?? ""),
  ]);

  const sheet = XLSX.utils.aoa_to_sheet([
    [GUIDE_ROWS[0]],
    [GUIDE_ROWS[1]],
    [GUIDE_ROWS[2]],
    headerRow,
    ...dataRows,
  ]);

  sheet["!merges"] = [0, 1, 2].map((r) => ({
    s: { r, c: 0 },
    e: { r, c: GUIDE_LAST_COL },
  }));

  // A·B열(이름·전화번호)은 텍스트 형식(@) — 전화번호 앞자리 0이 사라지지 않게 한다.
  const headerRowIndex = 3;
  const lastRowIndex = headerRowIndex + dataRows.length;
  for (let r = headerRowIndex; r <= lastRowIndex; r++) {
    for (let c = 0; c < 2; c++) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c })];
      if (cell) {
        cell.t = "s";
        cell.z = "@";
      }
    }
  }

  sheet["!cols"] = [
    { wch: 14 },
    { wch: 16 },
    ...varNames.map((name) => ({ wch: Math.max(10, name.length + 4) })),
  ];

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, CLASSDAY_SMS_SHEET_NAME);
  return XLSX.write(book, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
}
