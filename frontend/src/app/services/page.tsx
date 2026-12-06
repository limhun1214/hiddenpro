export const runtime = "edge";

import type { Metadata } from "next";
import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { SERVICE_CATALOG } from "@/lib/serviceCatalog";
import {
  SERVICE_PAGES,
  findCatalogService,
  getServicePageByNameEn,
  requestHref,
  toLang,
} from "@/lib/servicePages";
import { SITE_URL } from "@/lib/site";
import {
  Breadcrumbs,
  JsonLd,
  breadcrumbJsonLd,
} from "@/components/services/ServiceSeo";

const HUB_URL = `${SITE_URL}/services`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("servicePages");
  const title = t("hubMetaTitle");
  const description = t("hubMetaDescription");
  return {
    title,
    description,
    alternates: { canonical: HUB_URL },
    openGraph: {
      type: "website",
      siteName: "HiddenPro",
      url: HUB_URL,
      title,
      description,
    },
  };
}

export default async function ServicesHubPage() {
  const lang = toLang(await getLocale());
  const t = await getTranslations("servicePages");

  const guides = SERVICE_PAGES.map((page) => {
    const match = findCatalogService(page.nameEn);
    return {
      page,
      groupLabel: match
        ? lang === "ko"
          ? match.group.depth1
          : match.group.depth1En
        : "",
    };
  });

  return (
    <div className="w-full bg-[#f7f8f2] text-[#142522]">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t("breadcrumbHome"), url: `${SITE_URL}/` },
          { name: t("breadcrumbServices"), url: HUB_URL },
        ])}
      />

      <div className="mx-auto w-full max-w-5xl px-5 pb-16 pt-6 md:px-8 md:pt-10">
        <Breadcrumbs
          label={t("breadcrumbLabel")}
          crumbs={[
            { name: t("breadcrumbHome"), href: "/" },
            { name: t("breadcrumbServices") },
          ]}
        />

        <header className="mt-6 max-w-2xl">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#176b57]">
            {t("hubEyebrow")}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {t("hubTitle")}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#46564f] md:text-lg">
            {t("hubIntro")}
          </p>
          <Link
            href="/request"
            className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#176b57] px-6 text-base font-bold text-white transition-colors hover:bg-[#124c40] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b57] sm:w-auto"
          >
            {t("getQuotes")}
            <span aria-hidden="true" className="material-symbols-outlined">
              arrow_forward
            </span>
          </Link>
          <p className="mt-3 text-sm text-[#64726b]">{t("heroNote")}</p>
        </header>

        <section aria-labelledby="guides-title" className="mt-12">
          <h2 id="guides-title" className="text-xl font-extrabold md:text-2xl">
            {t("guidesTitle")}
          </h2>
          <p className="mt-2 text-sm text-[#64726b] md:text-base">
            {t("guidesIntro")}
          </p>
          <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {guides.map(({ page, groupLabel }) => (
              <li key={page.slug}>
                <Link
                  href={`/services/${page.slug}`}
                  className="group flex h-full min-h-16 items-center justify-between gap-3 rounded-2xl border border-[#dde3da] bg-white px-4 py-4 transition-colors hover:border-[#176b57] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#176b57]"
                >
                  <span>
                    <span className="block text-[13px] font-semibold text-[#56704a]">
                      {groupLabel}
                    </span>
                    <span className="mt-1 block font-bold leading-snug">
                      {page.title[lang]}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined shrink-0 text-[#176b57] transition-transform group-hover:translate-x-0.5"
                  >
                    arrow_forward
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="all-services-title" className="mt-14">
          <h2
            id="all-services-title"
            className="text-xl font-extrabold md:text-2xl"
          >
            {t("allServicesTitle")}
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            {SERVICE_CATALOG.map((group) => (
              <section
                key={group.depth1}
                aria-label={lang === "ko" ? group.depth1 : group.depth1En}
                className="rounded-2xl border border-[#dde3da] bg-white p-5"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-lg font-bold">
                    {lang === "ko" ? group.depth1 : group.depth1En}
                  </h3>
                  <span className="shrink-0 text-sm text-[#64726b]">
                    {t("serviceCount", { count: group.services.length })}
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-[#eef1ec]">
                  {group.services.map((service) => {
                    const guide = getServicePageByNameEn(service.nameEn);
                    const label = lang === "ko" ? service.name : service.nameEn;
                    return (
                      <li key={service.name}>
                        {guide ? (
                          <Link
                            href={`/services/${guide.slug}`}
                            className="flex min-h-11 items-center justify-between gap-3 py-2 text-[15px] font-semibold text-[#142522] hover:text-[#176b57] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#176b57]"
                          >
                            <span>{label}</span>
                            <span className="shrink-0 rounded-full bg-[#e2edda] px-2 py-0.5 text-[13px] font-bold text-[#173e31]">
                              {t("guideBadge")}
                            </span>
                          </Link>
                        ) : (
                          <Link
                            href={requestHref({ group, service })}
                            rel="nofollow"
                            className="flex min-h-11 items-center py-2 text-[15px] text-[#46564f] hover:text-[#176b57] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#176b57]"
                          >
                            {label}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
