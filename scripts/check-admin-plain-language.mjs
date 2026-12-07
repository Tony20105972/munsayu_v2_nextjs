#!/usr/bin/env node
/**
 * 관리자 화면 쉬운 말 검사 (docs/admin-redesign.md 「용어표」).
 *
 * admin-redesign.md 가 정한 금지 용어가 **화면에 실제로 보이는 글자**(JSX 텍스트,
 * `placeholder`·`aria-label`·`title`·`alt` 값)에 남아 있는지 기계적으로 찾는다.
 * 코드 식별자(변수명·prop 이름·타입)는 화면에 보이지 않으므로 대상이 아니다 —
 * 예) `instructorProfileId` 라는 변수 이름은 걸리지 않지만 `>ID<` 처럼 화면에 그대로
 * 찍히는 글자는 걸린다.
 *
 * 결과 건수를 그대로 보고한다. 과하게 거르지 않는다 — 의심되면 걸리는 쪽을 택한다.
 *
 * 사용법: node scripts/check-admin-plain-language.mjs
 */

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const TARGET_DIRS = ["app/admin", "src/components/admin"];

/** docs/admin-redesign.md 「용어표」의 "기존 표현" 칸. */
const BANNED_TERMS = [
  "status",
  "slug",
  "\\bid\\b",
  "draft",
  "published",
  "\\bcsv\\b",
  "\\bnull\\b",
  "\\btrue\\b",
  "\\bfalse\\b",
  "feature id",
  "ad-\\d{3}",
  "analytics",
  "\\bmedia\\b",
  "export",
];

const TERM_PATTERN = new RegExp(`\\b(${BANNED_TERMS.join("|")})`, "gi");

/**
 * 화면에 보이는 글자만 본다 — JSX 텍스트와 사용자가 보는 속성값.
 * **한 줄 안에서만** `>글자<` 모양을 찾는다 — 줄을 넘기면 `useState<T>(null)` 같은
 * 제네릭 꺾쇠까지 "JSX 텍스트"로 잘못 묶이기 때문이다. 이 코드베이스는 레이블·문구를
 * 거의 한 줄에 쓰므로 줄 단위로도 실제 누출을 충분히 잡는다.
 */
const JSX_TEXT_PATTERN = />([^<>{}\n]*)</g;
const VISIBLE_ATTR_PATTERN =
  /(placeholder|aria-label|title|alt)\s*=\s*"([^"]*)"/g;

function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stats = statSync(full);
    if (stats.isDirectory()) {
      out.push(...listFiles(full));
    } else if (/\.(tsx|ts)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

/**
 * 통째로 `SCREAMING_SNAKE_CASE` 하나뿐인 글자는 번역할 말이 아니라 그대로 써야 하는
 * 기술 값(환경 변수 키 이름 등)이다 — 쉬운 말로 바꿀 수 없으므로 걸리지 않는다.
 */
function isLiteralTechnicalToken(snippet) {
  return /^[A-Z][A-Z0-9_]*$/.test(snippet.trim());
}

function lineNumberAt(text, index) {
  return text.slice(0, index).split("\n").length;
}

function checkFile(path) {
  const text = readFileSync(path, "utf8");
  const results = [];

  for (const match of text.matchAll(JSX_TEXT_PATTERN)) {
    const snippet = match[1];
    if (!snippet || !snippet.trim()) continue;
    if (isLiteralTechnicalToken(snippet)) continue;
    const termMatches = [...snippet.matchAll(TERM_PATTERN)];
    for (const termMatch of termMatches) {
      results.push({
        line: lineNumberAt(text, match.index),
        kind: "텍스트",
        term: termMatch[0],
        snippet: snippet.trim().slice(0, 80),
      });
    }
  }

  for (const match of text.matchAll(VISIBLE_ATTR_PATTERN)) {
    const [, attr, value] = match;
    // `${...}` 가 들어간 값은 정적 문자열이 아니라 템플릿 리터럴이다 — 실제로
    // 화면에 찍히는 글자가 아니라 변수 이름이 우연히 걸린 것이므로 보지 않는다.
    if (value.includes("${") || isLiteralTechnicalToken(value)) continue;
    const termMatches = [...value.matchAll(TERM_PATTERN)];
    for (const termMatch of termMatches) {
      results.push({
        line: lineNumberAt(text, match.index),
        kind: attr,
        term: termMatch[0],
        snippet: value.trim().slice(0, 80),
      });
    }
  }

  return results;
}

function main() {
  const files = TARGET_DIRS.flatMap((dir) => listFiles(join(ROOT, dir)));
  let total = 0;

  for (const file of files) {
    const hits = checkFile(file);
    if (hits.length === 0) continue;
    const relPath = relative(ROOT, file);
    for (const hit of hits) {
      total += 1;
      console.log(
        `${relPath}:${hit.line} [${hit.kind}] "${hit.term}" — ${hit.snippet}`,
      );
    }
  }

  console.log(`\n검사한 파일 ${files.length}개. 걸린 건수 ${total}건 (목표 0건).`);
  process.exitCode = total === 0 ? 0 : 1;
}

main();
