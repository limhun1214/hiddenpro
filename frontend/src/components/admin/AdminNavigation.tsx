"use client";
import Link from "next/link";

import { useEffect, useRef, useState } from "react";

export type AdminNavItem = {
  key: string;
  label: string;
  count?: number;
  pending?: number;
};
export type AdminNavGroup = { label: string; items: AdminNavItem[] };

const icons: Record<string, string> = {
  dashboard: "space_dashboard",
  search_logs: "query_stats",
  customer: "group",
  pro: "handyman",
  admin_mgmt: "admin_panel_settings",
  ledger: "account_balance_wallet",
  payout: "payments",
  quotes: "description",
  reviews: "star",
  referral: "redeem",
  inquiries: "forum",
  abuse: "shield",
  reports: "flag",
  categories: "category",
  cms: "web",
  audit_log: "history",
  settings: "tune",
};

export function AdminIcon({ name }: { name: string }) {
  return (
    <span className="material-symbols-outlined" aria-hidden="true">
      {name}
    </span>
  );
}

export default function AdminNavigation({
  groups,
  active,
  locale,
  role,
  onSelect,
  onLocale,
  onLogout,
}: {
  groups: AdminNavGroup[];
  active: string;
  locale: string;
  role: string;
  onSelect: (key: string) => void;
  onLocale: () => void;
  onLogout: () => void;
}) {
  const ko = locale === "ko";
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const items = () =>
      Array.from(
        panel.current?.querySelectorAll<HTMLElement>("button, a[href]") || [],
      ).filter((el) => el.offsetParent !== null);
    items()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
      if (event.key !== "Tab") return;
      const targets = items(),
        first = targets[0],
        last = targets[targets.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const desktop = window.matchMedia("(min-width: 1100px)");
    const onResize = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", onResize);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onResize);
    };
  }, [open]);

  return (
    <>
      <div className="admin-mobile-bar">
        <Link href="/" className="admin-wordmark">
          <span>h.</span>HiddenPro
        </Link>
        <button
          ref={trigger}
          type="button"
          onClick={() => setOpen(true)}
          aria-label={ko ? "관리 메뉴 열기" : "Open admin menu"}
          aria-expanded={open}
          aria-controls="admin-navigation"
        >
          <AdminIcon name="menu" />
        </button>
      </div>
      {open && (
        <button
          className="admin-nav-backdrop"
          onClick={close}
          aria-label={ko ? "메뉴 닫기" : "Close menu"}
          tabIndex={-1}
        />
      )}
      <aside
        ref={panel}
        id="admin-navigation"
        className={`admin-sidebar ${open ? "is-open" : ""}`}
        aria-label={ko ? "관리 메뉴" : "Administration"}
      >
        <div className="admin-brand-row">
          <Link href="/" className="admin-wordmark">
            <span>h.</span>HiddenPro
          </Link>
          <button
            className="admin-menu-close"
            onClick={close}
            aria-label={ko ? "메뉴 닫기" : "Close menu"}
          >
            <AdminIcon name="close" />
          </button>
        </div>
        <div className="admin-workspace-label">
          <span className="admin-workspace-dot" />
          {ko ? "운영 워크스페이스" : "Operations workspace"}
        </div>
        <nav
          className="admin-nav-groups"
          aria-label={ko ? "관리자 페이지" : "Admin pages"}
        >
          {groups
            .filter((group) => group.items.length)
            .map((group) => (
              <section key={group.label} className="admin-nav-group">
                <h2>{group.label}</h2>
                {group.items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    className={`admin-nav-item ${active === item.key ? "is-active" : ""}`}
                    aria-current={active === item.key ? "page" : undefined}
                    onClick={() => {
                      onSelect(item.key);
                      if (open) close();
                    }}
                  >
                    <AdminIcon name={icons[item.key] || "circle"} />
                    <span className="admin-nav-label">{item.label}</span>
                    {!!item.pending && (
                      <span
                        className="admin-nav-count"
                        title={ko ? "처리 대기" : "Pending"}
                      >
                        {item.pending > 99 ? "99+" : item.pending}
                      </span>
                    )}
                    {!!item.count && (
                      <span
                        className="admin-nav-unread"
                        aria-label={`${ko ? "읽지 않음" : "Unread"}: ${item.count}`}
                      >
                        {item.count > 99 ? "99+" : item.count}
                      </span>
                    )}
                  </button>
                ))}
              </section>
            ))}
        </nav>
        <div className="admin-sidebar-footer">
          <div className="admin-account">
            <span className="admin-avatar">
              <AdminIcon name="verified_user" />
            </span>
            <div>
              <strong>{ko ? "관리자" : "Administrator"}</strong>
              <small>
                {role === "ADMIN"
                  ? ko
                    ? "최고 관리자"
                    : "Full access"
                  : role === "ADMIN_OPERATION"
                    ? ko
                      ? "운영 관리자"
                      : "Operations"
                    : ko
                      ? "조회 관리자"
                      : "Viewer"}
              </small>
            </div>
          </div>
          <div className="admin-sidebar-actions">
            <button onClick={onLocale}>
              <AdminIcon name="language" />
              {ko ? "English" : "한국어"}
            </button>
            <button onClick={onLogout}>
              <AdminIcon name="logout" />
              {ko ? "로그아웃" : "Sign out"}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
