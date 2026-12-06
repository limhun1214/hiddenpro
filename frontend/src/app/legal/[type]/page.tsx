import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import BackButton from "@/components/common/BackButton";
import { SITE_URL } from "@/lib/site";
import { toLang } from "@/lib/servicePages";
import {
  docDescription,
  getLegalDoc,
  pickContent,
  pickTitle,
} from "@/lib/publicDocs";

export const runtime = "edge";

type PageProps = { params: Promise<{ type: string }> };

const headerClass =
  "truncate px-2 text-[17px] font-bold text-[#142522]";
const backClass = "ds-icon-btn !text-[#142522]";

// 서버에서 본문까지 그려 보낸다 → 검색엔진이 약관 내용을 읽을 수 있다.
// 언어: 쿠키(locale)가 en이면 영어 칸(title_en/content_en), ko면 기본 칸 (영어 칸이 비면 기본 본문)
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { type } = await params;
  const doc = await getLegalDoc(type.toUpperCase());
  if (!doc) return {};
  const lang = toLang(await getLocale());
  const title = pickTitle(doc, lang);
  const description = docDescription(pickContent(doc, lang), title);
  const url = `${SITE_URL}/legal/${doc.document_type}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: "HiddenPro", url, title, description },
  };
}

export default async function LegalDocumentViewer({ params }: PageProps) {
  const { type } = await params;
  const legalDoc = await getLegalDoc(type.toUpperCase());
  const lang = toLang(await getLocale());
  const t = await getTranslations();

  if (!legalDoc) {
    return (
      <div className="min-h-full bg-white flex flex-col">
        <div className="border-b border-[#eef1ec] bg-white">
          <div className="max-w-3xl mx-auto px-2 h-14 flex justify-between items-center">
            <BackButton label={t("common.back")} className={backClass} />
            <h1 className={headerClass}>{t("legal.notFound")}</h1>
            <div aria-hidden="true" className="w-11"></div>
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#eef1ec] text-[#56665f]">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[32px]"
            >
              description
            </span>
          </div>
          <h2 className="text-xl font-bold text-[#142522] mb-2">
            {t("legal.notFoundDesc")}
          </h2>
          <p className="text-[15px] text-[#56665f] mb-6">
            {t("legal.notFoundSub")}
          </p>
          <Link href="/" className="ds-btn ds-btn--primary">
            {t("common.goToMain")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-white text-[#142522] flex flex-col pb-24 overflow-x-hidden">
      <header className="border-b border-[#eef1ec] bg-white">
        <div className="max-w-3xl mx-auto px-2 h-14 flex justify-between items-center">
          <BackButton label={t("common.back")} className={backClass} />
          <h1 className={headerClass}>
            {legalDoc.document_type === "TERMS"
              ? t("legal.terms")
              : legalDoc.document_type === "REFUND"
                ? t("legal.refund")
                : t("legal.privacy")}
          </h1>
          <div aria-hidden="true" className="w-11"></div>
        </div>
      </header>
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 pt-6 sm:px-8 md:pt-10">
        {/* 에디토리얼 헤더 */}
        <div className="mb-8">
          <span className="text-[#176b57] font-bold text-[13px] mb-2 block">
            {t("legal.eyebrow")}
          </span>
          <div className="flex justify-between items-end gap-4 mb-2">
            <h2 className="text-[26px] md:text-4xl font-extrabold text-[#142522] tracking-[-0.01em] leading-tight">
              {pickTitle(legalDoc, lang)}
            </h2>
            <span className="ds-badge shrink-0 font-mono">
              {legalDoc.version}
            </span>
          </div>
          <p className="text-[13px] text-[#56665f] font-medium flex items-center gap-2">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-base"
            >
              calendar_today
            </span>
            {t("legal.effectiveDate")} {legalDoc.effective_date}
          </p>
        </div>

        <div
          className="
            prose max-w-none
            prose-headings:font-bold prose-headings:text-[#142522]
            prose-p:text-[#2f3f3a] prose-p:leading-relaxed
            prose-li:text-[#2f3f3a] prose-li:my-1
            prose-a:text-[#176b57] prose-a:underline prose-a:underline-offset-2
            prose-strong:text-[#142522]
            prose-hr:border-[#eef1ec]
            prose-blockquote:border-l-[#a6cfba] prose-blockquote:text-[#56665f]
            prose-code:text-[#176b57] prose-code:bg-[#f1f8f3]
            whitespace-pre-wrap break-keep
          "
          dangerouslySetInnerHTML={{ __html: pickContent(legalDoc, lang) }}
        />
      </main>
    </div>
  );
}
