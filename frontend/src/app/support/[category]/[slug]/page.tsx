"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

export const runtime = "edge";

export default function SupportPageViewer() {
  const params = useParams();
  const router = useRouter();
  const t = useTranslations();
  const [pageContent, setPageContent] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPage = async () => {
      if (!params.category || !params.slug) return;

      // 카테고리 슬러그로 카테고리 ID 조회
      const { data: catData } = await supabase
        .from("support_categories")
        .select("id, title")
        .eq("slug", params.category)
        .single();

      if (!catData) {
        setLoading(false);
        return;
      }

      // 카테고리 ID와 슬러그로 페이지 조회
      const { data: pageData } = await supabase
        .from("support_pages")
        .select("*")
        .eq("category_id", catData.id)
        .eq("slug", params.slug)
        .eq("is_active", true)
        .single();

      if (pageData) {
        setPageContent({ ...pageData, categoryTitle: catData.title });
      }
      setLoading(false);
    };
    fetchPage();
  }, [params]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
          <div className="max-w-3xl mx-auto px-4 h-14 flex justify-between items-center">
            <button
              onClick={() => router.back()}
              className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 transition-colors active:scale-90"
            >
              <span className="material-symbols-outlined text-[#176b57]">
                arrow_back
              </span>
            </button>
            <h1 className="font-bold text-gray-900">
              {t("supportPage.header")}
            </h1>
            <div className="w-10"></div>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-4 border-gray-200 border-t-[#176b57] animate-spin"></div>
        </div>
      </div>
    );
  }

  if (!pageContent) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
          <div className="max-w-3xl mx-auto px-4 h-14 flex justify-between items-center">
            <button
              onClick={() => router.back()}
              className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 transition-colors active:scale-90"
            >
              <span className="material-symbols-outlined text-[#176b57]">
                arrow_back
              </span>
            </button>
            <h1 className="font-bold text-gray-900">
              {t("supportPage.notFoundHeader")}
            </h1>
            <div className="w-10"></div>
          </div>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="text-gray-500 mb-4 text-6xl">📄</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            {t("supportPage.notFoundTitle")}
          </h2>
          <p className="text-gray-500 mb-6">{t("supportPage.notFoundDesc")}</p>
          <button
            onClick={() => router.push("/")}
            className="bg-gradient-to-r from-[#176b57] to-[#75b09a] text-white px-6 py-3 rounded-full font-bold active:scale-[0.98] transition-all"
          >
            {t("common.goToMain")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col pb-32 overflow-x-hidden">
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-14 flex justify-between items-center">
          <button
            onClick={() => router.back()}
            className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-gray-100 transition-colors active:scale-90"
          >
            <span className="material-symbols-outlined text-[#176b57]">
              arrow_back
            </span>
          </button>
          <h1 className="font-bold text-gray-900">
            {pageContent.categoryTitle}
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
            {pageContent.title}
          </h2>
        </div>
        {/* CMS V2 본문 영역: HTML 렌더링 */}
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
          dangerouslySetInnerHTML={{ __html: pageContent.content }}
        />
      </main>
    </div>
  );
}
