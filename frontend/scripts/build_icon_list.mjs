// Material Symbols 아이콘 글꼴을 "실제로 쓰는 아이콘만" 받도록 목록을 만든다.
// 전체 글꼴은 약 1.1MB, 사용 아이콘만 받으면 수십 KB다 (모바일 첫 화면 속도).
//
// 사용법: node scripts/build_icon_list.mjs   (npm run build 전에 prebuild로 자동 실행)
// 결과: src/lib/iconNames.ts  — layout.tsx가 Google Fonts 주소의 icon_names에 사용
//
// 규칙: 소스(.ts/.tsx)의 문자열 리터럴과 JSX 텍스트 중 공식 아이콘 이름과 일치하는 것만 모은다.
// 아이콘 이름을 문자열 조합(`${a}_b`)으로 만들면 잡히지 않으므로 항상 전체 이름을 그대로 쓴다.
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "src");
const officialNames = new Set(
  (
    await readFile(
      path.join(root, "scripts", "material-symbols-names.txt"),
      "utf8",
    )
  )
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean),
);

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (/\.(tsx?|jsx?)$/.test(entry.name) && entry.name !== "iconNames.ts")
      yield full;
  }
}

const literal = /["'`]([a-z][a-z0-9_]{1,40})["'`]/g;
const jsxText = />\s*([a-z][a-z0-9_]{1,40})\s*</g;
const used = new Set();
for await (const file of walk(srcDir)) {
  const text = await readFile(file, "utf8");
  for (const re of [literal, jsxText]) {
    for (const match of text.matchAll(re)) {
      if (officialNames.has(match[1])) used.add(match[1]);
    }
  }
}

const names = [...used].sort();
const out = `// 자동 생성 파일 — 직접 고치지 말고 \`node scripts/build_icon_list.mjs\`를 실행한다.
// Google Fonts는 icon_names가 알파벳순이어야 한다.
export const MATERIAL_SYMBOL_NAMES = ${JSON.stringify(names.join(","))};
`;
await writeFile(path.join(srcDir, "lib", "iconNames.ts"), out, "utf8");
console.log(`icon names: ${names.length}`);
