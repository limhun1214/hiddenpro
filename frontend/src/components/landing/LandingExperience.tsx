"use client";

import "./home.css";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ui/Toast";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";

type Service = {
  name: string;
  name_en: string | null;
  depth1: string;
  depth2: string | null;
};
type Category = {
  id: string;
  title: string;
  title_en?: string;
  description?: string;
  description_en?: string;
  link_url?: string;
};
type SearchResult = { service_name: string; category_title: string };
type Review = {
  review_id: string;
  rating: number;
  comment: string;
  users: { nickname?: string; name?: string; avatar_url?: string } | null;
};
// The September redesign replaces older artwork. Later CMS uploads still take priority.
const HERO_REFRESH_AT = "2026-09-27T15:00:00.000Z";
// 2026-12 모바일 개편 이미지 (ChatGPT 생성, 실제 고객·전문가 사진 아님)
const HERO_IMAGE = "/images/home/hero-wide.webp";
const PRO_IMAGE = "/images/home/pro.webp";
const categoryArt: Record<
  string,
  { title: string; icon: string; image: string; imageAlt: string }
> = {
  "이사/청소": {
    title: "Moving & cleaning",
    icon: "cleaning_services",
    image: "/images/home/cat-moving-cleaning.webp",
    imageAlt: "A cleaner wiping a kitchen counter",
  },
  "설치/수리": {
    title: "Installation & repair",
    icon: "handyman",
    image: "/images/home/cat-installation-repair.webp",
    imageAlt: "A technician servicing a wall air conditioner",
  },
  "인테리어/시공": {
    title: "Interior & construction",
    icon: "chair",
    image: "/images/home/cat-interior-construction.webp",
    imageAlt: "A painter rolling paint onto a wall",
  },
  "비즈니스/외주": {
    title: "Business & freelance",
    icon: "work",
    image: "/images/home/cat-business-outsourcing.webp",
    imageAlt: "A freelancer working on a laptop",
  },
  "이벤트/파티": {
    title: "Events & celebrations",
    icon: "celebration",
    image: "/images/home/cat-events-parties.webp",
    imageAlt: "A family birthday celebration table",
  },
  "레슨/튜터링": {
    title: "Lessons & tutoring",
    icon: "auto_stories",
    image: "/images/home/cat-lessons-tutoring.webp",
    imageAlt: "A tutor helping a student with homework",
  },
};

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined ${className}`}
    >
      {name}
    </span>
  );
}

export default function LandingExperience({
  isLoggedIn,
  isProUser,
  isAdminUser,
  onLogin,
  onJoinPro,
}: {
  isLoggedIn: boolean;
  isProUser: boolean;
  isAdminUser: boolean;
  onLogin: () => void;
  onJoinPro: () => void;
}) {
  const ko = useLocale() === "ko";
  const router = useRouter();
  const { showToast } = useToast();
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banner, setBanner] = useState<{
    media_url: string;
    media_type: string;
  } | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [reviewError, setReviewError] = useState(false);
  const [reload, setReload] = useState(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeResult, setActiveResult] = useState(-1);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const c = (english: string, korean: string) => (ko ? korean : english);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setCatalogError(false);
    setReviewError(false);
    async function load() {
      const responses = await Promise.allSettled([
        supabase
          .from("categories")
          .select("name, name_en, depth1, depth2")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("cms_categories")
          .select("id, title, title_en, description, description_en, link_url")
          .eq("is_active", true)
          .order("sort_order", { ascending: true }),
        supabase
          .from("cms_banners")
          .select("media_url, media_type")
          .eq("is_active", true)
          .gte("created_at", HERO_REFRESH_AT)
          .order("sort_order", { ascending: true })
          .limit(1),
        supabase
          .from("reviews")
          .select(
            "review_id, rating, comment, users!reviews_customer_id_fkey(name, nickname, avatar_url)",
          )
          .eq("is_featured_on_main", true)
          .gte("rating", 4.5)
          .order("created_at", { ascending: false })
          .limit(3),
      ]);
      if (cancelled) return;
      const [catalog, cms, hero, feedback] = responses;
      const catalogFailed =
        catalog.status === "rejected" || !!catalog.value.error;
      const cmsFailed = cms.status === "rejected" || !!cms.value.error;
      setCatalogError(catalogFailed || cmsFailed);
      if (!catalogFailed && catalog.status === "fulfilled")
        setServices((catalog.value.data || []) as Service[]);
      if (!cmsFailed && cms.status === "fulfilled")
        setCategories((cms.value.data || []) as Category[]);
      if (hero.status === "fulfilled" && !hero.value.error)
        setBanner(hero.value.data?.[0] || null);
      if (feedback.status === "fulfilled" && !feedback.value.error)
        setReviews((feedback.value.data || []) as unknown as Review[]);
      else setReviewError(true);
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  useEffect(() => {
    let cancelled = false;
    setResults([]);
    setSearchError(false);
    setActiveResult(-1);
    if (!query.trim()) {
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const { data, error } = await supabase.rpc("search_services", {
          search_keyword: query.trim(),
          max_results: 8,
        });
        if (cancelled) return;
        if (error) throw error;
        setResults((data || []) as SearchResult[]);
        if (!data?.length) {
          void supabase
            .from("search_fail_logs")
            .insert([{ keyword: query.trim() }])
            .then(({ error: logError }) => {
              if (logError)
                console.error("Search analytics unavailable", logError.code);
            });
        }
      } catch {
        if (!cancelled) setSearchError(true);
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    const dismiss = (event: MouseEvent) => {
      if (!searchRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", dismiss);
    return () => document.removeEventListener("mousedown", dismiss);
  }, []);

  const beginRequest = (href = "/request") => {
    if (isProUser) {
      showToast(
        c(
          "Switch to a customer account to request a service.",
          "서비스 요청은 고객 계정에서 이용해 주세요.",
        ),
        "warning",
      );
      return;
    }
    setOpen(false);
    router.push(href);
  };
  const selectService = (item: SearchResult) => {
    const matched = services.find(
      (service) =>
        service.name === item.service_name &&
        service.depth1 === item.category_title,
    );
    const params = new URLSearchParams({
      categoryId: item.category_title,
      serviceId: item.service_name,
    });
    if (matched?.depth2) {
      params.set("depth2", matched.depth2);
      params.set("serviceType", item.service_name);
    }
    beginRequest(`/request?${params}`);
  };
  const visibleCategories: Category[] = categories.length
    ? categories
    : Array.from(
        new Set(services.map((service) => service.depth1).filter(Boolean)),
      ).map((title) => ({
        id: title,
        title,
        title_en: categoryArt[title]?.title,
      }));
  const suggestions: SearchResult[] = query.trim()
    ? results
    : services.slice(0, 6).map((service) => ({
        service_name: service.name,
        category_title: service.depth1,
      }));
  // 휴대폰에서 바로 누를 수 있는 서비스: 분야마다 앞의 2개씩, 최대 8개.
  const quickServices: SearchResult[] = (() => {
    const perCategory = new Map<string, number>();
    const picked: SearchResult[] = [];
    for (const service of services) {
      const count = perCategory.get(service.depth1) || 0;
      if (count >= 2) continue;
      perCategory.set(service.depth1, count + 1);
      picked.push({
        service_name: service.name,
        category_title: service.depth1,
      });
      if (picked.length >= 8) break;
    }
    return picked;
  })();
  const serviceLabel = (item: SearchResult) =>
    ko
      ? item.service_name
      : services.find((service) => service.name === item.service_name)
          ?.name_en || item.service_name;
  const categoryLabel = (title: string) =>
    ko ? title : categoryArt[title]?.title || title;
  const categoryHref = (category: Category) => {
    // Existing CMS links used a retired route; keep its selected category on the current form.
    if (category.link_url?.startsWith("/quotes/requests/request"))
      return category.link_url.replace("/quotes/requests/request", "/request");
    if (
      category.link_url?.startsWith("/") &&
      !category.link_url.startsWith("//")
    )
      return category.link_url;
    return `/request?categoryId=${encodeURIComponent(category.title)}`;
  };

  const isVideoBanner = !!banner?.media_type?.toLowerCase().includes("video");
  const heroAlt = c(
    "A HiddenPro professional welcomed at a customer's front door",
    "고객의 집을 방문한 HiddenPro 전문가",
  );
  // CMS 배너(관리자 업로드)가 있으면 우선 사용한다.
  const renderHeroMedia = (sizes: string) =>
    isVideoBanner && banner ? (
      <video
        src={banner.media_url}
        controls
        playsInline
        preload="metadata"
        poster={HERO_IMAGE}
        aria-label={c("Meet HiddenPro professionals", "HiddenPro 전문가 소개")}
      />
    ) : (
      <Image
        src={banner?.media_url || HERO_IMAGE}
        alt={heroAlt}
        fill
        sizes={sizes}
        unoptimized={!!banner?.media_url}
      />
    );

  return (
    <div className="home">
      {/* PC 전용 상단 메뉴 (휴대폰·태블릿은 ClientLayout의 공통 상단바를 쓴다) */}
      {!isLoggedIn && (
        <header className="hp-header home-desktop-only">
          <div className="hp-container hp-header-inner">
            <Link href="/" className="hp-brand" aria-label="HiddenPro home">
              <span className="hp-brand-symbol">
                h<span>.</span>
              </span>
              Hidden<span className="hp-brand-light">Pro</span>
            </Link>
            <nav
              className="hp-desktop-links"
              aria-label={c("Main navigation", "주요 메뉴")}
            >
              <a href="#services">{c("Explore services", "서비스 둘러보기")}</a>
              <a href="#how-it-works">{c("How it works", "이용 방법")}</a>
              <a href="#for-pros">{c("For professionals", "전문가 안내")}</a>
            </nav>
            <div className="hp-header-actions">
              {isAdminUser && <LanguageSwitcher />}
              <button onClick={onLogin} className="ds-btn ds-btn--ghost">
                {c("Log in", "로그인")}
              </button>
              <button onClick={onJoinPro} className="ds-btn ds-btn--dark">
                {c("Join as a pro", "전문가 등록")}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* ── 첫 화면: 제목 + 검색 ── */}
      <section className="home-hero" aria-labelledby="hero-title">
        <div className="ds-container home-hero-grid">
          <div className="home-hero-copy">
            <h1 id="hero-title" className="ds-title">
              {c(
                "Find the right pro for any job",
                "어떤 일이든 맞는 전문가를 찾아 드려요",
              )}
            </h1>
            <p className="ds-body">
              {c(
                "Describe your job once and compare quotes from local professionals. It's free to ask.",
                "필요한 일을 한 번만 적으면 가까운 전문가들의 견적을 비교할 수 있어요. 요청은 무료예요.",
              )}
            </p>
            <div
              className="home-search-wrap"
              ref={searchRef}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node))
                  setOpen(false);
              }}
            >
              <form
                className="home-search"
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (activeResult >= 0 && suggestions[activeResult])
                    selectService(suggestions[activeResult]);
                  else {
                    setOpen(true);
                    inputRef.current?.focus();
                  }
                }}
              >
                <Icon name="search" />
                <label htmlFor="service-search" className="sr-only">
                  {c(
                    "What do you need help with?",
                    "어떤 서비스가 필요하세요?",
                  )}
                </label>
                <input
                  id="service-search"
                  ref={inputRef}
                  role="combobox"
                  type="search"
                  enterKeyHint="search"
                  aria-expanded={open}
                  aria-controls="service-results"
                  aria-autocomplete="list"
                  aria-activedescendant={
                    activeResult >= 0
                      ? `service-result-${activeResult}`
                      : undefined
                  }
                  autoComplete="off"
                  placeholder={c(
                    "e.g. aircon cleaning, plumbing",
                    "예: 에어컨 청소, 배관 수리",
                  )}
                  value={query}
                  onFocus={() => setOpen(true)}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setOpen(true);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setOpen(false);
                      setActiveResult(-1);
                    }
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setOpen(true);
                      setActiveResult((index) =>
                        Math.min(index + 1, suggestions.length - 1),
                      );
                    }
                    if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setActiveResult((index) => Math.max(index - 1, 0));
                    }
                  }}
                />
                <button
                  type="submit"
                  className="home-search-submit"
                  aria-label={c("Search services", "서비스 검색")}
                >
                  <span className="home-search-submit-text">
                    {c("Search", "검색")}
                  </span>
                  <Icon name="arrow_forward" />
                </button>
              </form>
              {open && (
                <div className="home-search-results">
                  <p className="home-search-caption">
                    {query.trim()
                      ? c("Matching services", "검색 결과")
                      : c("Suggested services", "추천 서비스")}
                  </p>
                  <div role="status" aria-live="polite">
                    {searching ? (
                      <p className="home-search-message">
                        {c(
                          "Finding the right services…",
                          "서비스를 찾고 있어요…",
                        )}
                      </p>
                    ) : searchError ? (
                      <p className="home-search-message">
                        {c(
                          "Search is unavailable. Please try again or browse the categories below.",
                          "검색을 불러오지 못했어요. 다시 시도하거나 아래 분야에서 찾아보세요.",
                        )}
                      </p>
                    ) : !suggestions.length ? (
                      <p className="home-search-message">
                        {loading
                          ? c("Loading services…", "서비스를 불러오는 중…")
                          : c(
                              "No services found. Try another word or browse all services.",
                              "검색 결과가 없어요. 다른 단어로 찾거나 전체 서비스를 살펴보세요.",
                            )}
                      </p>
                    ) : null}
                  </div>
                  <ul
                    id="service-results"
                    role="listbox"
                    aria-label={c("Service suggestions", "서비스 추천")}
                  >
                    {!searching &&
                      suggestions.map((item, index) => (
                        <li
                          id={`service-result-${index}`}
                          role="option"
                          aria-selected={activeResult === index}
                          key={`${item.category_title}-${item.service_name}`}
                          className={activeResult === index ? "is-active" : ""}
                        >
                          <button
                            type="button"
                            onClick={() => selectService(item)}
                          >
                            <span>
                              <strong>{serviceLabel(item)}</strong>
                              <small>
                                {categoryLabel(item.category_title)}
                              </small>
                            </span>
                            <Icon name="chevron_right" />
                          </button>
                        </li>
                      ))}
                  </ul>
                  <button
                    className="home-search-all"
                    onClick={() => beginRequest()}
                  >
                    {c("Browse all services", "전체 서비스 보기")}
                    <Icon name="arrow_forward" />
                  </button>
                </div>
              )}
            </div>
            <ul className="home-hero-note">
              <li>
                <Icon name="check_circle" />
                {c("Free to request", "요청 무료")}
              </li>
              <li>
                <Icon name="check_circle" />
                {c("Compare quotes", "견적 비교")}
              </li>
              <li>
                <Icon name="check_circle" />
                {c("Chat before you choose", "고르기 전 채팅 상담")}
              </li>
            </ul>
          </div>
          <div className="home-hero-media home-desktop-only">
            {renderHeroMedia("(min-width: 1024px) 50vw, 0px")}
          </div>
        </div>
      </section>

      {/* ── 분야 ── */}
      <section
        id="services"
        className="ds-container home-section"
        aria-labelledby="services-title"
      >
        <div className="home-section-head">
          <h2 id="services-title" className="ds-section-title">
            {c("Browse by category", "분야별로 찾기")}
          </h2>
          <button className="home-link" onClick={() => beginRequest()}>
            {c("All services", "전체 보기")}
            <Icon name="chevron_right" />
          </button>
        </div>
        {catalogError && (
          <div className="home-notice" role="status">
            <span>
              {c(
                "Some services couldn’t load.",
                "일부 서비스를 불러오지 못했어요.",
              )}
            </span>
            <button
              className="ds-btn ds-btn--secondary ds-btn--sm"
              onClick={() => setReload((value) => value + 1)}
            >
              {c("Try again", "다시 시도")}
            </button>
          </div>
        )}
        {loading ? (
          <div
            className="home-categories"
            aria-busy="true"
            aria-label={c("Loading services", "서비스 불러오는 중")}
          >
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="home-skeleton" />
            ))}
          </div>
        ) : visibleCategories.length ? (
          <div className="home-categories">
            {visibleCategories.map((category) => {
              const art = categoryArt[category.title];
              return (
                <Link
                  key={category.id}
                  href={categoryHref(category)}
                  onClick={(event) => {
                    if (isProUser) {
                      event.preventDefault();
                      beginRequest();
                    }
                  }}
                  className="home-category"
                >
                  {art ? (
                    <span className="home-category-image">
                      <Image
                        src={art.image}
                        alt=""
                        fill
                        sizes="(min-width: 768px) 16vw, 33vw"
                      />
                    </span>
                  ) : (
                    <span className="home-category-image home-category-image--icon">
                      <Icon name="home_repair_service" />
                    </span>
                  )}
                  <span className="home-category-name">
                    {ko
                      ? category.title
                      : category.title_en || art?.title || category.title}
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          !catalogError && (
            <p className="ds-body">
              {c(
                "New services are on their way. Please check back soon.",
                "새로운 서비스를 준비하고 있어요. 잠시 후 다시 방문해 주세요.",
              )}
            </p>
          )
        )}
      </section>

      {/* ── 바로 요청 ── */}
      {quickServices.length > 0 && (
        <section
          className="ds-container home-section"
          aria-labelledby="quick-title"
        >
          <div className="home-section-head">
            <h2 id="quick-title" className="ds-section-title">
              {c("Start a request", "바로 요청하기")}
            </h2>
          </div>
          <div className="home-quick">
            {quickServices.map((item) => (
              <button
                key={`${item.category_title}-${item.service_name}`}
                className="ds-chip"
                onClick={() => selectService(item)}
              >
                {serviceLabel(item)}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* ── 이용 방법 ── */}
      <section
        id="how-it-works"
        className="ds-container home-section"
        aria-labelledby="how-title"
      >
        <div className="home-section-head">
          <h2 id="how-title" className="ds-section-title">
            {c("How HiddenPro works", "이용 방법")}
          </h2>
        </div>
        <div className="ds-card home-how">
          <div className="home-how-media home-mobile-only">
            {renderHeroMedia("(max-width: 1023px) 100vw, 0px")}
          </div>
          <ol className="home-steps">
            {[
              {
                title: c("Tell us what you need", "필요한 일을 알려 주세요"),
                text: c(
                  "Answer a few quick questions about the job, place and time.",
                  "어떤 일인지, 장소와 일정을 몇 가지 질문으로 알려 주세요.",
                ),
              },
              {
                title: c("Get quotes", "견적을 받아 보세요"),
                text: c(
                  "Local professionals send you quotes. Compare prices and profiles.",
                  "가까운 전문가들이 견적을 보내요. 가격과 프로필을 비교하세요.",
                ),
              },
              {
                title: c("Chat and choose", "채팅으로 상담하고 고르세요"),
                text: c(
                  "Ask questions in chat, then pick the pro that fits you.",
                  "채팅으로 궁금한 점을 묻고 나에게 맞는 전문가를 고르세요.",
                ),
              },
            ].map((step, index) => (
              <li className="home-step" key={step.title}>
                <span className="home-step-number">{index + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <button
            className="ds-btn ds-btn--primary ds-btn--block"
            onClick={() => beginRequest()}
          >
            {c("Request a service", "서비스 요청하기")}
            <Icon name="arrow_forward" />
          </button>
        </div>
      </section>

      {/* ── 후기 (관리자가 메인 노출로 고른 실제 후기만) ── */}
      {reviews.length > 0 && !reviewError && (
        <section
          className="ds-container home-section"
          aria-labelledby="reviews-title"
        >
          <div className="home-section-head">
            <h2 id="reviews-title" className="ds-section-title">
              {c("What customers say", "고객 후기")}
            </h2>
          </div>
          <div className="home-reviews">
            {reviews.map((review) => (
              <article className="ds-card home-review" key={review.review_id}>
                <div
                  className="home-review-stars"
                  role="img"
                  aria-label={`${review.rating} / 5`}
                >
                  {Array.from({ length: 5 }, (_, i) => (
                    <Icon
                      key={i}
                      name={
                        i < Math.round(review.rating) ? "star" : "star_border"
                      }
                    />
                  ))}
                </div>
                <blockquote>{review.comment}</blockquote>
                <div className="home-review-author">
                  {review.users?.avatar_url ? (
                    <Image
                      src={review.users.avatar_url}
                      alt=""
                      width={36}
                      height={36}
                      unoptimized
                    />
                  ) : (
                    <span className="home-review-avatar">
                      <Icon name="person" />
                    </span>
                  )}
                  <span>
                    {review.users?.nickname ||
                      review.users?.name ||
                      c("HiddenPro customer", "HiddenPro 고객")}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ── 전문가 모집 ── */}
      <section
        id="for-pros"
        className="ds-container home-section"
        aria-labelledby="pro-title"
      >
        <div className="home-pro">
          <div className="home-pro-media">
            <Image
              src={PRO_IMAGE}
              alt={c(
                "A professional checking new requests on her phone",
                "휴대폰으로 새 요청을 확인하는 전문가",
              )}
              width={960}
              height={640}
              sizes="(min-width: 768px) 50vw, 100vw"
            />
          </div>
          <div className="home-pro-copy">
            <h2 id="pro-title">
              {isProUser
                ? c("New requests are waiting", "새 요청을 확인해 보세요")
                : c(
                    "Grow your business with HiddenPro",
                    "HiddenPro에서 새 고객을 만나세요",
                  )}
            </h2>
            <p>
              {c(
                "See requests in your area and send quotes to new customers.",
                "내 지역의 요청을 확인하고 새 고객에게 견적을 보내 보세요.",
              )}
            </p>
            <button
              className="ds-btn ds-btn--lime"
              onClick={
                isProUser ? () => router.push("/pro/requests") : onJoinPro
              }
            >
              {isProUser
                ? c("View customer requests", "고객 요청 확인하기")
                : c("Join as a pro", "전문가로 시작하기")}
              <Icon name="arrow_forward" />
            </button>
          </div>
        </div>
      </section>

      {/* ── 자주 묻는 질문 ── */}
      <section
        className="ds-container home-section"
        aria-labelledby="faq-title"
      >
        <div className="home-section-head">
          <h2 id="faq-title" className="ds-section-title">
            {c("Questions", "자주 묻는 질문")}
          </h2>
          <Link className="home-link" href="/support/inquiry">
            {c("Contact us", "문의하기")}
            <Icon name="chevron_right" />
          </Link>
        </div>
        <div className="ds-card home-faq">
          {[
            {
              q: c(
                "How do I find the right professional?",
                "어떻게 전문가를 찾나요?",
              ),
              a: c(
                "Choose a service and describe your project. You can then compare the quotes you receive, view professional profiles, and discuss the details in chat before making your choice.",
                "서비스를 선택하고 요청서를 작성하세요. 도착한 견적과 전문가 프로필을 비교하고, 채팅으로 상담한 후 선택할 수 있어요.",
              ),
            },
            {
              q: c(
                "Can I talk to a pro before choosing?",
                "선택하기 전에 상담할 수 있나요?",
              ),
              a: c(
                "Yes. Use the chat available with your quotes to discuss your needs, availability, and scope with the professional.",
                "네. 받은 견적의 채팅 기능을 통해 서비스 범위와 일정 등 자세한 내용을 전문가와 이야기할 수 있어요.",
              ),
            },
            {
              q: c(
                "How do I join as a professional?",
                "전문가로 어떻게 참여하나요?",
              ),
              a: c(
                "Select “Join as a pro”, create your account, and complete your professional profile with your services and service area to start exploring requests.",
                "‘전문가로 시작하기’에서 가입한 후, 제공 서비스와 활동 지역 등 프로필을 완성하면 고객 요청을 살펴볼 수 있어요.",
              ),
            },
          ].map((item) => (
            <details key={item.q}>
              <summary>
                {item.q}
                <Icon name="add" />
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
