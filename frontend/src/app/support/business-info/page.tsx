import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import BackButton from "@/components/common/BackButton";
import { SITE_URL } from "@/lib/site";
import { toLang } from "@/lib/servicePages";
import {
  docDescription,
  getBusinessInfoDoc,
  pickContent,
} from "@/lib/publicDocs";

export const runtime = "edge";

// 서버에서 본문까지 그려 보낸다. 언어: 쿠키(locale)가 en이면 영어 칸(content_en), ko면 기본 칸
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();
  const lang = toLang(await getLocale());
  const doc = await getBusinessInfoDoc();
  const title = t("businessInfo.title");
  const url = `${SITE_URL}/support/business-info`;
  return {
    title,
    ...(doc ? { description: docDescription(pickContent(doc, lang), title) } : {}),
    alternates: { canonical: url },
  };
}

export default async function BusinessInfoPage() {
  const t = await getTranslations();
  const lang = toLang(await getLocale());
  const doc = await getBusinessInfoDoc();
  const bizInfoHtml = doc ? pickContent(doc, lang) || null : null;

  return (
    <div className="min-h-full bg-white text-[#142522] flex flex-col pb-24 overflow-x-hidden">
      <header className="border-b border-[#eef1ec] bg-white">
        <div className="max-w-3xl mx-auto px-2 h-14 flex justify-between items-center">
          <BackButton
            label={t("common.back")}
            className="ds-icon-btn !text-[#142522]"
          />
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
            {t("businessInfo.eyebrow")}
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
