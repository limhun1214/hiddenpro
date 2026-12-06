import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import BackButton from "@/components/common/BackButton";
import { SITE_URL } from "@/lib/site";
import { toLang } from "@/lib/servicePages";
import {
  NOINDEX_SUPPORT_DOCS,
  SUPPORT_DOC_CANONICAL,
  docDescription,
  getSupportDoc,
  pickContent,
  pickTitle,
} from "@/lib/publicDocs";

export const runtime = "edge";

type PageProps = { params: Promise<{ category: string; slug: string }> };

// 서버에서 본문까지 그려 보낸다 → 검색엔진이 문서 내용을 읽을 수 있다.
// 언어: 쿠키(locale)가 en이면 영어 칸, ko면 한국어 칸 (영어 칸이 비면 기본 본문)
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { category, slug } = await params;
  const doc = await getSupportDoc(category, slug);
  if (!doc) return {};
  const lang = toLang(await getLocale());
  const title = pickTitle(doc, lang);
  const description = docDescription(pickContent(doc, lang), title);
  const key = `${doc.category.slug}/${doc.slug}`;
  const url = `${SITE_URL}${SUPPORT_DOC_CANONICAL[key] ?? `/support/${key}`}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: "HiddenPro",
      url,
      title,
      description,
    },
    ...(NOINDEX_SUPPORT_DOCS.has(key)
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

export default async function SupportPageViewer({ params }: PageProps) {
  const { category, slug } = await params;
  const doc = await getSupportDoc(category, slug);
  if (!doc) notFound();

  const lang = toLang(await getLocale());
  const t = await getTranslations();

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col pb-32 overflow-x-hidden">
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-14 flex justify-between items-center">
          <BackButton
            label={t("common.back")}
            className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 transition-colors active:scale-90"
            iconClassName="text-[#176b57]"
          />
          <h1 className="font-bold text-gray-900">
            {pickTitle(doc.category, lang)}
          </h1>
          <div className="w-10"></div>
        </div>
      </header>
      <main className="flex-1 w-full max-w-3xl mx-auto px-5 pt-8 md:px-8">
        {/* 에디토리얼 헤더 */}
        <div className="mb-10">
          <span className="text-[#176b57] font-bold tracking-widest text-xs uppercase mb-3 block">
            {t("supportPage.eyebrow")}
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight leading-tight mb-3">
            {pickTitle(doc, lang)}
          </h2>
        </div>
        {/* CMS V2 본문 영역: HTML 렌더링 (관리자가 작성한 내용) */}
        <div
          className="
            prose max-w-none
            prose-headings:font-bold prose-headings:text-gray-900
            prose-p:text-gray-500 prose-p:leading-relaxed
            prose-li:text-gray-500 prose-li:my-1
            prose-a:text-[#176b57] prose-a:underline prose-a:underline-offset-2
            prose-strong:text-gray-900
            prose-hr:border-gray-200
            prose-blockquote:border-l-[#a6cfba] prose-blockquote:text-gray-500
            prose-code:text-[#176b57] prose-code:bg-gray-100
            whitespace-pre-wrap break-keep
          "
          dangerouslySetInnerHTML={{ __html: pickContent(doc, lang) }}
        />
      </main>
    </div>
  );
}
