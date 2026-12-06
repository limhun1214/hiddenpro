import Link from "next/link";

/** 구조화 데이터(JSON-LD) — `<`를 이스케이프해 스크립트 주입을 막는다 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export interface Crumb {
  name: string;
  /** 사이트 내부 경로. 마지막(현재 페이지)은 생략 */
  href?: string;
}

export function Breadcrumbs({
  crumbs,
  label,
}: {
  crumbs: Crumb[];
  label: string;
}) {
  return (
    <nav aria-label={label} className="text-sm text-[#56665f]">
      <ol className="flex flex-wrap items-center gap-1">
        {crumbs.map((crumb, index) => (
          <li key={crumb.name} className="flex items-center gap-1">
            {index > 0 && (
              <span
                aria-hidden="true"
                className="material-symbols-outlined text-base text-[#a4b0a8]"
              >
                chevron_right
              </span>
            )}
            {crumb.href ? (
              <Link
                href={crumb.href}
                className="-mx-1 inline-flex min-h-[44px] items-center rounded px-1 hover:text-[#176b57] hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#176b57]"
              >
                {crumb.name}
              </Link>
            ) : (
              <span aria-current="page" className="text-[#142522]">
                {crumb.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function breadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
