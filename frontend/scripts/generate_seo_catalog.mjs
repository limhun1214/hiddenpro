/**
 * 검색용 서비스 목록과 sitemap.xml 생성기
 *
 * 실행: (frontend 폴더에서) node scripts/generate_seo_catalog.mjs
 *
 * 1) Supabase `categories`의 활성 서비스를 공개(anon) 키로 읽어
 *    `src/lib/serviceCatalog.ts`를 만든다. (공개 화면이 이미 읽는 데이터, 쓰기 없음)
 * 2) `src/lib/servicePages.ts`의 소개 페이지 slug로 `public/sitemap.xml`을 만든다.
 * 3) 소개 페이지가 가리키는 서비스(nameEn)가 비활성·이름 변경으로 사라졌으면 중단한다.
 *
 * 관리자 화면에서 서비스를 추가·수정·비활성화한 뒤, 또는 소개 페이지를 추가한 뒤 다시 실행한다.
 * service role 키는 쓰지 않는다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SITE_URL = "https://hidden-pro.com";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** sitemap에 넣을 고정 공개 경로 (로그인 전용 화면은 넣지 않는다) */
const STATIC_PATHS = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/services", priority: "0.9", changefreq: "weekly" },
  { path: "/request", priority: "0.8", changefreq: "monthly" },
  { path: "/support/business-info", priority: "0.3", changefreq: "yearly" },
  { path: "/legal/TERMS", priority: "0.2", changefreq: "yearly" },
  { path: "/legal/PRIVACY", priority: "0.2", changefreq: "yearly" },
  // 고객지원 문서 (2026-12-06 영어 본문·서버 렌더). 한 줄짜리(trust, verification)와 회사 소개는 넣지 않는다
  { path: "/support/customer/refund", priority: "0.4", changefreq: "monthly" },
  { path: "/support/faq/general", priority: "0.5", changefreq: "monthly" },
  { path: "/support/customer/guide", priority: "0.5", changefreq: "monthly" },
  { path: "/support/pro/guide", priority: "0.5", changefreq: "monthly" },
];

function readPublicEnv() {
  const env = {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
  if (env.url && env.key) return env;
  // .env.local에서 공개 값 두 줄만 읽는다 (다른 비밀 값은 읽지 않음)
  const text = readFileSync(join(ROOT, ".env.local"), "utf8");
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(
      /^(NEXT_PUBLIC_SUPABASE_URL|NEXT_PUBLIC_SUPABASE_ANON_KEY)=(.*)$/,
    );
    if (!match) continue;
    const value = match[2].trim().replace(/^["']|["']$/g, "");
    if (match[1] === "NEXT_PUBLIC_SUPABASE_URL") env.url ??= value;
    else env.key ??= value;
  }
  if (!env.url || !env.key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL / ANON_KEY를 찾지 못했습니다.");
  }
  return env;
}

async function fetchCategories() {
  const { url, key } = readPublicEnv();
  const query =
    "select=name,name_en,depth1,depth1_en,depth2,depth2_en,sort_order" +
    "&is_active=eq.true&order=sort_order.asc";
  const response = await fetch(`${url}/rest/v1/categories?${query}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (!response.ok) {
    throw new Error(`categories 조회 실패: HTTP ${response.status}`);
  }
  const rows = await response.json();
  return rows.filter((row) => row.name && row.depth1 && row.depth2);
}

function buildGroups(rows) {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row.depth1)) {
      groups.set(row.depth1, {
        depth1: row.depth1,
        depth1En: row.depth1_en || row.depth1,
        services: [],
      });
    }
    groups.get(row.depth1).services.push({
      name: row.name,
      nameEn: row.name_en || row.name,
      depth2: row.depth2,
      depth2En: row.depth2_en || row.depth2,
    });
  }
  return [...groups.values()];
}

function writeCatalog(groups, generatedOn) {
  const body = `/**
 * 자동 생성 파일 — 직접 고치지 말 것.
 * 생성: node scripts/generate_seo_catalog.mjs (${generatedOn}, 활성 서비스 기준)
 * 서비스 전체 목록(/services)과 요청서 미리 채우기 링크에 쓴다.
 */

export interface CatalogService {
  /** categories.name — 요청서 serviceType 파라미터 */
  name: string;
  nameEn: string;
  /** categories.depth2 — 요청서 depth2 파라미터 */
  depth2: string;
  depth2En: string;
}

export interface CatalogGroup {
  /** categories.depth1 — 요청서 categoryId 파라미터 */
  depth1: string;
  depth1En: string;
  services: CatalogService[];
}

export const SERVICE_CATALOG_GENERATED_ON = "${generatedOn}";

export const SERVICE_CATALOG: CatalogGroup[] = ${JSON.stringify(groups, null, 2)};
`;
  writeFileSync(join(ROOT, "src/lib/serviceCatalog.ts"), body, "utf8");
}

function readPageEntries() {
  const source = readFileSync(join(ROOT, "src/lib/servicePages.ts"), "utf8");
  const entries = [];
  const pattern = /slug:\s*"([a-z0-9-]+)",\s*nameEn:\s*"([^"]+)"/g;
  for (const match of source.matchAll(pattern)) {
    entries.push({ slug: match[1], nameEn: match[2] });
  }
  if (entries.length === 0) {
    throw new Error("servicePages.ts에서 slug/nameEn을 찾지 못했습니다.");
  }
  return entries;
}

function writeSitemap(entries, generatedOn) {
  const urls = [
    ...STATIC_PATHS,
    ...entries.map((entry) => ({
      path: `/services/${entry.slug}`,
      priority: "0.8",
      changefreq: "monthly",
    })),
  ];
  const items = urls
    .map(
      (url) => `  <url>
    <loc>${SITE_URL}${url.path}</loc>
    <lastmod>${generatedOn}</lastmod>
    <changefreq>${url.changefreq}</changefreq>
    <priority>${url.priority}</priority>
  </url>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items}
</urlset>
`;
  writeFileSync(join(ROOT, "public/sitemap.xml"), xml, "utf8");
  return urls.length;
}

async function main() {
  // 서비스 하루 기준 시간대(Asia/Manila)의 날짜, YYYY-MM-DD
  const generatedOn = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
  }).format(new Date());
  const rows = await fetchCategories();
  const groups = buildGroups(rows);

  const entries = readPageEntries();
  const activeNames = new Set(rows.map((row) => row.name_en || row.name));
  const missing = entries.filter((entry) => !activeNames.has(entry.nameEn));
  if (missing.length > 0) {
    throw new Error(
      "소개 페이지가 가리키는 서비스가 활성 목록에 없습니다: " +
        missing.map((entry) => `${entry.slug}(${entry.nameEn})`).join(", "),
    );
  }

  writeCatalog(groups, generatedOn);
  const count = writeSitemap(entries, generatedOn);
  console.log(
    `서비스 ${rows.length}개(${groups.length}개 분야), 소개 페이지 ${entries.length}개, sitemap URL ${count}개 생성`,
  );
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
