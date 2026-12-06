"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

export const runtime = "edge";

export default function LegalDocumentViewer() {
  const t = useTranslations();
  const params = useParams();
  const router = useRouter();
  const [legalDoc, setLegalDoc] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDoc = async () => {
      if (!params.type) return;
      const typeParam =
        typeof params.type === "string" ? params.type.toUpperCase() : "";

      // 타입(TERMS, PRIVACY)에 맞는 활성화된 최신 문서 가져오기
      const { data } = await supabase
        .from("legal_documents")
        .select("*")
        .eq("document_type", typeParam)
        .eq("is_active", true)
        .order("effective_date", { ascending: false })
        .limit(1)
        .single();

      if (data) {
        setLegalDoc(data);
      }
      setLoading(false);
    };
    fetchDoc();
  }, [params]);

  if (loading) {
    return (
      <div className="min-h-full bg-white flex flex-col">
        <div className="border-b border-[#eef1ec] bg-white">
          <div className="max-w-3xl mx-auto px-2 h-14 flex justify-between items-center">
            <button
              onClick={() => router.back()}
              aria-label={t("common.back")}
              className="ds-icon-btn !text-[#142522]"
            >
              <span aria-hidden="true" className="material-symbols-outlined">
                arrow_back
              </span>
            </button>
            <h1 className="truncate px-2 text-[17px] font-bold text-[#142522]">
              {t("legal.title")}
            </h1>
            <div aria-hidden="true" className="w-11"></div>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div
            role="status"
            aria-label={t("common.loading")}
            className="w-8 h-8 rounded-full border-2 border-[#dde3da] border-t-[#176b57] animate-spin"
          ></div>
        </div>
      </div>
    );
  }

  if (!legalDoc) {
    return (
      <div className="min-h-full bg-white flex flex-col">
        <div className="border-b border-[#eef1ec] bg-white">
          <div className="max-w-3xl mx-auto px-2 h-14 flex justify-between items-center">
            <button
              onClick={() => router.back()}
              aria-label={t("common.back")}
              className="ds-icon-btn !text-[#142522]"
            >
              <span aria-hidden="true" className="material-symbols-outlined">
                arrow_back
              </span>
            </button>
            <h1 className="truncate px-2 text-[17px] font-bold text-[#142522]">
              {t("legal.notFound")}
            </h1>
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
          <button
            onClick={() => router.push("/")}
            className="ds-btn ds-btn--primary"
          >
            {t("common.goToMain")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-white text-[#142522] flex flex-col pb-24 overflow-x-hidden">
      <header className="border-b border-[#eef1ec] bg-white">
        <div className="max-w-3xl mx-auto px-2 h-14 flex justify-between items-center">
          <button
            onClick={() => router.back()}
            aria-label={t("common.back")}
            className="ds-icon-btn !text-[#142522]"
          >
            <span aria-hidden="true" className="material-symbols-outlined">
              arrow_back
            </span>
          </button>
          <h1 className="truncate px-2 text-[17px] font-bold text-[#142522]">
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
            Legal
          </span>
          <div className="flex justify-between items-end gap-4 mb-2">
            <h2 className="text-[26px] md:text-4xl font-extrabold text-[#142522] tracking-[-0.01em] leading-tight">
              {legalDoc.title}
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
          dangerouslySetInnerHTML={{ __html: legalDoc.content }}
        />
      </main>
    </div>
  );
}
