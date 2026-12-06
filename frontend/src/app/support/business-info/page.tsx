"use client";
export const runtime = "edge";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

export default function BusinessInfoPage() {
  const t = useTranslations();
  const router = useRouter();
  const [bizInfoHtml, setBizInfoHtml] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBizInfo = async () => {
      const { data } = await supabase
        .from("support_pages")
        .select("content")
        .eq("slug", "business")
        .eq("is_active", true)
        .single();

      if (data && data.content) {
        setBizInfoHtml(data.content);
      }
      setLoading(false);
    };
    fetchBizInfo();
  }, []);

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
              {t("businessInfo.title")}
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
            {t("businessInfo.title")}
          </h1>
          <div aria-hidden="true" className="w-11"></div>
        </div>
      </header>
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 pt-6 sm:px-8 md:pt-10">
        {/* 에디토리얼 헤더 */}
        <div className="mb-8">
          <span className="text-[#176b57] font-bold text-[13px] mb-2 block">
            Business
          </span>
          <h2 className="text-[26px] md:text-4xl font-extrabold text-[#142522] tracking-[-0.01em] leading-tight">
            {t("businessInfo.title")}
          </h2>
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
            whitespace-pre-wrap break-keep leading-relaxed
          "
        >
          {bizInfoHtml ? (
            <div dangerouslySetInnerHTML={{ __html: bizInfoHtml }} />
          ) : (
            <div className="space-y-4 text-[15px] text-[#2f3f3a]">
              <p>
                <strong className="text-[#142522]">
                  {t("businessInfo.companyName")}
                </strong>{" "}
                HiddenPro Philippines Inc.
              </p>
              <p>
                <strong className="text-[#142522]">
                  {t("businessInfo.representative")}
                </strong>{" "}
                [대표자 성함]
              </p>
              <p>
                <strong className="text-[#142522]">
                  {t("businessInfo.businessReg")}
                </strong>{" "}
                [000-000-000]
              </p>
              <p>
                <strong className="text-[#142522]">
                  {t("businessInfo.tin")}
                </strong>{" "}
                [000-000-000-000]
              </p>
              <p>
                <strong className="text-[#142522]">
                  {t("businessInfo.ecommerce")}
                </strong>{" "}
                [현지 허가 번호 또는 DTI Permit No.]
              </p>
              <p>
                <strong className="text-[#142522]">
                  {t("businessInfo.headquarters")}
                </strong>{" "}
                [12F, XYZ Building, Bonifacio Global City, Taguig, Metro Manila,
                Philippines]
              </p>
              <p>
                <strong className="text-[#142522]">
                  {t("businessInfo.support")}
                </strong>{" "}
                [+63-2-XXXX-XXXX] {t("businessInfo.supportHours")}
              </p>
              <p>
                <strong className="text-[#142522]">
                  {t("businessInfo.email")}
                </strong>{" "}
                [help@hiddenpro.ph]
              </p>
              <p>
                <strong className="text-[#142522]">
                  {t("businessInfo.hosting")}
                </strong>{" "}
                Amazon Web Services (AWS)
              </p>
              <hr className="my-6 border-[#eef1ec]" />
              <p className="text-[#56665f] text-[13px]">
                {t("businessInfo.disclaimer")}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
