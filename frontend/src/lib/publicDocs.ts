import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import type { Lang } from "@/lib/servicePages";

/**
 * 공개 문서(고객지원 문서·약관·사업자 정보) 서버 조회.
 * - 로그인 세션 없이 공개(anon) 키로 읽는다. 브라우저에서 읽던 것과 같은 키·같은 조건(활성 문서)이라
 *   공개 범위는 그대로이고, RLS도 그대로 적용된다.
 * - 언어별 칸: 기본 칸(title/content)은 한국어, `_en` 칸은 영어 (categories의 name/name_en 규칙과 같음).
 *   영어 칸이 아직 비어 있는 문서는 기본 칸을 보여 준다(번역 전 문서도 내용이 보이도록).
 * - 같은 요청 안에서 metadata와 본문이 같은 조회를 두 번 하지 않도록 React cache로 묶는다.
 */
const publicDb = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

type Localized = {
  title: string | null;
  title_en?: string | null;
  content?: string | null;
  content_en?: string | null;
};

export type SupportDoc = Localized & {
  id: number;
  slug: string;
  category: Localized & { slug: string };
};

export type LegalDoc = Localized & {
  id: number;
  document_type: string;
  version: string | null;
  effective_date: string | null;
};

export function pickTitle(row: Localized, lang: Lang): string {
  return (lang === "en" ? row.title_en || row.title : row.title) || "";
}

export function pickContent(row: Localized, lang: Lang): string {
  return (lang === "en" ? row.content_en || row.content : row.content) || "";
}

export const getSupportDoc = cache(
  async (category: string, slug: string): Promise<SupportDoc | null> => {
    const { data } = await publicDb()
      .from("support_pages")
      .select("*, category:support_categories!inner(*)")
      .eq("slug", slug)
      .eq("category.slug", category)
      .eq("is_active", true)
      .maybeSingle();
    return (data as SupportDoc | null) ?? null;
  },
);

export const getLegalDoc = cache(
  async (documentType: string): Promise<LegalDoc | null> => {
    const { data } = await publicDb()
      .from("legal_documents")
      .select("*")
      .eq("document_type", documentType)
      .eq("is_active", true)
      .order("effective_date", { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data as LegalDoc | null) ?? null;
  },
);

export const getBusinessInfoDoc = cache(async (): Promise<Localized | null> => {
  const { data } = await publicDb()
    .from("support_pages")
    .select("*")
    .eq("slug", "business")
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();
  return (data as Localized | null) ?? null;
});

/**
 * 검색 결과 설명문: 본문 앞부분을 글자만 남겨 155자로 자른다.
 * 제목 줄과 "최종 수정일/시행일/적용 법률" 같은 머리 줄은 건너뛴다.
 */
export function docDescription(content: string, title: string): string {
  const skip =
    /^(last updated|effective date|governing law|target|audience|최종|시행일|적용 법률|대상)/i;
  const lines = content
    .replace(/<[^>]+>/g, "\n")
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/[#>*_`|]+/g, " ")
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/^[\s\-–—•\d.)]+/, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(
      (l) =>
        l.length > 1 &&
        !/^-+$/.test(l) &&
        !skip.test(l) &&
        !(title && l.replace(/^\p{Extended_Pictographic}\s*/u, "").includes(title)),
    );
  // "제1장 총칙", "Q1. …" 같은 짧은 머리글보다 본문 문장을 앞세운다 (문장이 없으면 전체 사용)
  const sentences = lines.filter((l) => l.length >= 40);
  const text = (sentences.length ? sentences : lines).join(" ");
  return text.length > 155 ? `${text.slice(0, 152).trimEnd()}…` : text;
}

/** 검색에 내보내지 않을 문서(내용이 한 줄뿐이거나 내부용으로 보이는 문서) */
export const NOINDEX_SUPPORT_DOCS = new Set([
  "intro/company",
  "customer/trust",
  "pro/verification",
]);

/** 같은 내용을 다른 주소에서 보여 주는 문서의 대표 주소 */
export const SUPPORT_DOC_CANONICAL: Record<string, string> = {
  "intro/business": "/support/business-info",
};
