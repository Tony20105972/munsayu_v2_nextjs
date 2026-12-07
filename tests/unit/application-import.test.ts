import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { APPLICATION_IMPORT_MAX_BYTES, applicationImportTemplate, previewApplicationImport } from "@/server/services/application-import";

describe("application import files", () => {
  it("creates a blank course workbook with Korean headers", () => {
    const book = XLSX.read(applicationImportTemplate("course"), { type: "array" });
    expect(XLSX.utils.sheet_to_json<string[]>(book.Sheets[book.SheetNames[0]], { header: 1 })[0]).toEqual(["이름", "연락처", "학교", "과정", "학년"]);
  });

  it("rejects fake files with an unsupported extension before reading data", async () => {
    const file = new File(["not a workbook"], "fixture.txt", { type: "text/plain" });
    await expect(previewApplicationImport(file, "course", "cl1234567890123456789012345")).rejects.toThrow(".xlsx, .csv, .xls");
  });

  it("rejects a fake workbook larger than the import limit", async () => {
    const file = new File([new Uint8Array(APPLICATION_IMPORT_MAX_BYTES + 1)], "fixture.xlsx");
    await expect(previewApplicationImport(file, "event", "cl1234567890123456789012345")).rejects.toThrow("1MB");
  });
});
