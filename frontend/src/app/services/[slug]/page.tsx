export const runtime = "edge";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import {
  findCatalogService,
  getServicePage,
  getServicePageByNameEn,
  requestHref,
  toLang,
  type Lang,
} from "@/lib/servicePages";
import { SITE_URL } from "@/lib/site";
import {
  Breadcrumbs,
  JsonLd,
  breadcrumbJsonLd,
} from "@/components/services/ServiceSeo";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = getServicePage(slug);
  if (!page) return {};
  const lang = toLang(await getLocale());
  const url = `${SITE_URL}/services/${page.slug}`;
  return {
    title: page.metaTitle[lang],
    description: page.metaDescription[lang],
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "HiddenPro",
      url,
      title: page.metaTitle[lang],
      description: page.metaDescription[lang],
    },
  };
}

function CheckList({ items, icon }: { items: string[]; icon: string }) {
  return (
    <ul className="mt-4 space-y-3">
      {items.map((item) => (
        <li key={item} className="flex gap-3 leading-relaxed">
          <span
            aria-hidden="true"
            className="material-symbols-outlined mt-0.5 shrink-0 text-xl text-[#176b57]"
          >
            {icon}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function QuoteButton({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#176b57] px-6 text-base font-bold text-white transition-colors hover:bg-[#124c40] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176b57] sm:w-auto"
    >
      {label}
      <span aria-hidden="true" className="material-symbols-outlined">
        arrow_forward
      </span>
    </Link>
  );
}

function relatedPages(nameEn: string, lang: Lang) {
  const match = findCatalogService(nameEn);
  if (!match) return [];
  return match.group.services
    .filter((service) => service.nameEn !== nameEn)
    .map((service) => {
      const guide = getServicePageByNameEn(service.nameEn);
      return {
        key: service.name,
        label: lang === "ko" ? service.name : service.nameEn,
        href: guide
          ? `/services/${guide.slug}`
          : requestHref({ group: match.group, service }),
        isGuide: Boolean(guide),
      };
    })
    .sort((a, b) => Number(b.isGuide) - Number(a.isGuide))
    .slice(0, 6);
}

export default async function ServiceDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const page = getServicePage(slug);
  if (!page) notFound();

  const lang = toLang(await getLocale());
  const t = await getTranslations("servicePages");
  const match = findCatalogService(page.nameEn);
  const quoteHref = requestHref(match);
  const url = `${SITE_URL}/services/${page.slug}`;
  const title = page.title[lang];
  const groupLabel = match
    ? lang === "ko"
      ? match.group.depth1
      : match.group.depth1En
    : "";

  const faqs = [
    ...page.faqs.map((faq) => ({ q: faq.q[lang], a: faq.a[lang] })),
    { q: t("faqFreeQuestion"), a: t("faqFreeAnswer") },
    { q: t("faqPayQuestion"), a: t("faqPayAnswer") },
  ];
  const steps = [
    { title: t("step1Title"), text: t("step1Text") },
    { title: t("step2Title"), text: t("step2Text") },
    { title: t("step3Title"), text: t("step3Text") },
  ];
  const related = relatedPages(page.nameEn, lang);

  return (
    <div className="w-full bg-[#f7f8f2] text-[#142522]">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t("breadcrumbHome"), url: `${SITE_URL}/` },
          { name: t("breadcrumbServices"), url: `${SITE_URL}/services` },
          { name: title, url },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: title,
          serviceType: page.nameEn,
          description: page.metaDescription[lang],
          url,
          areaServed: { "@type": "Country", name: "Philippines" },
          provider: {
            "@type": "Organization",
            name: "HiddenPro",
            url: `${SITE_URL}/`,
          },
        }}
      />

      <div className="mx-auto w-full max-w-3xl px-5 pb-16 pt-6 md:px-8 md:pt-10">
        <Breadcrumbs
          label={t("breadcrumbLabel")}
          crumbs={[
            { name: t("breadcrumbHome"), href: "/" },
            { name: t("breadcrumbServices"), href: "/services" },
            { name: title },
          ]}
        />

        <header className="mt-6">
          {groupLabel && (
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[#176b57]">
              {groupLabel}
            </p>
          )}
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
            {title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#46564f] md:text-lg">
            {page.intro[lang]}
          </p>
          <div className="mt-6">
            <QuoteButton href={quoteHref} label={t("getQuotes")} />
          </div>
          <p className="mt-3 text-sm text-[#64726b]">{t("heroNote")}</p>
        </header>

        <section
          aria-labelledby="included-title"
          className="mt-10 rounded-2xl border border-[#dde3da] bg-white p-5 md:p-7"
        >
          <h2 id="included-title" className="text-xl font-extrabold">
            {t("includedTitle")}
          </h2>
          <CheckList items={page.included[lang]} icon="check_circle" />
        </section>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <section
            aria-labelledby="price-title"
            className="rounded-2xl border border-[#dde3da] bg-white p-5 md:p-7"
          >
            <h2 id="price-title" className="text-xl font-extrabold">
              {t("priceTitle")}
            </h2>
            <CheckList items={page.priceFactors[lang]} icon="tune" />
          </section>
          <section
            aria-labelledby="tips-title"
            className="rounded-2xl border border-[#dde3da] bg-white p-5 md:p-7"
          >
            <h2 id="tips-title" className="text-xl font-extrabold">
              {t("tipsTitle")}
            </h2>
            <CheckList items={page.tips[lang]} icon="lightbulb" />
          </section>
        </div>

        <section aria-labelledby="steps-title" className="mt-12">
          <h2 id="steps-title" className="text-xl font-extrabold md:text-2xl">
            {t("stepsTitle")}
          </h2>
          <ol className="mt-5 space-y-3">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="flex gap-4 rounded-2xl border border-[#dde3da] bg-white p-5"
              >
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#176b57] font-bold text-white"
                >
                  {index + 1}
                </span>
                <span>
                  <span className="block font-bold">{step.title}</span>
                  <span className="mt-1 block leading-relaxed text-[#46564f]">
                    {step.text}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="faq-title" className="mt-12">
          <h2 id="faq-title" className="text-xl font-extrabold md:text-2xl">
            {t("faqTitle")}
          </h2>
          <div className="mt-5 divide-y divide-[#dde3da] rounded-2xl border border-[#dde3da] bg-white">
            {faqs.map((faq) => (
              <details key={faq.q} className="group px-5">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-bold [&::-webkit-details-marker]:hidden">
                  <span>{faq.q}</span>
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined shrink-0 text-[#176b57] transition-transform group-open:rotate-180"
                  >
                    expand_more
                  </span>
                </summary>
                <p className="pb-5 leading-relaxed text-[#46564f]">{faq.a}</p>
              </details>
            ))}
          </div>
        </section>

        {related.length > 0 && (
          <section aria-labelledby="related-title" className="mt-12">
            <h2
              id="related-title"
              className="text-xl font-extrabold md:text-2xl"
            >
              {t("relatedTitle")}
            </h2>
            <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {related.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    rel={item.isGuide ? undefined : "nofollow"}
                    className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-[#dde3da] bg-white px-4 py-3 font-semibold hover:border-[#176b57] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#176b57]"
                  >
                    <span>{item.label}</span>
                    {item.isGuide && (
                      <span className="shrink-0 rounded-full bg-[#e2edda] px-2 py-0.5 text-[13px] font-bold text-[#173e31]">
                        {t("guideBadge")}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/services"
              className="mt-4 inline-flex min-h-11 items-center gap-1 font-bold text-[#176b57] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#176b57]"
            >
              {t("allServicesLink")}
              <span aria-hidden="true" className="material-symbols-outlined">
                arrow_forward
              </span>
            </Link>
          </section>
        )}

        <section className="mt-12 rounded-3xl bg-[#173e31] p-6 text-white md:p-10">
          <h2 className="text-2xl font-extrabold">{t("ctaTitle")}</h2>
          <p className="mt-3 leading-relaxed text-[#dbe7df]">
            {t("ctaText", { service: title })}
          </p>
          <Link
            href={quoteHref}
            className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-base font-bold text-[#173e31] transition-colors hover:bg-[#e2edda] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto"
          >
            {t("getQuotes")}
            <span aria-hidden="true" className="material-symbols-outlined">
              arrow_forward
            </span>
          </Link>
        </section>

        <p className="mt-8 text-sm text-[#64726b]">{t("guideNote")}</p>
      </div>
    </div>
  );
}
