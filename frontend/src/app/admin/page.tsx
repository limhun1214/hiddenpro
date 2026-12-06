"use client";
import Link from "next/link";
export const runtime = "edge";

import React, { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { AdminRole, maskPrivateInfo } from "@/lib/adminAuth";
import { useRouter, useSearchParams } from "next/navigation";
import { optimizeImage } from "@/utils/imageOptimizer";
import { useToast } from "@/components/ui/Toast";
import { useTranslations } from "next-intl";
import AdminReferralTab from "@/components/admin/AdminReferralTab";
import AdminNavigation, {
  AdminIcon,
  type AdminNavGroup,
} from "@/components/admin/AdminNavigation";
import "./admin.css";
// ─── 타입 ───
type AdminTab =
  | "dashboard"
  | "ledger"
  | "pro"
  | "customer"
  | "admin_mgmt"
  | "quotes"
  | "reviews"
  | "search_logs"
  | "settings"
  | "cms"
  | "inquiries"
  | "categories"
  | "abuse"
  | "reports"
  | "payout"
  | "audit_log"
  | "referral";
type UserDetailTab = "info" | "ledger" | "quotes" | "reviews";

const txLabel = (t: string, locale: string = "en") => {
  const map: Record<string, Record<string, string>> = {
    en: {
      CHARGE: "Credits top-up",
      DEDUCT_QUOTE: "Credits used",
      REFUND: "Credits refund",
      BONUS: "Bonus credits",
      ADMIN_CHARGE: "Admin top-up",
      ADMIN_REFUND: "Admin refund",
      ADMIN_DEDUCT: "Admin deduction",
      BONUS_REFUND: "Unread refund",
      ADMIN_BONUS_CHARGE: "Admin bonus",
      ADMIN_BONUS_REFUND: "Admin bonus deduction",
    },
    ko: {
      CHARGE: "충전",
      DEDUCT_QUOTE: "견적 차감",
      REFUND: "환불",
      BONUS: "보너스",
      ADMIN_CHARGE: "관리자 충전",
      ADMIN_REFUND: "관리자 환불",
      ADMIN_DEDUCT: "관리자 차감",
      BONUS_REFUND: "미열람 보상",
      ADMIN_BONUS_CHARGE: "관리자 보너스 지급",
      ADMIN_BONUS_REFUND: "관리자 보너스 차감",
    },
  };
  return (map[locale] || map.en)[t] || t;
};
const txDesc = (
  txType: string,
  desc: string | null | undefined,
  locale: string = "en",
): string => {
  if (desc) return desc;
  if (
    ["CHARGE", "ADMIN_CHARGE", "ADMIN_BONUS_CHARGE", "BONUS"].includes(txType)
  )
    return locale === "ko" ? "캐시 충전" : "Credits top-up";
  if (txType === "DEDUCT_QUOTE")
    return locale === "ko" ? "견적 발송" : "Quote sent";
  if (["REFUND", "ADMIN_REFUND", "BONUS_REFUND"].includes(txType))
    return locale === "ko" ? "캐시 환불" : "Credits refund";
  return "-";
};
type LedgerCategory =
  "all" | "DEDUCT_QUOTE" | "ADMIN_CHARGE" | "CHARGE" | "REFUND";
type LedgerPeriod = "all" | "today" | "7d" | "30d" | "90d";
const fmtDate = (d: string, locale: string = "en") =>
  new Date(d).toLocaleString(locale === "ko" ? "ko-KR" : "en-US", {
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
const fmtNum = (n: number) => n.toLocaleString();
const formatRelativeTime = (
  dateStr: string | null | undefined,
  locale: string = "en",
): string => {
  const isKo = locale === "ko";
  if (!dateStr) return isKo ? "없음" : "Never";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return isKo ? "방금 전" : "Just now";
  if (mins < 60) return isKo ? `${mins}분 전` : `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return isKo ? `${hrs}시간 전` : `${hrs} hour${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return isKo ? `${days}일 전` : `${days} day${days > 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  return isKo ? `${months}개월 전` : `${months} month${months > 1 ? "s" : ""} ago`;
};
const isOnline = (dateStr: string | null | undefined): boolean => {
  if (!dateStr) return false;
  return Date.now() - new Date(dateStr).getTime() < 5 * 60 * 1000;
};
const statusLabel = (s: string, locale: string = "en") => {
  const map: Record<string, Record<string, string>> = {
    en: {
      OPEN: "Pending",
      MATCHED: "Matched",
      EXPIRED: "Expired",
      CLOSED: "Closed",
    },
    ko: {
      OPEN: "대기 중",
      MATCHED: "매칭 완료",
      EXPIRED: "만료됨",
      CLOSED: "종료",
    },
  };
  return (map[locale] || map.en)[s] || s;
};
const statusColor = (s: string) =>
  ({
    OPEN: "bg-green-50 text-green-700",
    MATCHED: "bg-[#e8f1e7] text-[#176b57]",
    EXPIRED: "bg-[#eef2e9] text-[#607166]",
    CLOSED: "bg-[#eef2e9] text-[#607166]",
  })[s] || "bg-[#eef2e9] text-[#607166]";

function AdminDashboardPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const t = useTranslations("admin");
  const [adminLocale, setAdminLocale] = useState<string>("en");
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const validTabs: AdminTab[] = [
    "dashboard",
    "ledger",
    "pro",
    "customer",
    "admin_mgmt",
    "quotes",
    "reviews",
    "search_logs",
    "settings",
    "cms",
    "inquiries",
    "categories",
    "abuse",
    "reports",
    "payout",
    "audit_log",
    "referral",
  ];
  const initialTab = (searchParams.get("tab") as AdminTab) || "dashboard";
  const [tab, setTab] = useState<AdminTab>(
    validTabs.includes(initialTab) ? initialTab : "dashboard",
  );
  // Dashboard
  const [stats, setStats] = useState({
    customers: 0,
    pros: 0,
    openReq: 0,
    closedReq: 0,
    charge24h: 0,
    deduct24h: 0,
    abuseCount: 0,
    pendingReports: 0,
    payoutPending: 0,
    payoutHeld: 0,
  });
  const [pendingInquiries, setPendingInquiries] = useState(0);

  // Ledger Tab
  const [ledgerData, setLedgerData] = useState<any[]>([]);
  const [ledgerTotal, setLedgerTotal] = useState(0);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerCategory, setLedgerCategory] = useState<LedgerCategory>("all");
  const [ledgerPeriod, setLedgerPeriod] = useState<LedgerPeriod>("all");
  const [ledgerSearch, setLedgerSearch] = useState("");
  const [ledgerSearchInput, setLedgerSearchInput] = useState("");
  const [ledgerStats, setLedgerStats] = useState({
    totalIn: 0,
    totalOut: 0,
    filtered: 0,
  });
  const [ledgerLoading, setLedgerLoading] = useState(false);
  const [totalProBalance, setTotalProBalance] = useState(0);
  const [drilldown, setDrilldown] = useState<{
    proId: string;
    proName: string;
    proEmail: string;
    proPhone: string;
    txs: any[];
    loading: boolean;
  } | null>(null);
  const [drilldownFilter, setDrilldownFilter] = useState<
    "all" | "DEDUCT_QUOTE" | "CHARGE" | "REFUND"
  >("all");
  const LEDGER_PAGE_SIZE = 50;

  // Pro Management
  const [pros, setPros] = useState<any[]>([]);
  const [proSearch, setProSearch] = useState("");
  const [proFilter, setProFilter] = useState<
    "all" | "verified" | "unverified" | "suspended" | "deleted"
  >("all");

  // Customer Management
  const [customers, setCustomers] = useState<any[]>([]);
  const [custSearch, setCustSearch] = useState("");

  // Admin Management
  const [admins, setAdmins] = useState<any[]>([]);
  const [promoteEmail, setPromoteEmail] = useState("");
  const [promoteRole, setPromoteRole] = useState<
    "ADMIN_OPERATION" | "ADMIN_VIEWER"
  >("ADMIN_OPERATION");
  const [promoting, setPromoting] = useState(false);
  const [revokeLoading, setRevokeLoading] = useState<string | null>(null);
  const [modal, setModal] = useState<{
    type: "success" | "error" | "confirm";
    title: string;
    message: string;
    onConfirm?: () => void;
  } | null>(null);

  // Suspend Reason Modal
  const [suspendReasonModal, setSuspendReasonModal] = useState<{
    isOpen: boolean;
    userId: string;
    currentStatus: string;
    isPro: boolean;
    reason: string;
  } | null>(null);

  // Cash Modal
  const [cashModal, setCashModal] = useState<{
    pro: any;
    type: "charge" | "refund";
  } | null>(null);
  const [cashAmount, setCashAmount] = useState("");
  const [cashDesc, setCashDesc] = useState("");
  const [cashType, setCashType] = useState<"REAL" | "BONUS">("REAL"); // [보너스 캐시 확장] 캐시 유형 선택
  const [cashProcessing, setCashProcessing] = useState(false);

  // Quotes/Matching
  const [requests, setRequests] = useState<any[]>([]);
  const [reqFilter, setReqFilter] = useState<
    "all" | "OPEN" | "MATCHED" | "EXPIRED"
  >("all");
  const [reqCategory, setReqCategory] = useState<string>("all");
  const [reqStartDate, setReqStartDate] = useState<string>("");
  const [reqEndDate, setReqEndDate] = useState<string>("");
  const [reqSearch, setReqSearch] = useState("");
  const [selectedRequest, setSelectedRequest] = useState<any>(null);

  // CS Control Mode States
  const [csContactInfo, setCsContactInfo] = useState<{
    customer: any;
    pro: any;
  } | null>(null);
  const [csDetailOpen, setCsDetailOpen] = useState(false);
  const [chatLogs, setChatLogs] = useState<any[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // CS 채팅 내역 섹션
  const [csChatRoomId, setCsChatRoomId] = useState<string | null | undefined>(
    undefined,
  );
  const [csChatMessages, setCsChatMessages] = useState<any[]>([]);
  const [csChatLoading, setCsChatLoading] = useState(false);
  const [csChatHasMore, setCsChatHasMore] = useState(false);
  const [csChatOffset, setCsChatOffset] = useState(0);
  const [csChatModal, setCsChatModal] = useState<{
    proName: string;
    customerName: string;
    customerId: string;
  } | null>(null);

  // Danger Zone States
  const [suspendModal, setSuspendModal] = useState<{
    isOpen: boolean;
    userId: string;
    role: "PRO" | "CUSTOMER" | "";
    currentStatus: string;
  } | null>(null);
  const [suspendReason, setSuspendReason] = useState("");

  // CS 견적 고수 상세 팝업
  const [proDetailModal, setProDetailModal] = useState<{
    proId: string;
  } | null>(null);
  const [proDetailData, setProDetailData] = useState<any>(null);
  const [proDetailLoading, setProDetailLoading] = useState(false);
  const [proDetailTab, setProDetailTab] = useState<
    "info" | "ledger" | "quotes" | "reviews"
  >("info");
  const [proDetailTabData, setProDetailTabData] = useState<{
    ledger?: any[];
    quotes?: any[];
    reviews?: any[];
  }>({});
  const [proDetailTabLoading, setProDetailTabLoading] = useState(false);
  const [proDetailLedgerOffset, setProDetailLedgerOffset] = useState(0);
  const [proDetailLedgerHasMore, setProDetailLedgerHasMore] = useState(false);

  // Reviews
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewSearch, setReviewSearch] = useState("");

  // User Detail Panel
  const [userDetail, setUserDetail] = useState<{
    userId: string;
    role: "PRO" | "CUSTOMER";
  } | null>(null);
  const [userDetailTab, setUserDetailTab] = useState<UserDetailTab>("info");
  const [detailData, setDetailData] = useState<any>({});
  const [adminId, setAdminId] = useState<string>("");

  // Platform Settings
  const [platformSettings, setPlatformSettings] = useState<
    Record<string, number>
  >({
    quote_cost: 500,
    max_quotes_per_request: 5,
    signup_bonus: 0,
  });
  const [settingsInputs, setSettingsInputs] = useState<Record<string, string>>(
    {},
  );
  const [savingKey, setSavingKey] = useState<string | null>(null);
  // ── [확장] 테스트 데이터 초기화 ──
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState("");
  const [resetting, setResetting] = useState(false);

  // CMS Management
  const [cmsBanners, setCmsBanners] = useState<any[]>([]);
  const [cmsCategories, setCmsCategories] = useState<any[]>([]);
  const [cmsUploading, setCmsUploading] = useState(false);

  // Support CMS & Legal V2
  const [supportCategories, setSupportCategories] = useState<any[]>([]);
  const [supportPages, setSupportPages] = useState<any[]>([]);
  const [legalDocs, setLegalDocs] = useState<any[]>([]);
  const [editingSupportPage, setEditingSupportPage] = useState<any | null>(
    null,
  );
  const [editingLegalDoc, setEditingLegalDoc] = useState<any | null>(null);

  // Platform Categories (Differential Pricing)
  const [dbCategories, setDbCategories] = useState<any[]>([]);
  const [categoryDepth1Filter, setCategoryDepth1Filter] =
    useState<string>("all");
  const [categoryDepth2Filter, setCategoryDepth2Filter] =
    useState<string>("all");
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [deletingCategory, setDeletingCategory] = useState<any | null>(null);

  // Inquiries Management
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [inquiriesFilter, setInquiriesFilter] = useState<
    "all" | "pending" | "in_progress" | "resolved"
  >("all");
  const [inquiriesCategory, setInquiriesCategory] = useState("all");
  const [inquiriesSearch, setInquiriesSearch] = useState("");
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState<any | null>(null);
  const [inquiriesPage, setInquiriesPage] = useState(1);
  const [inquiriesTotalCount, setInquiriesTotalCount] = useState(0);
  const INQUIRIES_PAGE_SIZE = 20;
  const [inquiryStatusUpdating, setInquiryStatusUpdating] = useState(false);
  const [replyContent, setReplyContent] = useState("");
  const [replySaving, setReplySaving] = useState(false);
  const [replyImages, setReplyImages] = useState<File[]>([]);
  const [replyImagePreviews, setReplyImagePreviews] = useState<string[]>([]);

  // Search Logs
  const [searchLogs, setSearchLogs] = useState<any[]>([]);
  const [searchLogsLoading, setSearchLogsLoading] = useState(false);
  const [selectedCategoryMapping, setSelectedCategoryMapping] = useState<
    Record<string, string>
  >({});
  const MAPPING_CATEGORIES =
    adminLocale === "ko"
      ? [
          "이사/청소",
          "설치/수리",
          "인테리어/시공",
          "비즈니스/외주",
          "이벤트/파티",
          "레슨/튜터링",
        ]
      : [
          "Moving/Cleaning",
          "Installation/Repair",
          "Interior/Construction",
          "Business/Outsourcing",
          "Events/Parties",
          "Lessons/Tutoring",
        ];

  // ── [확장] 어뷰징/패널티 관리 ──
  const [abuseData, setAbuseData] = useState<any[]>([]);
  const [abuseLoading, setAbuseLoading] = useState(false);
  const [abuseFilter, setAbuseFilter] = useState<"flagged" | "all">("flagged");
  const [unflagConfirmModal, setUnflagConfirmModal] = useState<{
    userId: string;
    nickname: string;
  } | null>(null);
  const ABUSE_PAGE_SIZE = 50;
  // ── [확장] 제재 이력 타임라인 ──
  const [abuseTimeline, setAbuseTimeline] = useState<{
    user: any;
    logs: any[];
    loading: boolean;
  } | null>(null);

  // 신고 관리 state
  const [reports, setReports] = useState<any[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [chatPreview, setChatPreview] = useState<{
    reportId: string;
    messages: any[];
  } | null>(null);
  const [suspendType, setSuspendType] = useState<
    "warning" | "temporary" | "permanent"
  >("warning");
  const [suspendDays, setSuspendDays] = useState(1);
  const [suspendSubmitting, setSuspendSubmitting] = useState(false);
  const [reportSuspendModal, setReportSuspendModal] = useState<{
    userId: string;
    role: "PRO" | "CUSTOMER" | "";
    currentStatus: string;
  } | null>(null);
  const [reportSuspendReason, setReportSuspendReason] = useState("");
  const [reportFilter, setReportFilter] = useState<
    "all" | "pending" | "reviewed"
  >("all");
  const [reportSearch, setReportSearch] = useState("");
  const [reportSort, setReportSort] = useState<"latest" | "most_reported">(
    "latest",
  );

  const [payoutRequests, setPayoutRequests] = useState<any[]>([]);
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutActionLoading, setPayoutActionLoading] = useState<string | null>(
    null,
  );
  const [payoutNote, setPayoutNote] = useState<{ [key: string]: string }>({});
  const [payoutFilter, setPayoutFilter] = useState<
    "all" | "PENDING" | "HELD" | "APPROVED" | "REJECTED"
  >("all");

  // Audit Log
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditFilter, setAuditFilter] = useState<
    | "all"
    | "CASH_CHARGE"
    | "CASH_REFUND"
    | "PAYOUT_APPROVE"
    | "PAYOUT_REJECT"
    | "SUSPEND"
    | "UNSUSPEND"
    | "DELETE"
    | "REVIEW_BLIND"
    | "REVIEW_DELETE"
    | "ADMIN_ROLE_CHANGE"
  >("all");
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotal, setAuditTotal] = useState(0);
  const AUDIT_PAGE_SIZE = 50;

  // ─── 비활성 자동 로그아웃 ───
  const ADMIN_TIMEOUT_MS = 30 * 60 * 1000; // 30분
  const ADMIN_WARN_BEFORE_MS = 30 * 1000; // 30초 전 경고
  const [showTimeoutWarning, setShowTimeoutWarning] = useState(false);

  // ─── 관리자 알림 시스템 ───
  const [unreadCounts, setUnreadCounts] = useState<{
    inquiries: number;
    abuse: number;
    reports: number;
    payout: number;
  }>({ inquiries: 0, abuse: 0, reports: 0, payout: 0 });
  const prevUnreadRef = React.useRef<{
    inquiries: number;
    abuse: number;
    reports: number;
    payout: number;
  }>({ inquiries: 0, abuse: 0, reports: 0, payout: 0 });
  const audioContextRef = React.useRef<AudioContext | null>(null);
  const hasInteractedRef = React.useRef(false);
  const isFirstPollRef = React.useRef(true);

  // ─── 알림 사운드 (TTS 음성) ───
  const playAlertSound = useCallback((isUrgent: boolean) => {
    console.log(
      "[AdminAlert] playAlertSound called, hasInteracted:",
      hasInteractedRef.current,
    );
    if (!hasInteractedRef.current) return;
    try {
      const utterance = new SpeechSynthesisUtterance(
        "Please check your notifications",
      );
      utterance.lang = "en-US";
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("[AdminAlert] Sound play failed:", e);
    }
  }, []);

  // ─── Auth Guard (Race Condition 방어: 세션 복원 재시도 포함) ───
  useEffect(() => {
    let isMounted = true;
    const checkAuth = async () => {
      try {
        let session = (await supabase.auth.getSession()).data.session;
        console.log(
          "[CG_DEBUG] Initial session:",
          !!session,
          "user:",
          session?.user?.id,
        );
        // Race Condition 방어: Supabase 초기화 전 null 반환 시 1회 재시도
        if (!session) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          if (!isMounted) return;
          session = (await supabase.auth.getSession()).data.session;
          console.log("[CG_DEBUG] Retried session:", !!session);
        }
        if (!isMounted) return;
        if (!session?.user) {
          console.log("[CG_DEBUG] No session user, redirecting...");
          router.replace("/");
          return;
        }

        // JWT app_metadata/user_metadata에서 role 읽기 (DB 조회 제거 — N+1 방지)
        const role =
          session.user.app_metadata?.role ||
          session.user.user_metadata?.role ||
          null;
        console.log("[CG_DEBUG] JWT role:", role);

        if (!isMounted) return;
        const allowedAdminRoles: AdminRole[] = [
          "ADMIN",
          "ADMIN_OPERATION",
          "ADMIN_VIEWER",
        ];
        if (!allowedAdminRoles.includes(role as AdminRole)) {
          console.log("[CG_DEBUG] Role not allowed, redirecting...");
          alert(
            adminLocale === "ko"
              ? "관리자 계정만 접근할 수 있습니다."
              : "Admin accounts only.",
          );
          router.replace("/");
          return;
        }
        setAdminId(session.user.id);
        setAdminRole(role as AdminRole);
        setAuthorized(true);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    checkAuth();
    return () => {
      isMounted = false;
    };
  }, [router]);

  React.useEffect(() => {
    const saved = document.cookie
      .split("; ")
      .find((r) => r.startsWith("locale="))
      ?.split("=")[1];
    if (saved) setAdminLocale(saved);
  }, []);

  // ─── 비활성 자동 로그아웃 타이머 ───
  useEffect(() => {
    if (!authorized) return;

    let warnTimer: ReturnType<typeof setTimeout>;
    let logoutTimer: ReturnType<typeof setTimeout>;

    const resetTimers = () => {
      clearTimeout(warnTimer);
      clearTimeout(logoutTimer);
      setShowTimeoutWarning(false);
      warnTimer = setTimeout(() => {
        setShowTimeoutWarning(true);
      }, ADMIN_TIMEOUT_MS - ADMIN_WARN_BEFORE_MS);
      logoutTimer = setTimeout(async () => {
        await supabase.auth.signOut();
        router.replace("/");
      }, ADMIN_TIMEOUT_MS);
    };

    const events = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
    ] as const;
    events.forEach((e) => window.addEventListener(e, resetTimers));
    resetTimers();

    return () => {
      clearTimeout(warnTimer);
      clearTimeout(logoutTimer);
      events.forEach((e) => window.removeEventListener(e, resetTimers));
    };
  }, [authorized, router]);

  // ─── 브라우저 인터랙션 감지 (사운드 정책 준수) ───
  useEffect(() => {
    const markInteracted = () => {
      hasInteractedRef.current = true;
    };
    const events = ["click", "keydown", "touchstart"] as const;
    events.forEach((e) =>
      window.addEventListener(e, markInteracted, { once: false }),
    );
    return () => {
      events.forEach((e) => window.removeEventListener(e, markInteracted));
    };
  }, []);

  // ─── 미확인 건수 폴링 (60초 주기) ───
  useEffect(() => {
    if (!authorized) return;

    const fetchUnreadCounts = async () => {
      try {
        const { data, error } = await supabase.rpc("get_admin_unread_counts");
        if (error || !data) return;

        const counts = typeof data === "string" ? JSON.parse(data) : data;
        const newCounts = {
          inquiries: counts.inquiries || 0,
          abuse: counts.abuse || 0,
          reports: counts.reports || 0,
          payout: counts.payout || 0,
        };

        // 이전 대비 증가분 감지 → 토스트 + 사운드
        const prev = prevUnreadRef.current;
        const alerts: {
          key: string;
          label: string;
          count: number;
          urgent: boolean;
        }[] = [];

        if (newCounts.payout > prev.payout)
          alerts.push({
            key: "payout",
            label: adminLocale === "ko" ? "새 출금 요청" : "New payout request",
            count: newCounts.payout - prev.payout,
            urgent: true,
          });
        if (newCounts.reports > prev.reports)
          alerts.push({
            key: "reports",
            label: adminLocale === "ko" ? "새 신고 접수" : "New report filed",
            count: newCounts.reports - prev.reports,
            urgent: true,
          });
        if (newCounts.inquiries > prev.inquiries)
          alerts.push({
            key: "inquiries",
            label: adminLocale === "ko" ? "새 1:1 문의" : "New inquiry",
            count: newCounts.inquiries - prev.inquiries,
            urgent: false,
          });
        if (newCounts.abuse > prev.abuse)
          alerts.push({
            key: "abuse",
            label:
              adminLocale === "ko" ? "새 어뷰징 감지" : "New abuse detected",
            count: newCounts.abuse - prev.abuse,
            urgent: false,
          });

        if (isFirstPollRef.current) {
          isFirstPollRef.current = false;
        } else {
          const totalUnread =
            newCounts.inquiries +
            newCounts.abuse +
            newCounts.reports +
            newCounts.payout;
          if (alerts.length > 0) {
            playAlertSound(alerts.some((a) => a.urgent));
            alerts.forEach((a) => {
              showToast(
                `🔔 ${a.label} (+${a.count})`,
                a.urgent ? "error" : "success",
                true,
              );
            });
          } else if (totalUnread > 0) {
            playAlertSound(newCounts.reports > 0 || newCounts.payout > 0);
          }
        }

        prevUnreadRef.current = newCounts;
        setUnreadCounts(newCounts);
      } catch (e) {
        console.warn("[AdminAlert] Polling failed:", e);
      }
    };

    // 최초 1회 즉시 실행
    fetchUnreadCounts();
    const interval = setInterval(fetchUnreadCounts, 60000);
    return () => clearInterval(interval);
  }, [authorized, adminLocale, playAlertSound, showToast]);

  // ─── Data Loaders ───
  const loadDashboard = useCallback(async () => {
    const [
      { count: cc },
      { count: pc },
      { count: oc },
      { count: clc },
      { count: ac },
      { count: rc },
      { count: ppending },
      { count: pheld },
    ] = await Promise.all([
      supabase
        .from("users")
        .select("*", { count: "exact", head: true })
        .eq("role", "CUSTOMER"),
      supabase
        .from("users")
        .select("*", { count: "exact", head: true })
        .eq("role", "PRO"),
      supabase
        .from("match_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "OPEN"),
      supabase
        .from("match_requests")
        .select("*", { count: "exact", head: true })
        .neq("status", "OPEN"),
      supabase
        .from("user_penalty_stats")
        .select("*", { count: "exact", head: true })
        .eq("is_flagged", true),
      supabase
        .from("reports")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("payout_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "PENDING"),
      supabase
        .from("payout_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "HELD"),
    ]);
    const since = new Date(Date.now() - 86400000).toISOString();
    const { data: l24 } = await supabase
      .from("cash_ledger")
      .select("amount")
      .gte("created_at", since);
    let c24 = 0,
      d24 = 0;
    (l24 || []).forEach((t) => {
      if (t.amount > 0) c24 += Number(t.amount);
      else d24 += Math.abs(Number(t.amount));
    });
    setStats({
      customers: cc || 0,
      pros: pc || 0,
      openReq: oc || 0,
      closedReq: clc || 0,
      charge24h: c24,
      deduct24h: d24,
      abuseCount: ac || 0,
      pendingReports: rc || 0,
      payoutPending: ppending || 0,
      payoutHeld: pheld || 0,
    });

    // 미답변 1:1 문의 수
    const { count: inquiryCount } = await supabase
      .from("inquiries")
      .select("*", { count: "exact", head: true })
      .neq("status", "resolved")
      .is("admin_reply", null);

    setPendingInquiries(inquiryCount || 0);
  }, []);

  const loadLedger = useCallback(
    async (
      page = 1,
      category: LedgerCategory = "all",
      period: LedgerPeriod = "all",
      search = "",
    ) => {
      setLedgerLoading(true);
      try {
        // 1. Build base query for paginated data
        let q = supabase.from("cash_ledger").select("*", { count: "exact" });
        // Category filter
        const refundTypes = ["REFUND", "ADMIN_REFUND"];
        if (category === "REFUND") {
          q = q.in("tx_type", refundTypes);
        } else if (category !== "all") {
          q = q.eq("tx_type", category);
        }
        // Period filter
        if (period !== "all") {
          const days =
            period === "today"
              ? 1
              : period === "7d"
                ? 7
                : period === "30d"
                  ? 30
                  : 90;
          q = q.gte(
            "created_at",
            new Date(Date.now() - days * 86400000).toISOString(),
          );
        }
        // Search: we'll filter after join. For now, fetch more if searching.
        const offset = (page - 1) * LEDGER_PAGE_SIZE;
        q = q.order("created_at", { ascending: false });

        if (!search) {
          q = q.range(offset, offset + LEDGER_PAGE_SIZE - 1);
        }

        const { data: rawLedger, count } = await q;
        const rows = rawLedger || [];

        // 2. Join pro info (name, email, phone) from users table
        const proIds = Array.from(
          new Set(rows.map((r) => r.pro_id).filter(Boolean)),
        );
        let proMap: Record<
          string,
          { name: string; nickname: string; phone: string; email: string }
        > = {};
        if (proIds.length > 0) {
          const { data: usersData } = await supabase
            .from("users")
            .select("user_id, name, nickname, phone")
            .in("user_id", proIds);
          const { data: emails } = await supabase.rpc("get_user_emails", {
            p_user_ids: proIds,
          });
          const emailMap: Record<string, string> = {};
          if (emails)
            (emails as any[]).forEach((e) => {
              emailMap[e.user_id] = e.email;
            });
          (usersData || []).forEach((u) => {
            proMap[u.user_id] = {
              name: u.name || "",
              nickname: u.nickname || "",
              phone: u.phone || "",
              email: emailMap[u.user_id] || "",
            };
          });
        }

        let enriched = rows.map((r) => ({
          ...r,
          proName: proMap[r.pro_id]?.nickname || proMap[r.pro_id]?.name || "",
          proEmail: proMap[r.pro_id]?.email || "",
          proPhone: proMap[r.pro_id]?.phone || "",
        }));

        // 3. If search, filter then paginate client-side
        let totalCount = count || 0;
        if (search) {
          const q2 = search.toLowerCase();
          enriched = enriched.filter((r) =>
            [r.proName, r.proEmail, r.proPhone, r.pro_id].some((v) =>
              (v || "").toLowerCase().includes(q2),
            ),
          );
          totalCount = enriched.length;
          enriched = enriched.slice(offset, offset + LEDGER_PAGE_SIZE);
        }

        // 4. Compute aggregated stats for the CURRENT filter (category+period)
        let statsQ = supabase.from("cash_ledger").select("amount, tx_type");
        if (category === "REFUND") {
          statsQ = statsQ.in("tx_type", refundTypes);
        } else if (category !== "all") {
          statsQ = statsQ.eq("tx_type", category);
        }
        if (period !== "all") {
          const days =
            period === "today"
              ? 1
              : period === "7d"
                ? 7
                : period === "30d"
                  ? 30
                  : 90;
          statsQ = statsQ.gte(
            "created_at",
            new Date(Date.now() - days * 86400000).toISOString(),
          );
        }
        const { data: statsRows } = await statsQ;
        let totalIn = 0,
          totalOut = 0;
        (statsRows || []).forEach((r) => {
          const a = Number(r.amount);
          if (a > 0) totalIn += a;
          else totalOut += Math.abs(a);
        });

        // 5. Total platform liability: sum of all pro current_cash
        const { data: allProCash } = await supabase.rpc("get_all_pro_profiles");
        let tpb = 0;
        (allProCash || []).forEach((p: any) => {
          tpb += Number(p.current_cash || 0);
        });
        setTotalProBalance(tpb);

        setLedgerData(enriched);
        setLedgerTotal(totalCount);
        setLedgerStats({ totalIn, totalOut, filtered: totalCount });
      } finally {
        setLedgerLoading(false);
      }
    },
    [],
  );

  const loadPros = useCallback(async () => {
    // ① users 테이블(role='PRO')을 기준 테이블로 사용 (대시보드 카운트와 동일 소스)
    const { data: allUsers } = await supabase
      .from("users")
      .select("user_id, name, nickname, phone, status, created_at")
      .eq("role", "PRO");
    // ② pro_profiles 보조 데이터 조회 (SECURITY DEFINER RPC로 RLS 우회)
    const { data: proData } = await supabase.rpc("get_all_pro_profiles");
    const proMap: Record<string, any> = {};
    (proData || []).forEach((p: any) => {
      proMap[p.pro_id] = p;
    });
    // ③ auth.users에서 이메일 조회 (allUsers 기반)
    const userIds = (allUsers || []).map((u) => u.user_id);
    let emailMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: emails } = await supabase.rpc("get_user_emails", {
        p_user_ids: userIds,
      });
      if (emails) {
        (emails as any[]).forEach((e) => {
          emailMap[e.user_id] = e.email;
        });
      }
    }
    // ④ users 기준 병합: pro_profiles가 없어도 리스트에 반드시 노출
    const merged = (allUsers || []).map((u) => {
      const p = proMap[u.user_id] || {};
      return {
        pro_id: u.user_id,
        name: u.name || "",
        nickname: u.nickname || "",
        status: u.status || "ACTIVE",
        created_at: u.created_at || "",
        email: emailMap[u.user_id] || u.name || "",
        current_cash: p.current_cash ?? 0,
        bonus_cash: p.bonus_cash ?? 0, // [보너스 캐시 확장] 관리자 모달에서 잔액 표시용
        is_verified: p.is_verified ?? false,
        is_phone_verified: p.is_phone_verified ?? false,
        phone: u.phone || p.phone || "",
        facebook_url: p.facebook_url || "",
        services: p.services || [],
        region: p.region || "",
      };
    });
    setPros(merged);
  }, []);

  const loadCustomers = useCallback(async () => {
    const { data } = await supabase
      .from("users")
      .select("user_id, name, nickname, phone, status, created_at")
      .eq("role", "CUSTOMER");
    // auth.users에서 실제 이메일 조회 (RPC)
    const userIds = (data || []).map((c) => c.user_id);
    let emailMap: Record<string, string> = {};
    if (userIds.length > 0) {
      const { data: emails } = await supabase.rpc("get_user_emails", {
        p_user_ids: userIds,
      });
      if (emails) {
        (emails as any[]).forEach((e) => {
          emailMap[e.user_id] = e.email;
        });
      }
    }
    setCustomers(
      (data || []).map((c) => ({
        ...c,
        email: emailMap[c.user_id] || c.name || "",
      })),
    );
  }, []);

  const loadAdmins = useCallback(async () => {
    const { data } = await supabase
      .from("users")
      .select("user_id, name, nickname, role, status, created_at")
      .in("role", ["ADMIN", "ADMIN_OPERATION", "ADMIN_VIEWER"])
      .order("created_at", { ascending: false });
    const userIds = (data || []).map((a) => a.user_id);
    let emailMap: Record<string, string> = {};
    let lastSignInMap: Record<string, string | null> = {};
    if (userIds.length > 0) {
      const [emailsResult, lastSignInResult] = await Promise.all([
        supabase.rpc("get_user_emails", { p_user_ids: userIds }),
        supabase.rpc("get_user_last_sign_in", { p_user_ids: userIds }),
      ]);
      if (emailsResult.data) {
        (emailsResult.data as any[]).forEach((e) => {
          emailMap[e.user_id] = e.email;
        });
      }
      if (lastSignInResult.data) {
        (lastSignInResult.data as any[]).forEach((e) => {
          lastSignInMap[e.user_id] = e.last_sign_in_at;
        });
      }
    }
    setAdmins(
      (data || []).map((a) => ({
        ...a,
        email: emailMap[a.user_id] || a.name || "",
        last_sign_in_at: lastSignInMap[a.user_id] ?? null,
      })),
    );
  }, []);

  // ─── 관리자 승급 핸들러 ───
  const handlePromoteAdmin = async () => {
    if (!promoteEmail.trim()) {
      setModal({
        type: "error",
        title: adminLocale === "ko" ? "입력 오류" : "Input Error",
        message:
          adminLocale === "ko"
            ? "이메일을 입력하세요."
            : "Please enter an email.",
      });
      return;
    }
    setPromoting(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const currentAdminId = session?.user?.id;

      // 1. 이메일로 user_id 조회
      const { data: targetUser, error: findErr } = await supabase
        .from("users")
        .select("user_id, role, status")
        .eq("email", promoteEmail.trim())
        .single();
      if (findErr || !targetUser) {
        setModal({
          type: "error",
          title: adminLocale === "ko" ? "계정 없음" : "Account Not Found",
          message:
            adminLocale === "ko"
              ? "존재하지 않는 계정입니다."
              : "This account does not exist.",
        });
        return;
      }
      if (
        ["ADMIN", "ADMIN_OPERATION", "ADMIN_VIEWER"].includes(targetUser.role)
      ) {
        setModal({
          type: "error",
          title: adminLocale === "ko" ? "승급 불가" : "Cannot Promote",
          message:
            adminLocale === "ko"
              ? "이미 관리자 계정입니다."
              : "Already an admin account.",
        });
        return;
      }
      if (targetUser.user_id === currentAdminId) {
        setModal({
          type: "error",
          title: adminLocale === "ko" ? "승급 불가" : "Cannot Promote",
          message:
            adminLocale === "ko"
              ? "본인 계정은 변경할 수 없습니다."
              : "You cannot change your own account.",
        });
        return;
      }

      // 2. RPC 호출 (DB role + JWT app_metadata 동시 업데이트, 감사 로그 RPC 내부 처리)
      const { error: rpcError } = await supabase.rpc("promote_admin", {
        target_email: promoteEmail.trim(),
        new_role: promoteRole,
      });
      if (rpcError) {
        setModal({
          type: "error",
          title: adminLocale === "ko" ? "승급 실패" : "Promotion Failed",
          message: rpcError.message,
        });
        return;
      }

      setModal({
        type: "success",
        title: adminLocale === "ko" ? "승급 완료" : "Promotion Complete",
        message:
          adminLocale === "ko"
            ? `${promoteEmail} 계정이 ${promoteRole === "ADMIN_OPERATION" ? "운영 관리자" : "뷰어"}로 승급되었습니다.`
            : `${promoteEmail} has been promoted to ${promoteRole === "ADMIN_OPERATION" ? "Operations Admin" : "Viewer"}.`,
      });
      setPromoteEmail("");
      loadAdmins();
    } finally {
      setPromoting(false);
    }
  };

  // ─── 관리자 권한 회수 핸들러 ───
  const handleRevokeAdmin = async (
    targetUserId: string,
    targetEmail: string,
  ) => {
    setRevokeLoading(targetUserId);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const currentAdminId = session?.user?.id;

      // 1. RPC 호출 (DB role+status + JWT app_metadata 동시 업데이트, 감사 로그 RPC 내부 처리)
      const { error: rpcError } = await supabase.rpc("revoke_admin", {
        target_user_id: targetUserId,
      });
      if (rpcError) {
        setModal({
          type: "error",
          title: adminLocale === "ko" ? "권한 회수 실패" : "Revoke Failed",
          message: rpcError.message,
        });
        return;
      }

      setModal({
        type: "success",
        title: adminLocale === "ko" ? "권한 회수 완료" : "Revoke Complete",
        message:
          adminLocale === "ko"
            ? "해당 계정의 권한이 회수되고 계정이 정지되었습니다."
            : "The account has been revoked and suspended.",
      });
      loadAdmins();
    } finally {
      setRevokeLoading(null);
    }
  };

  const loadRequests = useCallback(async () => {
    let q = supabase.from("match_requests").select(`
            request_id, status, service_type, region, customer_id, quote_count, created_at, expires_at, dynamic_answers,
            customer:users!match_requests_customer_id_fkey(name, nickname),
            match_quotes (
                quote_id, pro_id, price, description, status, created_at, image_url,
                pro:users!match_quotes_pro_id_users_fkey(name, nickname)
            )
        `);

    if (reqFilter !== "all") {
      q = q.eq("status", reqFilter);
    }
    if (reqCategory !== "all") {
      q = q.ilike("service_type", `%${reqCategory}%`);
    }
    if (reqStartDate) {
      q = q.gte("created_at", reqStartDate + "T00:00:00.000Z");
    }
    if (reqEndDate) {
      q = q.lte("created_at", reqEndDate + "T23:59:59.999Z");
    }

    const { data } = await q
      .order("created_at", { ascending: false })
      .limit(100);

    setRequests(
      (data || []).map((r: any) => {
        const customerName =
          r.customer?.nickname ||
          r.customer?.name ||
          r.customer_id?.slice(0, 8);

        let matchedProName = "";
        let matchedPrice = 0;
        const acceptedQuote = (r.match_quotes || []).find(
          (mq: any) => mq.status === "ACCEPTED",
        );
        if (acceptedQuote) {
          matchedProName =
            acceptedQuote.pro?.nickname ||
            acceptedQuote.pro?.name ||
            acceptedQuote.pro_id?.slice(0, 8);
          matchedPrice = acceptedQuote.price || 0;
        } else {
          matchedProName =
            r.status === "OPEN"
              ? adminLocale === "ko"
                ? `대기 중 (${(r.match_quotes || []).length}명 입찰)`
                : `Pending (${(r.match_quotes || []).length} bids)`
              : "-";
        }

        return {
          ...r,
          customerName,
          matchedProName,
          matchedPrice,
        };
      }),
    );
  }, [reqFilter, reqCategory, reqStartDate, reqEndDate]);

  const loadReviews = useCallback(async () => {
    const { data } = await supabase
      .from("reviews")
      .select(
        "review_id, rating, comment, created_at, customer_id, pro_id, room_id, is_hidden, is_featured_on_main",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    const userIds = Array.from(
      new Set(
        [
          ...(data || []).map((r) => r.customer_id),
          ...(data || []).map((r) => r.pro_id),
        ].filter(Boolean),
      ),
    );
    const { data: usersData } = await supabase
      .from("users")
      .select("user_id, name, nickname")
      .in("user_id", userIds.length ? userIds : [""]);
    const nameMap: Record<string, string> = {};
    (usersData || []).forEach((u) => {
      nameMap[u.user_id] = u.nickname || u.name || u.user_id.slice(0, 8);
    });
    setReviews(
      (data || []).map((r) => ({
        ...r,
        customerName:
          nameMap[r.customer_id] ||
          (adminLocale === "ko" ? "고객" : "Customer"),
        proName: nameMap[r.pro_id] || (adminLocale === "ko" ? "고수" : "Pro"),
      })),
    );
  }, []);

  // ─── User Detail Loader ───
  const loadUserDetail = useCallback(
    async (userId: string, role: "PRO" | "CUSTOMER") => {
      setUserDetail({ userId, role });
      setUserDetailTab("info");
      const det: any = {};
      // 기본 정보
      const { data: uData } = await supabase
        .from("users")
        .select("*")
        .eq("user_id", userId)
        .single();
      det.user = uData;
      if (role === "PRO") {
        const { data: allProfiles } = await supabase.rpc(
          "get_all_pro_profiles",
        );
        const pData =
          (allProfiles || []).find((p: any) => p.pro_id === userId) || null;
        det.profile = pData;
        // pro_profiles.phone fallback (users 테이블에 phone이 없는 경우 대비)
        if (pData?.phone && !det.user?.phone) {
          det.user = { ...(det.user || {}), phone: pData.phone };
        }
      }
      // Ledger
      const { data: ledger } = await supabase
        .from("cash_ledger")
        .select("*")
        .eq("pro_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);
      det.ledger = ledger || [];
      // 견적 요청/발송
      if (role === "CUSTOMER") {
        const { data: reqs } = await supabase
          .from("match_requests")
          .select(
            "request_id, status, service_type, region, created_at, match_quotes(quote_id, pro_id, price, status, created_at)",
          )
          .eq("customer_id", userId)
          .order("created_at", { ascending: false })
          .limit(30);
        det.requests = reqs || [];
      } else {
        const { data: quotes } = await supabase
          .from("match_quotes")
          .select(
            "quote_id, price, description, status, created_at, request_id",
          )
          .eq("pro_id", userId)
          .order("created_at", { ascending: false })
          .limit(30);
        det.quotes = quotes || [];
      }
      // 리뷰
      if (role === "CUSTOMER") {
        const { data: rvs } = await supabase
          .from("reviews")
          .select("review_id, rating, comment, created_at, pro_id")
          .eq("customer_id", userId)
          .order("created_at", { ascending: false });
        det.reviews = rvs || [];
      } else {
        const { data: rvs } = await supabase
          .from("reviews")
          .select("review_id, rating, comment, created_at, customer_id")
          .eq("pro_id", userId)
          .order("created_at", { ascending: false });
        det.reviews = rvs || [];
      }
      setDetailData(det);
    },
    [],
  );

  const loadSettings = useCallback(async () => {
    const { data } = await supabase
      .from("platform_settings")
      .select("key, value");
    if (data) {
      const map: Record<string, number> = {};
      data.forEach((s: any) => {
        map[s.key] = Number(s.value);
      });
      setPlatformSettings((prev) => ({ ...prev, ...map }));
      const inputs: Record<string, string> = {};
      data.forEach((s: any) => {
        inputs[s.key] = String(Number(s.value));
      });
      setSettingsInputs((prev) => ({ ...prev, ...inputs }));
    }
  }, []);

  const loadCms = useCallback(async () => {
    const { data: bData } = await supabase
      .from("cms_banners")
      .select("*")
      .order("sort_order", { ascending: true });
    if (bData) setCmsBanners(bData);
    const { data: cData } = await supabase
      .from("cms_categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (cData) setCmsCategories(cData);

    const { data: catData } = await supabase
      .from("support_categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (catData) setSupportCategories(catData);

    const { data: spData } = await supabase
      .from("support_pages")
      .select("*")
      .order("category_id", { ascending: true })
      .order("sort_order", { ascending: true });
    if (spData) setSupportPages(spData);

    const { data: lgData } = await supabase
      .from("legal_documents")
      .select("*")
      .order("document_type", { ascending: true })
      .order("created_at", { ascending: false });
    if (lgData) setLegalDocs(lgData);
  }, []);

  const loadInquiries = useCallback(
    async (page = 1) => {
      setInquiriesLoading(true);

      let q = supabase.from("inquiries").select("*");
      if (inquiriesFilter !== "all") q = q.eq("status", inquiriesFilter);
      if (inquiriesCategory !== "all") q = q.eq("category", inquiriesCategory);
      const from = (page - 1) * INQUIRIES_PAGE_SIZE;
      const to = from + INQUIRIES_PAGE_SIZE - 1;
      q = q.order("created_at", { ascending: false }).range(from, to);

      const { data, error } = await q;
      if (error || !data) {
        setInquiriesLoading(false);
        return;
      }

      // users 별도 조회 후 클라이언트 병합
      const userIds = Array.from(
        new Set(data.map((d: any) => d.user_id).filter(Boolean)),
      );
      let userMap: Record<string, any> = {};
      if (userIds.length > 0) {
        const { data: usersData } = await supabase
          .from("users")
          .select("user_id, name, nickname, phone")
          .in("user_id", userIds);
        (usersData || []).forEach((u: any) => {
          userMap[u.user_id] = u;
        });
      }

      const enriched = data.map((d: any) => ({
        ...d,
        users: userMap[d.user_id] || null,
      }));

      const filtered = inquiriesSearch.trim()
        ? enriched.filter((d: any) => {
            const keyword = inquiriesSearch.trim().toLowerCase();
            const nickname = (d.users?.nickname || "").toLowerCase();
            const name = (d.users?.name || "").toLowerCase();
            const email = (d.email || "").toLowerCase(); // inquiries 테이블에 email 컬럼이 있는 경우
            return (
              nickname.includes(keyword) ||
              name.includes(keyword) ||
              email.includes(keyword)
            );
          })
        : enriched;
      setInquiries(filtered);
      setInquiriesPage(page);

      // 전체 카운트 별도 조회
      let countQ = supabase
        .from("inquiries")
        .select("id", { count: "exact", head: true });
      if (inquiriesFilter !== "all")
        countQ = countQ.eq("status", inquiriesFilter);
      if (inquiriesCategory !== "all")
        countQ = countQ.eq("category", inquiriesCategory);
      const { count } = await countQ;
      setInquiriesTotalCount(count || 0);

      setInquiriesLoading(false);
    },
    [inquiriesFilter, inquiriesCategory, inquiriesSearch],
  );

  const loadDbCategories = useCallback(async () => {
    const { data } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (data) setDbCategories(data);
  }, []);

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isAddingCategory) {
        const { error } = await supabase.from("categories").insert({
          name: editingCategory.name,
          depth1: editingCategory.depth1,
          depth2: editingCategory.depth2,
          base_price: editingCategory.base_price,
          is_active: editingCategory.is_active,
        });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("categories")
          .update({
            base_price: editingCategory.base_price,
            is_active: editingCategory.is_active,
          })
          .eq("id", editingCategory.id);
        if (error) throw error;
      }
      setIsAddingCategory(false);
      setEditingCategory(null);
      loadDbCategories();
    } catch (e: any) {
      alert(
        (adminLocale === "ko" ? "저장 실패: " : "Save failed: ") + e.message,
      );
    }
  };

  const handleDeleteCategory = async () => {
    if (!deletingCategory) return;
    try {
      // Check Match_Requests usage
      const { data: reqUse, error: reqErr } = await supabase
        .from("match_requests")
        .select("request_id")
        .eq("category_id", deletingCategory.id)
        .limit(1);
      if (reqErr) throw reqErr;

      // Check Pro_Profiles usage (category_ids array contains)
      const { data: proUse, error: proErr } = await supabase
        .from("pro_profiles")
        .select("pro_id")
        .contains("category_ids", [deletingCategory.id])
        .limit(1);
      if (proErr) throw proErr;

      if ((reqUse && reqUse.length > 0) || (proUse && proUse.length > 0)) {
        alert(
          adminLocale === "ko"
            ? "현재 견적 요청이나 고수 프로필에서 사용 중인 카테고리이므로 삭제할 수 없습니다. 대신 [활성 상태]를 '운영 중지'로 변경해 주세요."
            : "This category is in use by quote requests or pro profiles and cannot be deleted. Please set its status to 'Inactive' instead.",
        );
        setDeletingCategory(null);
        return;
      }

      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", deletingCategory.id);
      if (error) throw error;

      setDeletingCategory(null);
      loadDbCategories();
    } catch (e: any) {
      alert(
        (adminLocale === "ko" ? "삭제 실패: " : "Delete failed: ") + e.message,
      );
    }
  };

  // ── [확장] 어뷰징 데이터 로더 (서버사이드 필터링 + limit 방어) ──
  const loadAbuseData = useCallback(async () => {
    setAbuseLoading(true);
    try {
      let q = supabase
        .from("user_penalty_stats")
        .select("*", { count: "exact" });

      // 서버사이드 필터링: 적발된 유저 or 어뷰징 대상자 전체
      if (abuseFilter === "flagged") {
        q = q.eq("is_flagged", true);
      } else {
        q = q.eq("is_abuse_target", true);
      }

      const {
        data: flaggedUsers,
        error: fetchError,
        count,
      } = await q
        .order("consecutive_noshow", { ascending: false })
        .limit(ABUSE_PAGE_SIZE);

      if (fetchError) {
        console.error("❌ [Abuse] user_penalty_stats 조회 실패:", fetchError);
        alert(
          (adminLocale === "ko"
            ? "어뷰징 데이터 조회 실패: "
            : "Abuse data load failed: ") + fetchError.message,
        );
        setAbuseData([]);
        return;
      }

      console.log(
        "✅ [Abuse] 조회된 행 수:",
        flaggedUsers?.length || 0,
        "/ 전체:",
        count,
      );

      if (flaggedUsers && flaggedUsers.length > 0) {
        const customerIds = flaggedUsers.map((f: any) => f.user_id);
        const { data: usersData } = await supabase
          .from("users")
          .select("user_id, name, nickname, status, suspension_reason")
          .in("user_id", customerIds);
        let emailMap: Record<string, string> = {};
        if (customerIds.length > 0) {
          const { data: emails } = await supabase.rpc("get_user_emails", {
            p_user_ids: customerIds,
          });
          if (emails)
            (emails as any[]).forEach((e) => {
              emailMap[e.user_id] = e.email;
            });
        }
        const userMap: Record<string, any> = {};
        (usersData || []).forEach((u) => {
          userMap[u.user_id] = { ...u, email: emailMap[u.user_id] || "" };
        });
        setAbuseData(
          flaggedUsers.map((f: any) => ({
            ...f,
            userName:
              f.nickname ||
              f.name ||
              userMap[f.user_id]?.nickname ||
              userMap[f.user_id]?.name ||
              f.user_id.slice(0, 8),
            userEmail: userMap[f.user_id]?.email || "",
            userStatus: f.status || userMap[f.user_id]?.status || "ACTIVE",
            suspensionReason: userMap[f.user_id]?.suspension_reason || "",
          })),
        );
      } else {
        setAbuseData([]);
      }
    } finally {
      setAbuseLoading(false);
    }
  }, [abuseFilter]);

  const handleUnflagConfirm = async () => {
    if (!unflagConfirmModal) return;
    const { error } = await supabase.rpc("admin_unflag_abuser", {
      target_user_id: unflagConfirmModal.userId,
    });
    setUnflagConfirmModal(null);
    if (error) {
      showToast(
        (adminLocale === "ko" ? "해제 실패: " : "Unflag failed: ") +
          error.message,
        "error",
      );
    } else {
      showToast(
        adminLocale === "ko"
          ? "패널티가 해제되었습니다."
          : "Penalty has been removed.",
        "success",
      );
      loadAbuseData();
    }
  };

  const loadSearchLogs = useCallback(async () => {
    setSearchLogsLoading(true);
    const { data, error } = await supabase.rpc("get_search_fail_stats", {
      limit_val: 50,
    });
    if (!error && data) setSearchLogs(data);
    setSearchLogsLoading(false);
  }, []);

  const loadPayoutRequests = async () => {
    setPayoutLoading(true);
    const { data, error } = await supabase
      .from("payout_requests")
      .select(
        `
                *,
                pro:pro_profiles!payout_requests_pro_id_fkey (
                    nickname,
                    phone,
                    users!pro_profiles_pro_id_fkey ( name, email )
                )
            `,
      )
      .order("requested_at", { ascending: false });
    if (!error && data) setPayoutRequests(data);
    setPayoutLoading(false);
  };

  const loadAuditLogs = async (page = 1, filter = "all") => {
    setAuditLoading(true);
    let q = supabase
      .from("admin_action_logs")
      .select(
        `
                *,
                admin:admin_id ( name, email ),
                target:target_user_id ( name, nickname, email )
            `,
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range((page - 1) * AUDIT_PAGE_SIZE, page * AUDIT_PAGE_SIZE - 1);
    if (filter === "ADMIN_ROLE_CHANGE") {
      q = q.in("action_type", ["PROMOTE_ADMIN", "REVOKE_ADMIN"]);
    } else if (filter !== "all") {
      q = q.eq("action_type", filter);
    }
    const { data, error, count } = await q;
    if (!error && data) {
      setAuditLogs(data);
      setAuditTotal(count || 0);
    }
    setAuditLoading(false);
  };

  const fetchReports = async () => {
    setReportsLoading(true);
    const { data, error } = await supabase
      .from("reports")
      .select(
        `
                id,
                reason,
                status,
                created_at,
                admin_note,
                room_id,
                reporter:reporter_id (user_id, name, nickname, role),
                reported:reported_user_id (user_id, name, nickname, role, status, suspension_type)
            `,
      )
      .order("created_at", { ascending: false })
      .limit(50);
    setReportsLoading(false);
    if (!error && data) {
      // 피신고자별 누적 신고 횟수 계산
      const countMap: Record<string, number> = {};
      data.forEach((r: any) => {
        const uid = r.reported?.user_id;
        if (uid) countMap[uid] = (countMap[uid] || 0) + 1;
      });
      // 각 report에 누적 횟수 주입
      const enriched = data.map((r: any) => ({
        ...r,
        reportedTotalCount: countMap[r.reported?.user_id] || 1,
      }));
      setReports(enriched);
    }
  };

  const fetchChatPreview = async (reportId: string, roomId: string) => {
    const { data } = await supabase
      .from("chat_messages")
      .select(
        "content, sender_id, created_at, message_type, sender:sender_id(name, nickname)",
      )
      .eq("room_id", roomId)
      .order("created_at", { ascending: false })
      .limit(30);
    setChatPreview({ reportId, messages: (data || []).reverse() });
  };

  const handleSuspend = async () => {
    if (!reportSuspendModal || !reportSuspendReason.trim()) return;
    const activeReport = reports.find(
      (r) =>
        r.reported?.user_id === reportSuspendModal.userId &&
        r.status === "pending",
    );
    const reportUserName = activeReport
      ? activeReport.reported?.nickname ||
        activeReport.reported?.name ||
        reportSuspendModal.userId
      : reportSuspendModal.userId;
    const activeReportId = activeReport?.id;
    setSuspendSubmitting(true);
    const updateData: any = {
      status: suspendType === "warning" ? "ACTIVE" : "SUSPENDED",
      suspension_type: suspendType,
      suspension_reason: reportSuspendReason.trim(),
      suspended_until:
        suspendType === "temporary"
          ? new Date(
              Date.now() + suspendDays * 24 * 60 * 60 * 1000,
            ).toISOString()
          : null,
    };
    const { error: userError } = await supabase
      .from("users")
      .update(updateData)
      .eq("user_id", reportSuspendModal.userId);
    if (userError) {
      showToast(
        (adminLocale === "ko" ? "제재 처리 실패: " : "Sanction failed: ") +
          userError.message,
        "error",
      );
      setSuspendSubmitting(false);
      return;
    }
    if (activeReportId) {
      await supabase
        .from("reports")
        .update({
          status: "reviewed",
          admin_note: reportSuspendReason.trim(),
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", activeReportId);
    }
    setSuspendSubmitting(false);
    setReportSuspendModal(null);
    setReportSuspendReason("");
    setSuspendType("warning");
    setSuspendDays(1);

    // 제재 알림 + 채팅방 시스템 메시지 발송
    const targetReport = reports.find(
      (r) => r.reported?.user_id === reportSuspendModal?.userId,
    );
    const targetRoomId = targetReport?.room_id ?? activeReport?.room_id;
    console.log("[handleSuspend] activeReport:", activeReport);
    console.log("[handleSuspend] targetReport from reports:", targetReport);
    console.log("[handleSuspend] targetRoomId resolved:", targetRoomId);
    // 제재 완료 시 채팅방 CLOSED 처리
    if (targetRoomId) {
      const { error: roomError } = await supabase
        .from("chat_rooms")
        .update({ status: "CLOSED" })
        .eq("room_id", targetRoomId);
      console.log(
        "[handleSuspend] chat_rooms CLOSED result:",
        roomError ? roomError.message : "success",
      );
    }
    const targetUserId = reportSuspendModal.userId;
    const suspendLabel =
      suspendType === "warning"
        ? adminLocale === "ko"
          ? "경고"
          : "Warning"
        : suspendType === "temporary"
          ? adminLocale === "ko"
            ? `${suspendDays}일 임시정지`
            : `${suspendDays}-day suspension`
          : adminLocale === "ko"
            ? "영구정지"
            : "Permanent ban";

    // 1. 앱 알림 발송
    await supabase.from("notifications").insert({
      user_id: targetUserId,
      sender_id: adminId,
      type: "SYSTEM",
      message:
        adminLocale === "ko"
          ? `[관리자] 귀하의 계정에 ${suspendLabel} 처리가 되었습니다. 사유: ${reportSuspendReason}`
          : `[Admin] Your account has been ${suspendLabel}. Reason: ${reportSuspendReason}`,
      reference_id: targetRoomId || null,
      is_read: false,
    });

    // 2. 채팅방 시스템 메시지 발송
    if (targetRoomId) {
      // ✅ 추가: SYSTEM_REVIEWED — 피신고자 차단용
      await supabase.from("chat_messages").insert({
        room_id: targetRoomId,
        sender_id: adminId,
        receiver_id: targetUserId,
        content: "ROOM_REVIEWED_BY_ADMIN",
        message_type: "SYSTEM_REVIEWED",
      });

      // ✅ 추가: SYSTEM_CLOSE — 채팅방 전체 종료용
      await supabase.from("chat_messages").insert({
        room_id: targetRoomId,
        sender_id: adminId,
        receiver_id: null,
        content: "ROOM_CLOSED_BY_ADMIN",
        message_type: "SYSTEM_CLOSE",
      });

      const systemMsg =
        suspendType === "warning"
          ? adminLocale === "ko"
            ? `🚨 [관리자] 귀하의 계정에 경고가 부과되었습니다.\n사유: ${reportSuspendReason}\n반복 위반 시 정지 처리될 수 있습니다.`
            : `🚨 [Admin] A warning has been issued to your account.\nReason: ${reportSuspendReason}\nRepeated violations may result in suspension.`
          : suspendType === "temporary"
            ? adminLocale === "ko"
              ? `🚫 [관리자] 귀하의 계정이 ${suspendDays}일간 임시정지 처리되었습니다.\n사유: ${reportSuspendReason}`
              : `🚫 [Admin] Your account has been suspended for ${suspendDays} days.\nReason: ${reportSuspendReason}`
            : adminLocale === "ko"
              ? `🚫 [관리자] 귀하의 계정이 영구정지 처리되었습니다.\n사유: ${reportSuspendReason}`
              : `🚫 [Admin] Your account has been permanently banned.\nReason: ${reportSuspendReason}`;

      // 피신고자에게 제재 메시지 (본인만 보임)
      await supabase.from("chat_messages").insert({
        room_id: targetRoomId,
        sender_id: adminId,
        receiver_id: targetUserId,
        content: systemMsg,
        message_type: "SYSTEM_PRIVATE",
      });

      // 신고자에게 처리완료 메시지 (본인만 보임)
      if (activeReport?.reporter?.user_id) {
        await supabase.from("chat_messages").insert({
          room_id: targetRoomId,
          sender_id: adminId,
          receiver_id: activeReport.reporter.user_id,
          content:
            adminLocale === "ko"
              ? `✅ [관리자] 신고하신 내용이 검토되어 처리 완료되었습니다.\n해당 사용자에게 ${suspendLabel} 조치가 취해졌습니다.`
              : `✅ [Admin] Your report has been reviewed.\nThe user has received a ${suspendLabel} action.`,
          message_type: "SYSTEM_PRIVATE",
        });
      }
    }

    // 3. 신고자에게 처리 완료 알림 발송
    if (activeReport?.reporter?.user_id) {
      await supabase.from("notifications").insert({
        user_id: activeReport.reporter.user_id,
        sender_id: adminId,
        type: "SYSTEM",
        message:
          adminLocale === "ko"
            ? `✅ 신고하신 내용이 검토되어 처리 완료되었습니다.`
            : `✅ Your report has been reviewed and processed.`,
        reference_id: targetRoomId || null,
        is_read: false,
      });
    }

    showToast(
      adminLocale === "ko"
        ? `✅ ${reportUserName}님 제재 완료`
        : `✅ ${reportUserName} sanctioned`,
      "success",
      true,
    );
    fetchReports();
  };

  useEffect(() => {
    if (!authorized) return;
    // ─── 읽음 마커 upsert ───
    const markerKeys: Record<string, string> = {
      inquiries: "inquiries",
      abuse: "abuse",
      reports: "reports",
      payout: "payout",
    };
    if (markerKeys[tab]) {
      supabase
        .rpc("upsert_admin_read_marker", { p_marker_key: markerKeys[tab] })
        .then(() => {
          setUnreadCounts((prev) => ({ ...prev, [tab]: 0 }));
          prevUnreadRef.current = { ...prevUnreadRef.current, [tab]: 0 };
        });
    }
    if (tab === "dashboard") loadDashboard();
    if (tab === "ledger") {
      setLedgerPage(1);
      loadLedger(1, ledgerCategory, ledgerPeriod, ledgerSearch);
    }
    if (tab === "pro") loadPros();
    if (tab === "customer") loadCustomers();
    if (tab === "quotes") loadRequests();
    if (tab === "reviews") loadReviews();
    if (tab === "admin_mgmt") loadAdmins();
    if (tab === "settings") loadSettings();
    if (tab === "cms") loadCms();
    if (tab === "inquiries") {
      setInquiriesPage(1);
      loadInquiries(1);
    }
    if (tab === "categories") loadDbCategories();
    if (tab === "search_logs") loadSearchLogs();
    if (tab === "abuse") loadAbuseData();
    if (tab === "reports") fetchReports();
    if (tab === "payout") loadPayoutRequests();
    if (tab === "audit_log") {
      setAuditPage(1);
      loadAuditLogs(1, auditFilter);
    }
  }, [
    tab,
    authorized,
    loadDashboard,
    loadLedger,
    loadPros,
    loadCustomers,
    loadRequests,
    loadReviews,
    loadAdmins,
    loadSettings,
    loadCms,
    loadInquiries,
    loadDbCategories,
    loadSearchLogs,
    loadAbuseData,
  ]);

  // CS 채팅 내역 초기 로드 (selectedRequest 변경 시)
  useEffect(() => {
    if (!selectedRequest?.request_id) return;
    const CS_CHAT_PAGE_SIZE = 30;
    setCsChatRoomId(undefined);
    setCsChatMessages([]);
    setCsChatHasMore(false);
    setCsChatOffset(0);
    setCsChatLoading(true);
    (async () => {
      try {
        const { data: roomData } = await supabase
          .from("chat_rooms")
          .select("room_id")
          .eq("request_id", selectedRequest.request_id)
          .maybeSingle();
        if (!roomData) {
          setCsChatRoomId(null);
          return;
        }
        setCsChatRoomId(roomData.room_id);
        const { data: msgs } = await supabase
          .from("chat_messages")
          .select(
            "message_id, content, created_at, sender_id, sender:users!sender_id(name, nickname)",
          )
          .eq("room_id", roomData.room_id)
          .order("created_at", { ascending: false })
          .range(0, CS_CHAT_PAGE_SIZE - 1);
        const fetched = msgs || [];
        setCsChatMessages(fetched);
        setCsChatOffset(fetched.length);
        setCsChatHasMore(fetched.length === CS_CHAT_PAGE_SIZE);
      } finally {
        setCsChatLoading(false);
      }
    })();
  }, [selectedRequest?.request_id]);

  // ─── Actions ───

  const handleMapSearchTag = async (keyword: string) => {
    const category = selectedCategoryMapping[keyword];
    if (!category)
      return alert(
        adminLocale === "ko"
          ? "매핑할 카테고리를 먼저 선택해주세요."
          : "Please select a category to map first.",
      );
    if (
      !window.confirm(
        adminLocale === "ko"
          ? `'${keyword}' 단어를 '${category}' 카테고리의 동의어(search_tags)에 추가하고 로그에서 즉시 삭제하시겠습니까?`
          : `Add '${keyword}' as a synonym for '${category}' and delete from logs?`,
      )
    )
      return;

    const { error } = await supabase.rpc("map_search_tag_to_category", {
      target_keyword: keyword,
      target_category: category,
    });

    if (error)
      return alert(
        (adminLocale === "ko" ? "매핑 실패: " : "Mapping failed: ") +
          error.message,
      );

    setSearchLogs((prev) => prev.filter((log) => log.keyword !== keyword));
    alert(
      adminLocale === "ko"
        ? "매핑 및 로그 삭제가 완료되었습니다."
        : "Mapping and log deletion complete.",
    );
  };

  const handleIgnoreSearchKeyword = async (keyword: string) => {
    if (
      !window.confirm(
        adminLocale === "ko"
          ? `'${keyword}' 로그를 영구 삭제(무시)하시겠습니까?`
          : `Permanently delete '${keyword}' log?`,
      )
    )
      return;

    const { error } = await supabase.rpc("ignore_search_fail_keyword", {
      target_keyword: keyword,
    });

    if (error)
      return alert(
        (adminLocale === "ko" ? "삭제 실패: " : "Delete failed: ") +
          error.message,
      );

    setSearchLogs((prev) => prev.filter((log) => log.keyword !== keyword));
  };

  const handleReplyImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = 5 - replyImages.length;
    if (remaining <= 0) {
      showToast(
        adminLocale === "ko"
          ? "이미지는 최대 5장까지 첨부할 수 있습니다."
          : "Maximum 5 images allowed.",
        "error",
      );
      return;
    }
    const selected = files.slice(0, remaining);
    setReplyImages((prev) => [...prev, ...selected]);
    selected.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) =>
        setReplyImagePreviews((prev) => [...prev, ev.target?.result as string]);
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const handleRemoveReplyImage = (index: number) => {
    setReplyImages((prev) => prev.filter((_, i) => i !== index));
    setReplyImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadReplyImages = async (files: File[]): Promise<string[]> => {
    const urls: string[] = [];
    for (const file of files) {
      const optimizedFile = await optimizeImage(file, 1920, 1080, 0.8);
      const fileName = `reply_${Date.now()}_${Math.random().toString(36).slice(2)}.webp`;
      const { error: upErr } = await supabase.storage
        .from("quote_images")
        .upload(`inquiries/replies/${fileName}`, optimizedFile);
      if (upErr)
        throw new Error(
          (adminLocale === "ko"
            ? "이미지 업로드 실패: "
            : "Image upload failed: ") + upErr.message,
        );
      const {
        data: { publicUrl },
      } = supabase.storage
        .from("quote_images")
        .getPublicUrl(`inquiries/replies/${fileName}`);
      urls.push(publicUrl);
    }
    return urls;
  };

  const handleSaveInquiryReply = async () => {
    if (!selectedInquiry || !replyContent.trim()) return;
    setReplySaving(true);
    let replyImageUrls: string[] = [];
    if (replyImages.length > 0) {
      try {
        replyImageUrls = await uploadReplyImages(replyImages);
      } catch (err: any) {
        setReplySaving(false);
        showToast(err.message, "error");
        return;
      }
    }

    const { error } = await supabase
      .from("inquiries")
      .update({
        admin_reply: replyContent,
        admin_reply_images: replyImageUrls,
        status: "resolved",
      })
      .eq("id", selectedInquiry.id);

    if (error) {
      setReplySaving(false);
      showToast(
        adminLocale === "ko"
          ? "답변 저장에 실패했습니다."
          : "Failed to save reply.",
        "error",
      );
      return;
    }

    // 작성자에게 앱 알림 발송
    await supabase.from("notifications").insert({
      user_id: selectedInquiry.user_id,
      sender_id: adminId,
      type: "SYSTEM",
      message:
        adminLocale === "ko"
          ? `✅ 1:1 문의 답변이 등록되었습니다. [${selectedInquiry.title}]`
          : `✅ Your inquiry has been answered. [${selectedInquiry.title}]`,
      reference_id: selectedInquiry.id,
      is_read: false,
    });

    setReplySaving(false);
    showToast(
      adminLocale === "ko"
        ? "답변이 성공적으로 등록되었습니다."
        : "Reply submitted successfully.",
      "success",
    );
    setSelectedInquiry(null);
    setReplyContent("");
    setReplyImages([]);
    setReplyImagePreviews([]);
    loadInquiries();
  };

  const handleUpdateInquiryStatus = async (
    inquiryId: string,
    newStatus: "pending" | "in_progress" | "resolved",
  ) => {
    setInquiryStatusUpdating(true);
    const { error } = await supabase
      .from("inquiries")
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq("id", inquiryId);
    if (error) {
      showToast(
        adminLocale === "ko"
          ? "상태 변경에 실패했습니다."
          : "Failed to change status.",
        "error",
      );
      setInquiryStatusUpdating(false);
      return;
    }
    setInquiries((prev) =>
      prev.map((iq) =>
        iq.id === inquiryId ? { ...iq, status: newStatus } : iq,
      ),
    );
    if (selectedInquiry?.id === inquiryId) {
      setSelectedInquiry((prev: any) =>
        prev ? { ...prev, status: newStatus } : prev,
      );
    }
    showToast(
      adminLocale === "ko" ? "상태가 변경되었습니다." : "Status changed.",
      "success",
    );
    setInquiryStatusUpdating(false);
  };

  // 문서 영어 칸(title_en/content_en, 2026-12-06 추가): 객체에 키가 있을 때만 보낸다.
  // DB 칸이 생기기 전(SQL 실행 전)에 열어 둔 문서는 키가 없으므로 기존 저장이 그대로 동작한다.
  const englishDocFields = (doc: Record<string, unknown>) => ({
    ...("title_en" in doc ? { title_en: doc.title_en || null } : {}),
    ...("content_en" in doc ? { content_en: doc.content_en || null } : {}),
  });

  const handleSaveSupportPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupportPage) return;

    const { error } = await supabase
      .from("support_pages")
      .update({
        title: editingSupportPage.title,
        content: editingSupportPage.content,
        is_active: editingSupportPage.is_active,
        category_id: editingSupportPage.category_id,
        slug: editingSupportPage.slug,
        ...englishDocFields(editingSupportPage),
      })
      .eq("id", editingSupportPage.id);

    if (error) {
      alert(
        (adminLocale === "ko" ? "저장 중 오류 발생: " : "Error saving: ") +
          error.message,
      );
    } else {
      alert(
        adminLocale === "ko"
          ? "성공적으로 저장되었습니다."
          : "Saved successfully.",
      );
      setSupportPages((prev) =>
        prev.map((p) =>
          p.id === editingSupportPage.id ? editingSupportPage : p,
        ),
      );
      setEditingSupportPage(null);
    }
  };

  const handleSaveLegalDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLegalDoc) return;

    const isNewVersion = !editingLegalDoc.id;

    let error;
    if (isNewVersion) {
      const { error: insertErr } = await supabase
        .from("legal_documents")
        .insert({
          document_type: editingLegalDoc.document_type,
          version: editingLegalDoc.version,
          title: editingLegalDoc.title,
          content: editingLegalDoc.content,
          effective_date: editingLegalDoc.effective_date,
          is_active: editingLegalDoc.is_active,
          ...englishDocFields(editingLegalDoc),
        });
      error = insertErr;
    } else {
      const { error: updateErr } = await supabase
        .from("legal_documents")
        .update({
          title: editingLegalDoc.title,
          content: editingLegalDoc.content,
          effective_date: editingLegalDoc.effective_date,
          is_active: editingLegalDoc.is_active,
          version: editingLegalDoc.version,
          ...englishDocFields(editingLegalDoc),
        })
        .eq("id", editingLegalDoc.id);
      error = updateErr;
    }

    if (error) {
      alert(
        (adminLocale === "ko" ? "저장 중 오류 발생: " : "Error saving: ") +
          error.message,
      );
    } else {
      alert(
        adminLocale === "ko"
          ? "성공적으로 저장되었습니다."
          : "Saved successfully.",
      );
      loadCms();
      setEditingLegalDoc(null);
    }
  };

  const toggleSuspend = (userId: string, curStatus: string, isPro: boolean) => {
    const next = curStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    if (next === "SUSPENDED") {
      // 정지 시 사유 입력 모달 표시
      setSuspendReasonModal({
        isOpen: true,
        userId,
        currentStatus: curStatus,
        isPro,
        reason: "",
      });
    } else {
      // 해제 시 사유 입력 모달 표시
      setSuspendReasonModal({
        isOpen: true,
        userId,
        currentStatus: curStatus,
        isPro,
        reason: "",
      });
    }
  };

  const executeSuspendToggle = async (
    userId: string,
    curStatus: string,
    isPro: boolean,
    reason: string,
  ) => {
    const next = curStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const { error } = await supabase
      .from("users")
      .update({
        status: next,
        suspension_reason: next === "SUSPENDED" ? reason : null,
      })
      .eq("user_id", userId);

    if (error) {
      setModal({
        type: "error",
        title: adminLocale === "ko" ? "처리 실패" : "Action Failed",
        message: error.message,
      });
      return;
    }

    // 감사 로그 기록
    const {
      data: { session },
    } = await supabase.auth.getSession();
    await supabase.from("admin_action_logs").insert({
      target_user_id: userId,
      admin_id: session?.user?.id,
      action_type: next === "SUSPENDED" ? "SUSPEND" : "UNSUSPEND",
      reason: reason,
    });

    setModal({
      type: "success",
      title:
        next === "SUSPENDED"
          ? adminLocale === "ko"
            ? "정지 완료"
            : "Suspended"
          : adminLocale === "ko"
            ? "정지 해제 완료"
            : "Unsuspended",
      message:
        adminLocale === "ko"
          ? `계정이 ${next === "SUSPENDED" ? "정지" : "활성화"} 되었습니다.`
          : `Account has been ${next === "SUSPENDED" ? "suspended" : "activated"}.`,
    });

    // 목록 상태 업데이트
    if (isPro) {
      setPros((prev) =>
        prev.map((p) => (p.pro_id === userId ? { ...p, status: next } : p)),
      );
    } else {
      setCustomers((prev) =>
        prev.map((c) => (c.user_id === userId ? { ...c, status: next } : c)),
      );
    }
  };

  const handleCashAction = async () => {
    if (!cashModal || !cashAmount || Number(cashAmount) <= 0) {
      setModal({
        type: "error",
        title: adminLocale === "ko" ? "입력 오류" : "Input Error",
        message:
          adminLocale === "ko"
            ? "유효한 금액을 입력하세요."
            : "Please enter a valid amount.",
      });
      return;
    }
    setCashProcessing(true);
    const { pro, type } = cashModal;
    const amt = Number(cashAmount);
    const txType = type === "charge" ? "ADMIN_CHARGE" : "ADMIN_REFUND";

    // ── 단일 원자적 RPC 호출 (롤백 방어) ──
    const { data: rpcResult, error: rpcError } = await supabase.rpc(
      "admin_manage_cash",
      {
        p_admin_id: adminId,
        p_target_pro_id: pro.pro_id,
        p_amount: amt,
        p_tx_type: txType,
        p_description:
          cashDesc ||
          (type === "charge"
            ? adminLocale === "ko"
              ? "관리자 수동 충전"
              : "Admin manual top-up"
            : adminLocale === "ko"
              ? "관리자 수동 환불/차감"
              : "Admin manual refund/deduction"),
        p_cash_type: cashType, // [보너스 캐시 확장] 'REAL' 또는 'BONUS'
      },
    );

    if (rpcError) {
      setModal({
        type: "error",
        title: adminLocale === "ko" ? "트랜잭션 실패" : "Transaction Failed",
        message:
          (adminLocale === "ko" ? "전체 롤백됨: " : "Rolled back: ") +
          rpcError.message,
      });
      setCashProcessing(false);
      return;
    }

    const newBal =
      rpcResult?.new_balance ??
      pro.current_cash + (type === "charge" ? amt : -amt);
    setPros((p) =>
      p.map((x) =>
        x.pro_id === pro.pro_id ? { ...x, current_cash: newBal } : x,
      ),
    );

    // ── 감사 로그 기록 ──
    const { error: logErr } = await supabase.from("admin_action_logs").insert({
      target_user_id: pro.pro_id,
      admin_id: adminId,
      action_type: type === "charge" ? "CASH_CHARGE" : "CASH_REFUND",
      reason:
        adminLocale === "ko"
          ? `${cashType === "BONUS" ? "[보너스] " : "[유상] "}₱${amt.toLocaleString()} ${type === "charge" ? "충전" : "환불/차감"} — ${cashDesc || "사유 없음"}`
          : `${cashType === "BONUS" ? "[Bonus] " : "[Paid] "}${amt.toLocaleString()} credits ${type === "charge" ? "Top-up" : "Refund/Deduction"} — ${cashDesc || "No reason"}`,
    });
    if (logErr) console.error("❌ 캐시 감사 로그 실패:", logErr);

    setCashModal(null);
    setCashAmount("");
    setCashDesc("");
    setCashProcessing(false);
    setCashType("REAL");
    setModal({
      type: "success",
      title: adminLocale === "ko" ? "처리 완료" : "Complete",
      message:
        adminLocale === "ko"
          ? `${cashType === "BONUS" ? "🎁 보너스 " : ""}₱${fmtNum(amt)} ${type === "charge" ? "충전" : "환불/차감"} 완료 (원자적 트랜잭션 + 원장 기록 완료)`
          : `${cashType === "BONUS" ? "🎁 Bonus " : ""}${fmtNum(amt)} credits ${type === "charge" ? "top-up" : "refund/deduction"} complete (atomic transaction + ledger recorded)`,
    });
  };

  const toggleReviewFeatured = async (
    reviewId: number,
    curFeatured: boolean,
  ) => {
    const action = curFeatured
      ? adminLocale === "ko"
        ? "메인 노출 제외"
        : "Remove from main"
      : adminLocale === "ko"
        ? "메인 노출"
        : "Feature on main";
    if (
      !window.confirm(
        adminLocale === "ko"
          ? `이 리뷰를 ${action} 처리하겠습니까?\n(실제 메인에는 평점 4.5 이상이고 길이가 50자 이상인 경우에만 노출됩니다.)`
          : `${action} this review?\n(Only reviews with 4.5+ rating and 50+ characters are shown on main.)`,
      )
    )
      return;
    await supabase
      .from("reviews")
      .update({ is_featured_on_main: !curFeatured })
      .eq("review_id", reviewId);
    setReviews((r) =>
      r.map((x) =>
        x.review_id === reviewId
          ? { ...x, is_featured_on_main: !curFeatured }
          : x,
      ),
    );
    // ── 감사 로그 기록 ──
    const { error: logErr } = await supabase.from("admin_action_logs").insert({
      target_user_id: null,
      admin_id: adminId,
      action_type: "REVIEW_FEATURE",
      reason: `Review ID ${reviewId} — ${action}`,
    });
    if (logErr) console.error("❌ 리뷰 메인노출 감사 로그 실패:", logErr);
  };

  const toggleReviewHidden = async (reviewId: number, curHidden: boolean) => {
    const action = curHidden
      ? adminLocale === "ko"
        ? "복원"
        : "Restore"
      : adminLocale === "ko"
        ? "블라인드"
        : "Blind";
    if (
      !window.confirm(
        adminLocale === "ko"
          ? `이 리뷰를 ${action} 처리하겠습니까?`
          : `${action} this review?`,
      )
    )
      return;
    await supabase
      .from("reviews")
      .update({ is_hidden: !curHidden })
      .eq("review_id", reviewId);
    setReviews((r) =>
      r.map((x) =>
        x.review_id === reviewId ? { ...x, is_hidden: !curHidden } : x,
      ),
    );
    // ── 감사 로그 기록 ──
    const { error: logErr } = await supabase.from("admin_action_logs").insert({
      target_user_id: null,
      admin_id: adminId,
      action_type: "REVIEW_BLIND",
      reason: `Review ID ${reviewId} — ${action}`,
    });
    if (logErr) console.error("❌ 리뷰 블라인드 감사 로그 실패:", logErr);
  };

  const deleteReview = async (reviewId: number) => {
    if (
      !window.confirm(
        adminLocale === "ko"
          ? "이 리뷰를 영구 삭제하겠습니까? 이 작업은 되돌릴 수 없습니다."
          : "Permanently delete this review? This cannot be undone.",
      )
    )
      return;
    await supabase.from("reviews").delete().eq("review_id", reviewId);
    setReviews((r) => r.filter((x) => x.review_id !== reviewId));
    // ── 감사 로그 기록 ──
    const { error: logErr } = await supabase.from("admin_action_logs").insert({
      target_user_id: null,
      admin_id: adminId,
      action_type: "REVIEW_DELETE",
      reason: `Review ID ${reviewId} permanently deleted`,
    });
    if (logErr) console.error("❌ 리뷰 삭제 감사 로그 실패:", logErr);
  };

  // ─── CS Control Mode Actions ───

  const handleSelectRequest = async (r: any) => {
    setSelectedRequest(r);
    setCsContactInfo(null);
    setChatLogs([]);

    // Lazy load contacts explicitly to bypass masking for admins
    const customerId = r.customer_id;
    let proId: string | null = null;
    const acceptedQuote = (r.match_quotes || []).find(
      (mq: any) => mq.status === "ACCEPTED",
    );
    if (acceptedQuote) proId = acceptedQuote.pro_id;

    const idsToFetch = [customerId];
    if (proId) idsToFetch.push(proId);

    const { data: usersData } = await supabase
      .from("users")
      .select("user_id, name, nickname, email, phone")
      .in("user_id", idsToFetch);

    const cData = (usersData || []).find((u) => u.user_id === customerId);
    const pData = proId
      ? (usersData || []).find((u) => u.user_id === proId)
      : null;

    let pProfile = null;
    if (proId) {
      const { data: profData } = await supabase.rpc("get_all_pro_profiles");
      pProfile = (profData || []).find((p: any) => p.pro_id === proId);
    }

    setCsContactInfo({
      customer: cData || {
        nickname: r.customerName,
        email: adminLocale === "ko" ? "가져오기 실패" : "Load failed",
      },
      pro: proId
        ? {
            ...(pData || {}),
            phone:
              pProfile?.phone ||
              pData?.phone ||
              (adminLocale === "ko" ? "번호 없음" : "No phone"),
          }
        : null,
    });

    // Load Chat logs if room exists
    if (proId) {
      const { data: roomData } = await supabase
        .from("chat_rooms")
        .select("room_id")
        .eq("request_id", r.request_id)
        .eq("customer_id", customerId)
        .eq("pro_id", proId)
        .maybeSingle();
      if (roomData) {
        const { data: messages } = await supabase
          .from("chat_messages")
          .select("*")
          .eq("room_id", roomData.room_id)
          .order("created_at", { ascending: false })
          .limit(200);
        setChatLogs(messages || []);
      }
    }
  };

  const handleOpenProDetail = async (proId: string) => {
    setProDetailModal({ proId });
    setProDetailData(null);
    setProDetailLoading(true);
    setProDetailTab("info");
    setProDetailTabData({});
    setProDetailLedgerOffset(0);
    setProDetailLedgerHasMore(false);
    try {
      // 기본 유저 정보
      const { data: uData } = await supabase
        .from("users")
        .select(
          "user_id, name, nickname, phone, status, created_at, avatar_url",
        )
        .eq("user_id", proId)
        .single();

      // 프로 프로필 (RPC)
      const { data: allProfiles } = await supabase.rpc("get_all_pro_profiles");
      const pData =
        (allProfiles || []).find((p: any) => p.pro_id === proId) || null;

      // 이메일 (RPC)
      const { data: emails } = await supabase.rpc("get_user_emails", {
        p_user_ids: [proId],
      });
      const email = (emails as any[])?.[0]?.email || "";

      setProDetailData({
        ...uData,
        phone: uData?.phone || pData?.phone || "", // pro_profiles.phone fallback
        email,
        current_cash: pData?.current_cash ?? 0,
        bonus_cash: pData?.bonus_cash ?? 0,
        is_verified: pData?.is_verified ?? false,
        is_phone_verified: pData?.is_phone_verified ?? false,
        services: pData?.services || [],
        region: pData?.region || "",
        facebook_url: pData?.facebook_url || "",
        average_rating: pData?.average_rating ?? 0,
        review_count: pData?.review_count ?? 0,
      });
    } finally {
      setProDetailLoading(false);
    }
  };

  const handleProDetailTabChange = async (
    newTab: "info" | "ledger" | "quotes" | "reviews",
    proId: string,
  ) => {
    setProDetailTab(newTab);
    if (newTab === "info") return;
    if ((proDetailTabData as any)[newTab]) return; // 캐시된 데이터 재사용
    setProDetailTabLoading(true);
    try {
      if (newTab === "ledger") {
        const PAGE = 20;
        const { data } = await supabase
          .from("cash_ledger")
          .select("*")
          .eq("pro_id", proId)
          .order("created_at", { ascending: false })
          .limit(PAGE + 1);
        const hasMore = (data || []).length > PAGE;
        setProDetailTabData((prev) => ({
          ...prev,
          ledger: (data || []).slice(0, PAGE),
        }));
        setProDetailLedgerOffset(PAGE);
        setProDetailLedgerHasMore(hasMore);
      } else if (newTab === "quotes") {
        const { data } = await supabase
          .from("match_quotes")
          .select(
            "quote_id, price, description, status, created_at, request_id",
          )
          .eq("pro_id", proId)
          .order("created_at", { ascending: false })
          .limit(30);
        setProDetailTabData((prev) => ({ ...prev, quotes: data || [] }));
      } else if (newTab === "reviews") {
        const { data } = await supabase
          .from("reviews")
          .select("review_id, rating, comment, created_at, customer_id")
          .eq("pro_id", proId)
          .order("created_at", { ascending: false })
          .limit(30);
        setProDetailTabData((prev) => ({ ...prev, reviews: data || [] }));
      }
    } finally {
      setProDetailTabLoading(false);
    }
  };

  const handleProDetailLedgerMore = async (proId: string) => {
    if (!proDetailLedgerHasMore || proDetailTabLoading) return;
    setProDetailTabLoading(true);
    try {
      const PAGE = 20;
      const { data } = await supabase
        .from("cash_ledger")
        .select("*")
        .eq("pro_id", proId)
        .order("created_at", { ascending: false })
        .range(proDetailLedgerOffset, proDetailLedgerOffset + PAGE);
      const fetched = data || [];
      const hasMore = fetched.length > PAGE;
      setProDetailTabData((prev) => ({
        ...prev,
        ledger: [...(prev.ledger || []), ...fetched.slice(0, PAGE)],
      }));
      setProDetailLedgerOffset((prev) => prev + PAGE);
      setProDetailLedgerHasMore(hasMore);
    } finally {
      setProDetailTabLoading(false);
    }
  };

  const CS_CHAT_PAGE_SIZE = 30;

  const handleOpenCsChat = async (
    proId: string,
    proName: string,
    requestId: string,
    customerId: string,
    customerName: string,
  ) => {
    setCsChatModal({ proName, customerName, customerId });
    setCsChatRoomId(undefined);
    setCsChatMessages([]);
    setCsChatHasMore(false);
    setCsChatOffset(0);
    setCsChatLoading(true);
    try {
      const { data: roomData } = await supabase
        .from("chat_rooms")
        .select("room_id")
        .eq("request_id", requestId)
        .eq("pro_id", proId)
        .eq("customer_id", customerId)
        .maybeSingle();
      if (!roomData) {
        setCsChatRoomId(null);
        return;
      }
      setCsChatRoomId(roomData.room_id);
      const { data: msgs } = await supabase
        .from("chat_messages")
        .select(
          "message_id, content, created_at, sender_id, sender:users!sender_id(name, nickname)",
        )
        .eq("room_id", roomData.room_id)
        .order("created_at", { ascending: false })
        .range(0, CS_CHAT_PAGE_SIZE - 1);
      const fetched = msgs || [];
      setCsChatMessages(fetched);
      setCsChatOffset(fetched.length);
      setCsChatHasMore(fetched.length === CS_CHAT_PAGE_SIZE);
    } finally {
      setCsChatLoading(false);
    }
  };

  const loadCsChatMore = async () => {
    if (!csChatRoomId || csChatLoading) return;
    setCsChatLoading(true);
    try {
      const { data: msgs } = await supabase
        .from("chat_messages")
        .select(
          "message_id, content, created_at, sender_id, sender:users!sender_id(name, nickname)",
        )
        .eq("room_id", csChatRoomId)
        .order("created_at", { ascending: false })
        .range(csChatOffset, csChatOffset + CS_CHAT_PAGE_SIZE - 1);
      const fetched = msgs || [];
      setCsChatMessages((prev) => [...prev, ...fetched]);
      setCsChatOffset((prev) => prev + fetched.length);
      setCsChatHasMore(fetched.length === CS_CHAT_PAGE_SIZE);
    } finally {
      setCsChatLoading(false);
    }
  };

  const handleForceCancelMatch = async () => {
    if (!selectedRequest) return;
    const confirmMsg =
      adminLocale === "ko"
        ? "정말로 이 매칭을 강제 취소하시겠습니까?\n이 작업은 'CANCELED_BY_ADMIN' 상태로 기록되며 복구할 수 없습니다."
        : "Force cancel this match?\nThis will be recorded as 'CANCELED_BY_ADMIN' and cannot be undone.";
    if (!window.confirm(confirmMsg)) return;

    // DB Migration required for CANCELED_BY_ADMIN in request_status
    const { error } = await supabase
      .from("match_requests")
      .update({
        status: "CANCELED_BY_ADMIN",
      })
      .eq("request_id", selectedRequest.request_id);

    if (error) {
      alert(
        (adminLocale === "ko" ? "강제 취소 실패: " : "Force cancel failed: ") +
          error.message,
      );
    } else {
      alert(
        adminLocale === "ko"
          ? "매칭이 강제 취소되었습니다."
          : "Match has been force-cancelled.",
      );
      setSelectedRequest({ ...selectedRequest, status: "CANCELED_BY_ADMIN" });
      setRequests((prev) =>
        prev.map((req) =>
          req.request_id === selectedRequest.request_id
            ? { ...req, status: "CANCELED_BY_ADMIN" }
            : req,
        ),
      );
    }
  };

  const handleSuspendUserWithReason = async () => {
    if (!suspendModal || !suspendModal.isOpen) return;
    const nextStatus =
      suspendModal.currentStatus === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";

    if (
      nextStatus === "SUSPENDED" &&
      (!suspendReason || suspendReason.trim().length < 5)
    ) {
      alert(
        adminLocale === "ko"
          ? "정지 사유를 5자 이상 입력해주세요 (감사 로그용)."
          : "Please enter a reason (min 5 chars) for the audit log.",
      );
      return;
    }

    const { error } = await supabase
      .from("users")
      .update({
        status: nextStatus,
        suspension_reason: nextStatus === "SUSPENDED" ? suspendReason : null,
      })
      .eq("user_id", suspendModal.userId);

    if (error) {
      alert(
        (adminLocale === "ko"
          ? "유저 상태 변경 실패: "
          : "User status change failed: ") + error.message,
      );
    } else {
      // ── [확장] 제재 이력 Audit Log INSERT (동기 await — 에러 즉시 표출) ──
      const { error: logErr } = await supabase
        .from("admin_action_logs")
        .insert({
          target_user_id: suspendModal.userId,
          admin_id: adminId,
          action_type: nextStatus === "SUSPENDED" ? "SUSPEND" : "UNSUSPEND",
          reason:
            nextStatus === "SUSPENDED"
              ? suspendReason
              : adminLocale === "ko"
                ? "관리자 정지 해제"
                : "Admin unsuspended",
        });
      if (logErr) {
        console.error("❌ Audit Log INSERT 실패:", logErr);
        alert(
          (adminLocale === "ko"
            ? "⚠️ 정지 처리는 성공했으나 이력 기록 실패: "
            : "⚠️ Suspension succeeded but audit log failed: ") +
            logErr.message,
        );
      }

      alert(
        adminLocale === "ko"
          ? `계정이 ${nextStatus === "SUSPENDED" ? "정지" : "활성화"} 되었습니다.`
          : `Account has been ${nextStatus === "SUSPENDED" ? "suspended" : "activated"}.`,
      );
      // View Update
      if (suspendModal.role === "PRO") {
        setPros((p) =>
          p.map((x) =>
            x.pro_id === suspendModal.userId ? { ...x, status: nextStatus } : x,
          ),
        );
      } else if (suspendModal.role === "CUSTOMER") {
        setCustomers((c) =>
          c.map((x) =>
            x.user_id === suspendModal.userId
              ? { ...x, status: nextStatus }
              : x,
          ),
        );
      }
      // ── [확장] 어뷰징 탭 UI 즉시 동기화 ──
      setAbuseData((prev) =>
        prev.map((a) =>
          a.user_id === suspendModal.userId
            ? {
                ...a,
                userStatus: nextStatus,
                suspensionReason:
                  nextStatus === "SUSPENDED" ? suspendReason : "",
              }
            : a,
        ),
      );
      setSuspendModal(null);
      setSuspendReason("");
    }
  };

  const handleDeleteUser = async (userId: string, role: "PRO" | "CUSTOMER") => {
    if (
      !window.confirm(
        adminLocale === "ko"
          ? "⚠️ 이 사용자를 삭제 처리하시겠습니까?\n(소프트 삭제: 데이터는 보존되며, status가 DELETED로 변경됩니다)"
          : "⚠️ Delete this user?\n(Soft delete: data is preserved, status changes to DELETED)",
      )
    )
      return;
    const deleteReason = window.prompt(
      adminLocale === "ko"
        ? "삭제 사유를 입력하세요 (5자 이상, 감사 로그용):"
        : "Enter delete reason (min 5 chars, for audit log):",
    );
    if (!deleteReason || deleteReason.trim().length < 5) {
      setModal({
        type: "error",
        title: adminLocale === "ko" ? "입력 오류" : "Input Error",
        message:
          adminLocale === "ko"
            ? "삭제 사유를 5자 이상 입력해야 합니다."
            : "Delete reason must be at least 5 characters.",
      });
      return;
    }

    const { error } = await supabase
      .from("users")
      .update({
        status: "DELETED",
        suspension_reason: deleteReason.trim(),
      })
      .eq("user_id", userId);

    if (error) {
      setModal({
        type: "error",
        title: adminLocale === "ko" ? "삭제 실패" : "Delete Failed",
        message:
          (adminLocale === "ko" ? "삭제 처리 실패: " : "Delete failed: ") +
          error.message,
      });
      return;
    }

    if (role === "PRO") {
      await supabase
        .from("pro_profiles")
        .update({ is_accepting_requests: false })
        .eq("pro_id", userId);
      setPros((p) =>
        p.map((x) => (x.pro_id === userId ? { ...x, status: "DELETED" } : x)),
      );
    } else {
      setCustomers((c) =>
        c.map((x) => (x.user_id === userId ? { ...x, status: "DELETED" } : x)),
      );
    }

    const { error: logErr } = await supabase.from("admin_action_logs").insert({
      target_user_id: userId,
      admin_id: adminId,
      action_type: "DELETE",
      reason: deleteReason.trim(),
    });
    if (logErr) {
      console.error("❌ Audit Log INSERT 실패:", logErr);
      setModal({
        type: "error",
        title: adminLocale === "ko" ? "이력 기록 실패" : "Audit Log Failed",
        message:
          (adminLocale === "ko"
            ? "삭제 처리는 성공했으나 이력 기록 실패: "
            : "Delete succeeded but audit log failed: ") + logErr.message,
      });
      return;
    }

    setModal({
      type: "success",
      title: adminLocale === "ko" ? "삭제 완료" : "Deleted",
      message:
        adminLocale === "ko"
          ? "계정이 삭제 처리되었습니다."
          : "Account has been deleted.",
    });
  };

  // ─── Filters ───
  const filteredPros = pros.filter((p) => {
    const q = proSearch.toLowerCase();
    const match =
      !q ||
      [p.name, p.nickname, p.pro_id, p.email].some((v) =>
        (v || "").toLowerCase().includes(q),
      );
    const filt =
      proFilter === "all" ||
      (proFilter === "suspended" && p.status === "SUSPENDED") ||
      (proFilter === "deleted" && p.status === "DELETED");
    return match && filt;
  });

  const filteredCustomers = customers.filter((c) => {
    const q = custSearch.toLowerCase();
    return (
      !q ||
      [c.name, c.nickname, c.user_id, c.email, c.phone].some((v) =>
        (v || "").toLowerCase().includes(q),
      )
    );
  });

  const filteredRequests = requests.filter((r) => {
    const q = reqSearch.toLowerCase();
    const matchSearch =
      !q ||
      [
        r.service_type,
        r.region,
        r.customerName,
        r.request_id,
        r.matchedProName,
      ].some((v) => (v || "").toLowerCase().includes(q));
    return matchSearch;
  });

  const filteredReviews = reviews.filter((r) => {
    const q = reviewSearch.toLowerCase();
    return (
      !q ||
      [r.customerName, r.proName, r.comment].some((v) =>
        (v || "").toLowerCase().includes(q),
      )
    );
  });

  if (!authorized || loading)
    return (
      <div className="min-h-screen bg-[#f4f6ef] flex items-center justify-center text-[#607166] text-lg">
        {adminLocale === "ko" ? "인증 확인 중..." : "Authenticating..."}
      </div>
    );

  // 📊 대시보드 및 통계
  const menuGroup1: { key: AdminTab; icon: string; label: string }[] = [
    {
      key: "dashboard",
      icon: "📊",
      label: adminLocale === "ko" ? "대시보드" : "Dashboard",
    },
    {
      key: "search_logs",
      icon: "🔍",
      label: adminLocale === "ko" ? "검색/유입 분석" : "Search Analytics",
    },
  ];
  // 👥 사용자 관리 (접이식 서브메뉴 — role 기반 필터링)
  const userSubMenuItems: { key: AdminTab; icon: string; label: string }[] = [
    ...(adminRole === "ADMIN" || adminRole === "ADMIN_OPERATION"
      ? [
          {
            key: "customer" as AdminTab,
            icon: "👥",
            label: adminLocale === "ko" ? "고객 관리" : "Customers",
          },
          {
            key: "pro" as AdminTab,
            icon: "🔧",
            label: adminLocale === "ko" ? "고수 관리" : "Pros",
          },
        ]
      : []),
    ...(adminRole === "ADMIN"
      ? [
          {
            key: "admin_mgmt" as AdminTab,
            icon: "🛡️",
            label: adminLocale === "ko" ? "관리자 관리" : "Admin Mgmt",
          },
        ]
      : []),
  ];
  // 💰 재무 및 자산 관리
  const menuGroup3: { key: AdminTab; icon: string; label: string }[] = [
    {
      key: "ledger",
      icon: "💰",
      label: adminLocale === "ko" ? "캐시 원장" : "Credit Ledger",
    },
    {
      key: "payout",
      icon: "💸",
      label: adminLocale === "ko" ? "출금 관리" : "Payouts",
    },
  ];
  // 📋 서비스 매칭 운영
  const menuGroup4: { key: AdminTab; icon: string; label: string }[] = [
    {
      key: "quotes",
      icon: "📋",
      label: adminLocale === "ko" ? "견적/매칭 내역" : "Quotes & Matches",
    },
    {
      key: "reviews",
      icon: "⭐",
      label: adminLocale === "ko" ? "리뷰 관리" : "Reviews",
    },
    {
      key: "referral",
      icon: "🎁",
      label: adminLocale === "ko" ? "추천인 관리" : "Referral Mgmt",
    },
  ];
  // 🚨 CS 및 리스크 관리 (신고 관리는 nav JSX에서 별도 렌더링 유지)
  const menuGroup5: { key: AdminTab; icon: string; label: string }[] = [
    {
      key: "inquiries",
      icon: "💬",
      label: adminLocale === "ko" ? "1:1 문의 관리" : "Inquiries",
    },
    {
      key: "abuse",
      icon: "⚠️",
      label: adminLocale === "ko" ? "어뷰징 관리" : "Abuse Mgmt",
    },
  ];
  // ⚙️ 시스템 및 환경 설정
  const menuGroup6: { key: AdminTab; icon: string; label: string }[] = [
    {
      key: "categories",
      icon: "🏷️",
      label:
        adminLocale === "ko" ? "카테고리/단가표 설정" : "Categories & Pricing",
    },
    {
      key: "cms",
      icon: "🖼️",
      label: adminLocale === "ko" ? "CMS (홈/접객 관리)" : "CMS (Home Mgmt)",
    },
    {
      key: "audit_log",
      icon: "🔒",
      label: adminLocale === "ko" ? "감사 로그" : "Audit Log",
    },
    {
      key: "settings",
      icon: "⚙️",
      label: adminLocale === "ko" ? "환경 설정" : "Settings",
    },
  ];

  const handleTabClick = (key: AdminTab) => {
    setTab(key);
    setUserDetail(null);
    setSelectedRequest(null);
    window.history.replaceState(null, "", `/admin?tab=${key}`);
  };
  const isUserTab = (key: AdminTab) =>
    ["pro", "customer", "admin_mgmt"].includes(key);

  const filteredReports = reports
    .filter((r) => reportFilter === "all" || r.status === reportFilter)
    .filter((r) => {
      if (!reportSearch.trim()) return true;
      const q = reportSearch.toLowerCase();
      return (
        (r.reporter?.nickname || r.reporter?.name || "")
          .toLowerCase()
          .includes(q) ||
        (r.reported?.nickname || r.reported?.name || "")
          .toLowerCase()
          .includes(q) ||
        (r.reason || "").toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (reportSort === "most_reported")
        return (b.reportedTotalCount ?? 0) - (a.reportedTotalCount ?? 0);
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });

  const ko = adminLocale === "ko";
  const operational = adminRole === "ADMIN" || adminRole === "ADMIN_OPERATION";
  const navGroups: AdminNavGroup[] = [
    { label: ko ? "개요" : "OVERVIEW", items: menuGroup1 },
    { label: ko ? "사용자" : "PEOPLE", items: userSubMenuItems },
    {
      label: ko ? "재무" : "FINANCE",
      items:
        adminRole === "ADMIN"
          ? menuGroup3.map((item) => ({
              ...item,
              count: item.key === "payout" ? unreadCounts.payout : 0,
            }))
          : [],
    },
    {
      label: ko ? "서비스 운영" : "SERVICE OPERATIONS",
      items: operational ? menuGroup4 : [],
    },
    {
      label: ko ? "지원 및 안전" : "SUPPORT & TRUST",
      items: operational
        ? [
            ...menuGroup5.map((item) => ({
              ...item,
              count:
                item.key === "inquiries"
                  ? unreadCounts.inquiries
                  : unreadCounts.abuse,
            })),
            {
              key: "reports",
              label: ko ? "신고 관리" : "Reports",
              count: unreadCounts.reports,
              pending: reports.filter((r) => r.status === "pending").length,
            },
          ]
        : [],
    },
    {
      label: ko ? "워크스페이스" : "WORKSPACE",
      items: adminRole === "ADMIN" ? menuGroup6 : [],
    },
  ];
  const currentSection = navGroups.find((group) =>
    group.items.some((item) => item.key === tab),
  );
  const currentLabel =
    currentSection?.items.find((item) => item.key === tab)?.label ||
    (ko ? "관리자" : "Administration");

  return (
    <div className="hp-admin">
      <AdminNavigation
        groups={navGroups}
        active={tab}
        locale={adminLocale}
        role={adminRole || ""}
        onSelect={(key) => handleTabClick(key as AdminTab)}
        onLocale={() => {
          const next = ko ? "en" : "ko";
          document.cookie = `locale=${next};path=/;max-age=${365 * 24 * 60 * 60}`;
          setAdminLocale(next);
        }}
        onLogout={async () => {
          await supabase.auth.signOut();
          window.location.href = "/";
        }}
      />
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <AdminIcon name="grid_view" />
            <span>{ko ? "워크스페이스" : "Workspace"}</span>
            <span aria-hidden="true">/</span>
            <strong>{currentLabel}</strong>
          </div>
          <Link href="/" className="admin-site-link">
            {ko ? "사이트 보기" : "View website"}
            <AdminIcon name="north_east" />
          </Link>
        </header>
        <div className="admin-content">
          <div className="admin-page-intro">
            <div>
              <p className="admin-eyebrow">
                {currentSection?.label || "HIDDENPRO"}
              </p>
              <h1>
                {userDetail
                  ? ko
                    ? "사용자 상세"
                    : "User details"
                  : tab === "dashboard"
                    ? ko
                      ? "운영 현황을 한눈에."
                      : "A clearer view of your day."
                    : currentLabel}
              </h1>
              <p className="admin-page-description">
                {tab === "dashboard"
                  ? ko
                    ? "처리할 업무부터 서비스 현황까지, 필요한 정보를 한곳에서 확인하세요."
                    : "Your people, activity, and priorities. All in one place."
                  : ko
                    ? "현황을 확인하고 필요한 관리 작업을 진행하세요."
                    : "Review activity and manage the details that matter."}
              </p>
            </div>
            <span className="admin-section-mark" aria-hidden="true">
              <AdminIcon
                name={tab === "dashboard" ? "space_dashboard" : "tune"}
              />
            </span>
          </div>
          {/* ─── User Detail Panel ─── */}
          {userDetail ? (
            <div>
              <button
                onClick={() => setUserDetail(null)}
                className="text-sm text-[#607166] hover:text-[#203b31] mb-4 flex items-center gap-1"
              >
                {adminLocale === "ko" ? "← 목록으로" : "← Back to list"}
              </button>
              <div className="bg-white rounded-2xl border border-[#e2e8df] p-6 mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-[#eef2e9] rounded-full flex items-center justify-center text-2xl overflow-hidden flex-shrink-0">
                    {detailData.user?.avatar_url ? (
                      <img
                        src={detailData.user.avatar_url}
                        alt={adminLocale === "ko" ? "프로필" : "Profile"}
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : userDetail.role === "PRO" ? (
                      "🔧"
                    ) : (
                      "👤"
                    )}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">
                      {detailData.user?.nickname ||
                        detailData.user?.name ||
                        (adminLocale === "ko" ? "사용자" : "User")}
                    </h2>
                    <p className="text-xs text-gray-500">
                      {userDetail.role} · {detailData.user?.status || "ACTIVE"}
                    </p>
                  </div>
                  {userDetail.role === "PRO" && detailData.profile && (
                    <div className="ml-auto text-right">
                      <p className="text-2xl font-black text-[#176b57]">
                        {fmtNum(detailData.profile.current_cash || 0)}
                      </p>
                      {(detailData.profile.bonus_cash || 0) > 0 && (
                        <p className="text-sm font-bold text-green-700">
                          +🎁{fmtNum(detailData.profile.bonus_cash)}{" "}
                          {adminLocale === "ko" ? "보너스" : "Bonus"}
                        </p>
                      )}
                      <p className="text-xs text-gray-500">
                        {adminLocale === "ko" ? "캐시 잔액" : "Credit Balance"}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              {/* Sub-tabs */}
              <div className="flex gap-1 mb-4 bg-white rounded-xl p-1">
                {(
                  ["info", "ledger", "quotes", "reviews"] as UserDetailTab[]
                ).map((t) => {
                  const isDisabled =
                    t === "ledger" && userDetail.role === "CUSTOMER";
                  return (
                    <button
                      key={t}
                      onClick={() => !isDisabled && setUserDetailTab(t)}
                      className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${isDisabled ? "text-gray-600 bg-white cursor-not-allowed opacity-50" : userDetailTab === t ? "bg-[#eef2e9] text-[#203b31]" : "text-gray-500 hover:text-[#203b31]"}`}
                    >
                      {adminLocale === "ko"
                        ? {
                            info: "기본 정보",
                            ledger: "캐시 내역",
                            quotes: "견적",
                            reviews: "리뷰",
                          }[t]
                        : {
                            info: "Info",
                            ledger: "Ledger",
                            quotes: "Quotes",
                            reviews: "Reviews",
                          }[t]}
                    </button>
                  );
                })}
              </div>
              <div className="bg-white rounded-2xl border border-[#e2e8df] p-6">
                {userDetailTab === "info" && (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-500 block text-xs mb-1">
                        {adminLocale === "ko" ? "이름" : "Name"}
                      </span>
                      <span className="text-[#203b31]">
                        {detailData.user?.name || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-xs mb-1">
                        {adminLocale === "ko" ? "활동명" : "Nickname"}
                      </span>
                      <span className="text-[#203b31]">
                        {detailData.user?.nickname || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-xs mb-1">
                        {adminLocale === "ko" ? "역할" : "Role"}
                      </span>
                      <span className="text-[#203b31]">
                        {detailData.user?.role || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-xs mb-1">
                        {adminLocale === "ko" ? "상태" : "Status"}
                      </span>
                      <span className="text-[#203b31]">
                        {detailData.user?.status || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-xs mb-1">
                        {adminLocale === "ko" ? "전화번호" : "Phone"}
                      </span>
                      <span className="text-[#203b31]">
                        {detailData.user?.phone || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-xs mb-1">
                        {adminLocale === "ko" ? "가입일" : "Joined"}
                      </span>
                      <span className="text-[#203b31]">
                        {detailData.user?.created_at
                          ? fmtDate(detailData.user.created_at)
                          : "-"}
                      </span>
                    </div>
                    {userDetail.role === "PRO" && detailData.profile && (
                      <>
                        <div>
                          <span className="text-gray-500 block text-xs mb-1">
                            {adminLocale === "ko"
                              ? "인증 상태"
                              : "Verification"}
                          </span>
                          <span className="text-green-700">
                            {adminLocale === "ko"
                              ? "자동 인증됨"
                              : "Auto-verified"}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 block text-xs mb-1">
                            {adminLocale === "ko" ? "서비스" : "Services"}
                          </span>
                          <span className="text-[#203b31]">
                            {(detailData.profile.services || []).join(", ") ||
                              "-"}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 block text-xs mb-1">
                            {adminLocale === "ko" ? "지역" : "Region"}
                          </span>
                          <span className="text-[#203b31]">
                            {detailData.profile.region || "-"}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500 block text-xs mb-1">
                            Facebook
                          </span>
                          <span className="text-[#203b31]">
                            {detailData.profile.facebook_url || "-"}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                )}
                {userDetailTab === "ledger" && (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                        <th className="p-2 text-left">
                          {adminLocale === "ko" ? "시간" : "Time"}
                        </th>
                        <th className="p-2 text-left">
                          {adminLocale === "ko" ? "유형" : "Type"}
                        </th>
                        <th className="p-2 text-right">
                          {adminLocale === "ko" ? "금액" : "Amount"}
                        </th>
                        <th className="p-2 text-right">
                          {adminLocale === "ko" ? "잔액" : "Balance"}
                        </th>
                        <th className="p-2 text-left">
                          {adminLocale === "ko" ? "설명" : "Desc"}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {(detailData.ledger || []).map((tx: any, i: number) => (
                        <tr key={i} className="border-b border-[#e2e8df]">
                          <td className="p-2 text-[#607166] text-xs">
                            {fmtDate(tx.created_at)}
                          </td>
                          <td className="p-2">
                            <span
                              className={`text-xs font-bold px-2 py-0.5 rounded-full ${tx.amount > 0 ? "bg-[#e8f1e7] text-[#176b57]" : "bg-red-50 text-red-700"}`}
                            >
                              {txLabel(tx.tx_type)}
                            </span>
                          </td>
                          <td
                            className={`p-2 text-right font-bold ${tx.amount > 0 ? "text-[#176b57]" : "text-red-700"}`}
                          >
                            {tx.amount > 0 ? "+" : ""}
                            {fmtNum(Number(tx.amount))}
                          </td>
                          <td className="p-2 text-right text-[#607166] text-xs">
                            {fmtNum(Number(tx.balance_snapshot))}
                          </td>
                          <td className="p-2 text-gray-500 text-xs">
                            {txDesc(tx.tx_type, tx.description)}
                          </td>
                        </tr>
                      ))}
                      {(detailData.ledger || []).length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="p-6 text-center text-gray-500"
                          >
                            {adminLocale === "ko" ? "내역 없음" : "No records"}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
                {userDetailTab === "quotes" && (
                  <div className="space-y-2">
                    {userDetail.role === "CUSTOMER"
                      ? (detailData.requests || []).map((r: any) => (
                          <div
                            key={r.request_id}
                            className="p-3 bg-[#eef2e9] rounded-xl"
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-semibold text-sm">
                                {r.service_type ||
                                  (adminLocale === "ko" ? "서비스" : "Service")}
                              </span>
                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColor(r.status)}`}
                              >
                                {statusLabel(r.status)}
                              </span>
                            </div>
                            <p className="text-xs text-[#607166] mt-1">
                              {r.region} · {fmtDate(r.created_at)} ·{" "}
                              {adminLocale === "ko"
                                ? `견적 ${(r.match_quotes || []).length}건`
                                : `${(r.match_quotes || []).length} quotes`}
                            </p>
                          </div>
                        ))
                      : (detailData.quotes || []).map((q: any) => (
                          <div
                            key={q.quote_id}
                            className="p-3 bg-[#eef2e9] rounded-xl flex justify-between items-center"
                          >
                            <div>
                              <p className="font-semibold text-sm">
                                {fmtNum(q.price || 0)}
                              </p>
                              <p className="text-xs text-[#607166]">
                                {fmtDate(q.created_at)}
                              </p>
                            </div>
                            <span
                              className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColor(q.status || "OPEN")}`}
                            >
                              {q.status || "PENDING"}
                            </span>
                          </div>
                        ))}
                    {(
                      (userDetail.role === "CUSTOMER"
                        ? detailData.requests
                        : detailData.quotes) || []
                    ).length === 0 && (
                      <p className="text-center text-gray-500 py-6">
                        {adminLocale === "ko" ? "데이터 없음" : "No data"}
                      </p>
                    )}
                  </div>
                )}
                {userDetailTab === "reviews" && (
                  <div className="space-y-2">
                    {(detailData.reviews || []).map((r: any) => (
                      <div
                        key={r.review_id}
                        className="p-3 bg-[#eef2e9] rounded-xl"
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <span
                                key={s}
                                className={`text-sm ${s <= r.rating ? "text-yellow-700" : "text-gray-600"}`}
                              >
                                ★
                              </span>
                            ))}
                          </div>
                          <span className="text-xs text-[#607166]">
                            {fmtDate(r.created_at)}
                          </span>
                        </div>
                        <p className="text-sm text-[#607166] mt-1">
                          {r.comment ||
                            (adminLocale === "ko"
                              ? "코멘트 없음"
                              : "No comment")}
                        </p>
                      </div>
                    ))}
                    {(detailData.reviews || []).length === 0 && (
                      <p className="text-center text-gray-500 py-6">
                        {adminLocale === "ko" ? "리뷰 없음" : "No reviews"}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* ═══ DASHBOARD ═══ */}
              {tab === "dashboard" && (
                <>
                  <h2 className="text-sm font-bold mb-4">
                    {adminLocale === "ko" ? "주요 운영 지표" : "At a glance"}
                  </h2>
                  <div className="admin-metrics">
                    {/* 미답변 1:1 문의 카드 (최우선 배치) */}
                    <button
                      type="button"
                      className="admin-metric admin-metric-featured"
                      onClick={() => handleTabClick("inquiries")}
                    >
                      {pendingInquiries > 0 && (
                        <span className="absolute -top-2 -right-2 bg-orange-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center z-10">
                          {pendingInquiries > 99 ? "99+" : pendingInquiries}
                        </span>
                      )}
                      <span className="admin-metric-label">
                        {adminLocale === "ko"
                          ? "미답변 문의"
                          : "Unanswered Inquiries"}
                      </span>
                      <span className="admin-metric-value">
                        {pendingInquiries}
                      </span>
                      <span
                        className="admin-metric-arrow material-symbols-outlined"
                        aria-hidden="true"
                      >
                        north_east
                      </span>
                    </button>

                    {[
                      {
                        l:
                          adminLocale === "ko"
                            ? "신고 대기"
                            : "Pending Reports",
                        v: stats.pendingReports,
                        c: "text-red-700",
                        onClick: () => handleTabClick("reports"),
                      },
                      {
                        l:
                          adminLocale === "ko"
                            ? "출금 신청 (검토중)"
                            : "Withdrawal Request (Review)",
                        v: stats.payoutPending,
                        c:
                          stats.payoutPending > 0
                            ? "text-[#176b57]"
                            : "text-[#203b31]",
                        onClick: () => {
                          setPayoutFilter("PENDING");
                          handleTabClick("payout");
                        },
                      },
                      {
                        l: adminLocale === "ko" ? "고객" : "Customers",
                        v: stats.customers,
                        onClick: () => handleTabClick("customer"),
                      },
                      {
                        l: adminLocale === "ko" ? "고수" : "Pros",
                        v: stats.pros,
                        onClick: () => handleTabClick("pro"),
                      },
                      {
                        l:
                          adminLocale === "ko"
                            ? "진행 중 매칭"
                            : "Active Matches",
                        v: stats.openReq,
                        c: "text-green-700",
                        onClick: () => {
                          setReqFilter("OPEN");
                          handleTabClick("quotes");
                        },
                      },
                      {
                        l:
                          adminLocale === "ko"
                            ? "마감된 매칭"
                            : "Closed Matches",
                        v: stats.closedReq,
                        onClick: () => {
                          setReqFilter("all");
                          handleTabClick("quotes");
                        },
                      },
                      {
                        l: adminLocale === "ko" ? "24h 충전" : "24h Top-up",
                        v: stats.charge24h,
                        c: "text-[#176b57]",
                        p: "+",
                        onClick: () => {
                          setLedgerCategory("CHARGE");
                          setLedgerPeriod("today");
                          setLedgerPage(1);
                          handleTabClick("ledger");
                        },
                      },
                      {
                        l: adminLocale === "ko" ? "24h 차감" : "24h Deduct",
                        v: stats.deduct24h,
                        c: "text-red-700",
                        p: "-",
                        onClick: () => {
                          setLedgerCategory("DEDUCT_QUOTE");
                          setLedgerPeriod("today");
                          setLedgerPage(1);
                          handleTabClick("ledger");
                        },
                      },
                      {
                        l: adminLocale === "ko" ? "어뷰징" : "Abuse",
                        v: stats.abuseCount,
                        c: "text-orange-700",
                        onClick: () => handleTabClick("abuse"),
                      },
                      {
                        l:
                          adminLocale === "ko"
                            ? "출금 홀드 (7일)"
                            : "Payout Hold (7d)",
                        v: stats.payoutHeld,
                        c:
                          stats.payoutHeld > 0
                            ? "text-yellow-700"
                            : "text-[#203b31]",
                        onClick: () => {
                          setPayoutFilter("HELD");
                          handleTabClick("payout");
                        },
                      },
                    ].map((s, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={s.onClick}
                        className="admin-metric"
                      >
                        <p className="admin-metric-label">{s.l}</p>
                        <p
                          className={`admin-metric-value ${s.c || "text-[#203b31]"}`}
                        >
                          {s.p || ""}
                          {fmtNum(s.v)}
                        </p>
                        <span
                          className="admin-metric-arrow material-symbols-outlined"
                          aria-hidden="true"
                        >
                          north_east
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="bg-gradient-to-r from-[#e8f1e7] to-purple-50 rounded-xl border border-[#153f35]/40 p-5">
                    <p className="text-[#607166] text-sm">
                      {adminLocale === "ko" ? (
                        <>
                          💡 상세 캐시 거래 내역은 좌측 메뉴의{" "}
                          <button
                            onClick={() => handleTabClick("ledger")}
                            className="text-[#176b57] font-bold hover:underline"
                          >
                            💰 캐시 원장
                          </button>{" "}
                          메뉴에서 확인하세요.
                        </>
                      ) : (
                        <>
                          💡 View detailed cash transactions in the{" "}
                          <button
                            onClick={() => handleTabClick("ledger")}
                            className="text-[#176b57] font-bold hover:underline"
                          >
                            💰 Cash Ledger
                          </button>{" "}
                          menu on the left.
                        </>
                      )}
                    </p>
                  </div>
                </>
              )}
              {/* ═══ CASH LEDGER ═══ */}
              {tab === "ledger" && (
                <>
                  <h1 className="text-2xl font-black mb-6">
                    {adminLocale === "ko"
                      ? "💰 통합 캐시 거래 원장"
                      : "💰 Credit Ledger"}
                  </h1>
                  {/* ── Stats Summary ── */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
                    <div className="bg-gradient-to-br from-purple-50 to-purple-50 rounded-xl p-4 border border-purple-200">
                      <p className="text-purple-700 text-xs font-bold uppercase mb-1">
                        {adminLocale === "ko"
                          ? "🏦 총 부채 (전체 고수 잔액)"
                          : "🏦 Total Liability (All Pro Balances)"}
                      </p>
                      <p className="text-2xl font-black text-purple-700">
                        {fmtNum(totalProBalance)}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-[#e8f1e7] to-[#e8f1e7] rounded-xl p-4 border border-[#124c40]/40">
                      <p className="text-[#176b57] text-xs font-bold uppercase mb-1">
                        {adminLocale === "ko"
                          ? "📈 유입 합계 (충전)"
                          : "📈 Total In (Top-ups)"}
                      </p>
                      <p className="text-2xl font-black text-[#176b57]">
                        +{fmtNum(ledgerStats.totalIn)}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-red-50 to-red-50 rounded-xl p-4 border border-red-200">
                      <p className="text-red-700 text-xs font-bold uppercase mb-1">
                        {adminLocale === "ko"
                          ? "📉 유출 합계 (차감/환불)"
                          : "📉 Total Out (Deduct/Refund)"}
                      </p>
                      <p className="text-2xl font-black text-red-700">
                        -{fmtNum(ledgerStats.totalOut)}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-gray-800 to-gray-700/30 rounded-xl p-4 border border-[#e2e8df]">
                      <p className="text-[#607166] text-xs font-bold uppercase mb-1">
                        {adminLocale === "ko"
                          ? "🔢 조회 건수"
                          : "🔢 Result Count"}
                      </p>
                      <p className="text-2xl font-black text-[#203b31]">
                        {fmtNum(ledgerStats.filtered)}
                        {adminLocale === "ko" ? "건" : ""}
                      </p>
                    </div>
                  </div>
                  {/* ── Category Tabs ── */}
                  <div className="flex flex-wrap gap-1 mb-4 bg-white rounded-xl p-1">
                    {(
                      (adminLocale === "ko"
                        ? [
                            ["all", "전체"],
                            ["DEDUCT_QUOTE", "견적 차감"],
                            ["ADMIN_CHARGE", "관리자 충전"],
                            ["CHARGE", "고수 직접 충전"],
                            ["REFUND", "환불(운영 취소)"],
                          ]
                        : [
                            ["all", "All"],
                            ["DEDUCT_QUOTE", "Credits Used"],
                            ["ADMIN_CHARGE", "Admin Top-up"],
                            ["CHARGE", "Pro Top-up"],
                            ["REFUND", "Refund"],
                          ]) as [LedgerCategory, string][]
                    ).map(([k, label]) => (
                      <button
                        key={k}
                        onClick={() => {
                          setLedgerCategory(k);
                          setLedgerPage(1);
                          loadLedger(1, k, ledgerPeriod, ledgerSearch);
                        }}
                        className={`px-4 py-2 text-sm font-semibold rounded-lg transition whitespace-nowrap ${ledgerCategory === k ? "bg-[#176b57] text-white shadow" : "text-[#607166] hover:text-[#203b31] hover:bg-[#eef2e9]"}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {/* ── Filters Row ── */}
                  <div className="flex flex-col sm:flex-row gap-2 mb-4">
                    <div className="flex gap-2 flex-1">
                      <input
                        type="text"
                        value={ledgerSearchInput}
                        onChange={(e) => setLedgerSearchInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            setLedgerSearch(ledgerSearchInput);
                            setLedgerPage(1);
                            loadLedger(
                              1,
                              ledgerCategory,
                              ledgerPeriod,
                              ledgerSearchInput,
                            );
                          }
                        }}
                        placeholder={
                          adminLocale === "ko"
                            ? "고수 이름 / 이메일 / 전화번호 검색..."
                            : "Search pro name / email / phone..."
                        }
                        className="flex-1 bg-white border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                      />
                      <button
                        onClick={() => {
                          setLedgerSearch(ledgerSearchInput);
                          setLedgerPage(1);
                          loadLedger(
                            1,
                            ledgerCategory,
                            ledgerPeriod,
                            ledgerSearchInput,
                          );
                        }}
                        className="bg-[#176b57] hover:bg-[#124c40] text-white px-4 py-2.5 rounded-lg text-sm font-bold"
                      >
                        {adminLocale === "ko" ? "검색" : "Search"}
                      </button>
                    </div>
                    <select
                      value={ledgerPeriod}
                      onChange={(e) => {
                        const v = e.target.value as LedgerPeriod;
                        setLedgerPeriod(v);
                        setLedgerPage(1);
                        loadLedger(1, ledgerCategory, v, ledgerSearch);
                      }}
                      className="bg-white border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31]"
                    >
                      {adminLocale === "ko" ? (
                        <>
                          <option value="all">전체 기간</option>
                          <option value="today">오늘</option>
                          <option value="7d">최근 1주일</option>
                          <option value="30d">최근 1개월</option>
                          <option value="90d">최근 3개월</option>
                        </>
                      ) : (
                        <>
                          <option value="all">All Time</option>
                          <option value="today">Today</option>
                          <option value="7d">Last 7 Days</option>
                          <option value="30d">Last 30 Days</option>
                          <option value="90d">Last 90 Days</option>
                        </>
                      )}
                    </select>
                    <button
                      onClick={() => {
                        // CSV download
                        const header =
                          adminLocale === "ko"
                            ? "시간,고수명,이메일,전화번호,유형,금액,잔액,설명\n"
                            : "Time,Pro Name,Email,Phone,Type,Amount,Balance,Description\n";
                        const csvRows = ledgerData
                          .map((r) =>
                            [
                              r.created_at
                                ? new Date(r.created_at).toLocaleString("ko-KR")
                                : "",
                              r.proName || "",
                              r.proEmail || "",
                              r.proPhone || "",
                              txLabel(r.tx_type),
                              r.amount,
                              r.balance_snapshot,
                              (r.description || "").replace(/,/g, " "),
                            ].join(","),
                          )
                          .join("\n");
                        const bom = "\uFEFF";
                        const blob = new Blob([bom + header + csvRows], {
                          type: "text/csv;charset=utf-8;",
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `cash_ledger_${new Date().toISOString().slice(0, 10)}.csv`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap"
                    >
                      {adminLocale === "ko"
                        ? "📥 CSV 다운로드"
                        : "📥 Download CSV"}
                    </button>
                  </div>
                  {/* ── Table ── */}
                  <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                    {ledgerLoading ? (
                      <div className="p-12 text-center text-gray-500">
                        {adminLocale === "ko" ? "불러오는 중..." : "Loading..."}
                      </div>
                    ) : (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                            <th className="p-2.5 text-left">
                              {adminLocale === "ko" ? "시간" : "Time"}
                            </th>
                            <th className="p-2.5 text-left">
                              {adminLocale === "ko" ? "고수명" : "Pro Name"}
                            </th>
                            <th className="p-2.5 text-left">
                              {adminLocale === "ko" ? "이메일" : "Email"}
                            </th>
                            <th className="p-2.5 text-left">
                              {adminLocale === "ko" ? "전화번호" : "Phone"}
                            </th>
                            <th className="p-2.5 text-left">
                              {adminLocale === "ko" ? "유형" : "Type"}
                            </th>
                            <th className="p-2.5 text-right">
                              {adminLocale === "ko" ? "금액" : "Amount"}
                            </th>
                            <th className="p-2.5 text-right">
                              {adminLocale === "ko" ? "잔액" : "Balance"}
                            </th>
                            <th className="p-2.5 text-left">
                              {adminLocale === "ko" ? "설명" : "Description"}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {ledgerData.map((tx) => (
                            <tr
                              key={tx.transaction_id}
                              className="border-b border-[#e2e8df] hover:bg-[#eef2e9]"
                            >
                              <td className="p-2.5 text-[#607166] text-xs whitespace-nowrap">
                                {fmtDate(tx.created_at)}
                              </td>
                              <td className="p-2.5 text-sm">
                                <button
                                  onClick={async () => {
                                    setDrilldown({
                                      proId: tx.pro_id,
                                      proName:
                                        tx.proName || tx.pro_id?.slice(0, 8),
                                      proEmail: tx.proEmail || "",
                                      proPhone: tx.proPhone || "",
                                      txs: [],
                                      loading: true,
                                    });
                                    setDrilldownFilter("all");
                                    const { data } = await supabase
                                      .from("cash_ledger")
                                      .select("*")
                                      .eq("pro_id", tx.pro_id)
                                      .order("created_at", { ascending: false })
                                      .limit(200);
                                    setDrilldown((prev) =>
                                      prev
                                        ? {
                                            ...prev,
                                            txs: data || [],
                                            loading: false,
                                          }
                                        : null,
                                    );
                                  }}
                                  className="text-[#176b57] hover:text-[#176b57] hover:underline font-semibold transition"
                                >
                                  {tx.proName || tx.pro_id?.slice(0, 8) + "..."}
                                </button>
                              </td>
                              <td className="p-2.5 text-[#607166] text-xs">
                                {tx.proEmail || "-"}
                              </td>
                              <td className="p-2.5 text-[#607166] text-xs">
                                {tx.proPhone || "-"}
                              </td>
                              <td className="p-2.5">
                                <span
                                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${tx.amount > 0 ? "bg-[#e8f1e7] text-[#176b57]" : "bg-red-50 text-red-700"}`}
                                >
                                  {txLabel(tx.tx_type)}
                                </span>
                              </td>
                              <td
                                className={`p-2.5 text-right font-bold ${tx.amount > 0 ? "text-[#176b57]" : "text-red-700"}`}
                              >
                                {tx.amount > 0 ? "+" : ""}
                                {fmtNum(Math.abs(Number(tx.amount)))}
                              </td>
                              <td className="p-2.5 text-right text-[#607166] text-xs">
                                {fmtNum(Number(tx.balance_snapshot))}
                              </td>
                              <td className="p-2.5 text-gray-500 text-xs max-w-[200px] truncate">
                                {txDesc(tx.tx_type, tx.description)}
                              </td>
                            </tr>
                          ))}
                          {ledgerData.length === 0 && (
                            <tr>
                              <td
                                colSpan={8}
                                className="p-8 text-center text-gray-500"
                              >
                                {adminLocale === "ko"
                                  ? "거래 내역이 없습니다."
                                  : "No transactions found."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    )}
                  </div>
                  {/* ── Pagination ── */}
                  {ledgerTotal > LEDGER_PAGE_SIZE && (
                    <div className="flex items-center justify-between mt-4">
                      <p className="text-xs text-gray-500">
                        {adminLocale === "ko" ? (
                          <>
                            {fmtNum(ledgerTotal)}건 중{" "}
                            {(ledgerPage - 1) * LEDGER_PAGE_SIZE + 1}~
                            {Math.min(
                              ledgerPage * LEDGER_PAGE_SIZE,
                              ledgerTotal,
                            )}
                            건
                          </>
                        ) : (
                          <>
                            {(ledgerPage - 1) * LEDGER_PAGE_SIZE + 1}–
                            {Math.min(
                              ledgerPage * LEDGER_PAGE_SIZE,
                              ledgerTotal,
                            )}{" "}
                            of {fmtNum(ledgerTotal)}
                          </>
                        )}
                      </p>
                      <div className="flex gap-1">
                        <button
                          disabled={ledgerPage <= 1}
                          onClick={() => {
                            const p = ledgerPage - 1;
                            setLedgerPage(p);
                            loadLedger(
                              p,
                              ledgerCategory,
                              ledgerPeriod,
                              ledgerSearch,
                            );
                          }}
                          className="px-3 py-1.5 bg-[#eef2e9] hover:bg-[#e1e8dc] text-[#203b31] text-sm rounded-lg font-bold disabled:opacity-30"
                        >
                          {adminLocale === "ko" ? "← 이전" : "← Prev"}
                        </button>
                        <span className="px-3 py-1.5 text-sm text-[#607166]">
                          {ledgerPage} /{" "}
                          {Math.ceil(ledgerTotal / LEDGER_PAGE_SIZE)}
                        </span>
                        <button
                          disabled={
                            ledgerPage >=
                            Math.ceil(ledgerTotal / LEDGER_PAGE_SIZE)
                          }
                          onClick={() => {
                            const p = ledgerPage + 1;
                            setLedgerPage(p);
                            loadLedger(
                              p,
                              ledgerCategory,
                              ledgerPeriod,
                              ledgerSearch,
                            );
                          }}
                          className="px-3 py-1.5 bg-[#eef2e9] hover:bg-[#e1e8dc] text-[#203b31] text-sm rounded-lg font-bold disabled:opacity-30"
                        >
                          {adminLocale === "ko" ? "다음 →" : "Next →"}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
              {/* ═══ ABUSE MANAGEMENT ═══ */}
              {tab === "abuse" && (
                <>
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h1 className="text-2xl font-black text-[#203b31]">
                        {adminLocale === "ko"
                          ? "⚠️ 어뷰징/패널티 관리"
                          : "⚠️ Abuse / Penalty Management"}
                      </h1>
                      <p className="text-sm text-[#607166] mt-1">
                        {adminLocale === "ko"
                          ? "3-15-0 룰 기반으로 자동 적발된 윈도우 쇼퍼 고객을 관리합니다."
                          : "Manage window-shopper customers auto-flagged by the 3-15-0 rule."}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex bg-white rounded-lg p-0.5">
                        <button
                          onClick={() => setAbuseFilter("flagged")}
                          className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${abuseFilter === "flagged" ? "bg-red-600 text-white" : "text-[#607166] hover:text-[#203b31]"}`}
                        >
                          {adminLocale === "ko"
                            ? "🚨 적발된 유저"
                            : "🚨 Flagged Users"}
                        </button>
                        <button
                          onClick={() => setAbuseFilter("all")}
                          className={`px-3 py-1.5 text-xs font-bold rounded-md transition ${abuseFilter === "all" ? "bg-[#176b57] text-white" : "text-[#607166] hover:text-[#203b31]"}`}
                        >
                          {adminLocale === "ko"
                            ? "📊 전체 보기"
                            : "📊 View All"}
                        </button>
                      </div>
                      <button
                        onClick={loadAbuseData}
                        className="bg-[#176b57] hover:bg-[#21846b] text-white px-4 py-2 rounded-lg text-sm font-bold transition"
                      >
                        {adminLocale === "ko" ? "🔄 새로고침" : "🔄 Refresh"}
                      </button>
                    </div>
                  </div>

                  {/* 요약 카드 */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="bg-red-50 border border-red-200 rounded-xl p-5">
                      <p className="text-xs text-red-700 font-bold uppercase">
                        {adminLocale === "ko"
                          ? "총 적발 고객"
                          : "Total Flagged"}
                      </p>
                      <p className="text-3xl font-black text-red-700 mt-1">
                        {abuseData.filter((a) => a.is_flagged).length}
                      </p>
                    </div>
                    <div className="bg-orange-50 border border-orange-200 rounded-xl p-5">
                      <p className="text-xs text-orange-700 font-bold uppercase">
                        {adminLocale === "ko"
                          ? "최근 7일 신규 적발"
                          : "New Flags (7d)"}
                      </p>
                      <p className="text-3xl font-black text-orange-700 mt-1">
                        {
                          abuseData.filter(
                            (a) =>
                              a.is_flagged &&
                              a.flagged_at &&
                              new Date(a.flagged_at).getTime() >
                                Date.now() - 7 * 86400000,
                          ).length
                        }
                      </p>
                    </div>
                    <div className="bg-green-50 border border-green-200 rounded-xl p-5">
                      <p className="text-xs text-green-700 font-bold uppercase">
                        {adminLocale === "ko" ? "해제 완료" : "Unflagged"}
                      </p>
                      <p className="text-3xl font-black text-green-700 mt-1">
                        {
                          abuseData.filter(
                            (a) => !a.is_flagged && a.total_noshow > 0,
                          ).length
                        }
                      </p>
                    </div>
                  </div>

                  {/* 3-15-0 룰 설명 */}
                  <div className="bg-white border border-[#e2e8df] rounded-xl p-4 mb-6 text-sm text-[#607166]">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-bold text-[#203b31]">
                        {adminLocale === "ko"
                          ? "📋 3-15-0 자동 적발 조건 (AND)"
                          : "📋 3-15-0 Auto-Flag Conditions (AND)"}
                      </p>
                      <p className="text-xs text-orange-700 font-bold">
                        {adminLocale === "ko"
                          ? `전체 조건 달성: ${abuseData.filter((a) => a.is_abuse_target).length}명`
                          : `All conditions met: ${abuseData.filter((a) => a.is_abuse_target).length}`}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-[#f4f6ef] p-3 rounded-lg text-center">
                        <p className="text-2xl font-black text-red-700">3</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {adminLocale === "ko"
                            ? "연속 노쇼 횟수"
                            : "Consecutive No-shows"}
                        </p>
                        <p className="text-xs text-red-700 mt-1">
                          {adminLocale === "ko"
                            ? `${abuseData.filter((a) => a.consecutive_noshow >= 3).length}명 달성`
                            : `${abuseData.filter((a) => a.consecutive_noshow >= 3).length} reached`}
                        </p>
                      </div>
                      <div className="bg-[#f4f6ef] p-3 rounded-lg text-center">
                        <p className="text-2xl font-black text-orange-700">
                          15
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {adminLocale === "ko"
                            ? "누적 열람 견적"
                            : "Cumulative Quotes Read"}
                        </p>
                        <p className="text-xs text-orange-700 mt-1">
                          {adminLocale === "ko"
                            ? `${abuseData.filter((a) => a.total_read_quotes >= 15).length}명 달성`
                            : `${abuseData.filter((a) => a.total_read_quotes >= 15).length} reached`}
                        </p>
                      </div>
                      <div className="bg-[#f4f6ef] p-3 rounded-lg text-center">
                        <p className="text-2xl font-black text-[#607166]">0%</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {adminLocale === "ko"
                            ? "누적 매칭률"
                            : "Cumulative Match Rate"}
                        </p>
                        <p className="text-xs text-[#607166] mt-1">
                          {adminLocale === "ko"
                            ? `${abuseData.filter((a) => a.match_rate === 0).length}명 달성`
                            : `${abuseData.filter((a) => a.match_rate === 0).length} reached`}
                        </p>
                      </div>
                    </div>
                  </div>

                  {abuseLoading ? (
                    <div className="text-center text-gray-500 py-20">
                      {adminLocale === "ko"
                        ? "데이터를 불러오는 중..."
                        : "Loading data..."}
                    </div>
                  ) : (
                    <div className="bg-white border border-[#e2e8df] rounded-2xl overflow-hidden">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                            <th className="p-4 text-left">
                              {adminLocale === "ko" ? "고객" : "Customer"}
                            </th>
                            <th className="p-4 text-center">
                              {adminLocale === "ko" ? "연속 노쇼" : "No-shows"}
                            </th>
                            <th className="p-4 text-center">
                              {adminLocale === "ko"
                                ? "열람 견적"
                                : "Quotes Read"}
                            </th>
                            <th className="p-4 text-center">
                              {adminLocale === "ko" ? "매칭률" : "Match Rate"}
                            </th>
                            <th className="p-4 text-center">
                              {adminLocale === "ko" ? "상태" : "Status"}
                            </th>
                            <th className="p-4 text-center">
                              {adminLocale === "ko" ? "적발일" : "Flagged At"}
                            </th>
                            <th className="p-4 text-center">
                              {adminLocale === "ko" ? "액션" : "Action"}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {abuseData.length === 0 ? (
                            <tr>
                              <td
                                colSpan={7}
                                className="p-12 text-center text-gray-500"
                              >
                                {adminLocale === "ko"
                                  ? "추적 대상 고객이 없습니다."
                                  : "No customers to track."}
                              </td>
                            </tr>
                          ) : (
                            abuseData.map((a: any) => {
                              const matchRateVal =
                                a.match_rate !== null &&
                                a.match_rate !== undefined
                                  ? a.match_rate
                                  : a.total_requests > 0
                                    ? Math.round(
                                        (a.total_matched / a.total_requests) *
                                          100,
                                      )
                                    : null;
                              return (
                                <tr
                                  key={a.user_id}
                                  className={`border-b border-[#e2e8df] hover:bg-[#eef2e9] ${!a.is_flagged ? "opacity-50" : ""}`}
                                >
                                  <td className="p-4">
                                    <p className="font-bold text-[#203b31]">
                                      {a.nickname || a.name || a.userName}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      {a.userEmail}
                                    </p>
                                  </td>
                                  <td
                                    className={`p-4 text-center font-bold ${a.consecutive_noshow >= 3 ? "text-red-700" : "text-[#607166]"}`}
                                  >
                                    {a.consecutive_noshow}
                                    {adminLocale === "ko" ? "회" : "x"}
                                  </td>
                                  <td
                                    className={`p-4 text-center font-bold ${a.total_read_quotes >= 15 ? "text-orange-700" : "text-[#607166]"}`}
                                  >
                                    {a.total_read_quotes}
                                    {adminLocale === "ko" ? "건" : ""}
                                  </td>
                                  <td
                                    className={`p-4 text-center font-bold ${matchRateVal === 0 ? "text-red-700" : "text-green-700"}`}
                                  >
                                    {matchRateVal !== null
                                      ? `${matchRateVal}%`
                                      : "-"}
                                  </td>
                                  <td className="p-4 text-center">
                                    {a.is_flagged ? (
                                      <span className="bg-red-50 text-red-700 text-xs font-bold px-2 py-1 rounded-full">
                                        {adminLocale === "ko"
                                          ? "적발"
                                          : "Flagged"}
                                      </span>
                                    ) : (
                                      <span className="bg-green-50 text-green-700 text-xs font-bold px-2 py-1 rounded-full">
                                        {adminLocale === "ko"
                                          ? "해제"
                                          : "Cleared"}
                                      </span>
                                    )}
                                    {(a.status === "SUSPENDED" ||
                                      a.userStatus === "SUSPENDED") && (
                                      <span className="relative group ml-1">
                                        <span className="bg-red-600 text-white text-xs font-bold px-1.5 py-0.5 rounded cursor-help">
                                          {adminLocale === "ko"
                                            ? "정지"
                                            : "Suspended"}
                                        </span>
                                        {a.suspensionReason && (
                                          <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block bg-white text-gray-900 text-xs rounded-lg px-3 py-2.5 whitespace-nowrap shadow-2xl z-50 max-w-xs border border-gray-200">
                                            <span className="block font-bold text-red-600 mb-1">
                                              {adminLocale === "ko"
                                                ? "📝 정지 사유"
                                                : "📝 Suspension Reason"}
                                            </span>
                                            {a.suspensionReason}
                                          </span>
                                        )}
                                      </span>
                                    )}
                                    {a.total_reports >= 3 && (
                                      <span className="ml-1 bg-orange-50 text-orange-700 text-xs font-bold px-1.5 py-0.5 rounded-full">
                                        {adminLocale === "ko"
                                          ? `신고${a.total_reports}`
                                          : `Rep.${a.total_reports}`}
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-4 text-center text-xs text-gray-500">
                                    {a.flagged_at ? fmtDate(a.flagged_at) : "-"}
                                  </td>
                                  <td className="p-4 text-center">
                                    <div className="flex gap-1 justify-center">
                                      {a.is_flagged && (
                                        <button
                                          onClick={() =>
                                            setUnflagConfirmModal({
                                              userId: a.user_id,
                                              nickname:
                                                a.nickname ||
                                                a.name ||
                                                a.user_id,
                                            })
                                          }
                                          className="bg-green-600 hover:bg-green-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition"
                                        >
                                          {adminLocale === "ko"
                                            ? "해제"
                                            : "Unflag"}
                                        </button>
                                      )}
                                      {a.userStatus !== "SUSPENDED" ? (
                                        <button
                                          onClick={() =>
                                            setSuspendModal({
                                              isOpen: true,
                                              userId: a.user_id,
                                              role: "CUSTOMER",
                                              currentStatus: a.userStatus,
                                            })
                                          }
                                          className="bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-[#203b31] text-xs font-bold px-3 py-1.5 rounded-lg transition shadow-[0_0_8px_rgba(220,38,38,0.4)] hover:shadow-[0_0_14px_rgba(220,38,38,0.6)]"
                                        >
                                          {adminLocale === "ko"
                                            ? "정지"
                                            : "Suspend"}
                                        </button>
                                      ) : (
                                        <button
                                          onClick={() =>
                                            setSuspendModal({
                                              isOpen: true,
                                              userId: a.user_id,
                                              role: "CUSTOMER",
                                              currentStatus: "SUSPENDED",
                                            })
                                          }
                                          className="bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition"
                                        >
                                          {adminLocale === "ko"
                                            ? "🔓 정지 해제"
                                            : "🔓 Unsuspend"}
                                        </button>
                                      )}
                                      <button
                                        onClick={async () => {
                                          setAbuseTimeline({
                                            user: a,
                                            logs: [],
                                            loading: true,
                                          });
                                          const { data: logs } = await supabase
                                            .from("admin_action_logs")
                                            .select("*")
                                            .eq("target_user_id", a.user_id)
                                            .order("created_at", {
                                              ascending: false,
                                            })
                                            .limit(50);
                                          setAbuseTimeline({
                                            user: a,
                                            logs: logs || [],
                                            loading: false,
                                          });
                                        }}
                                        className="bg-[#e1e8dc] hover:bg-gray-500 text-[#203b31] text-xs font-bold px-3 py-1.5 rounded-lg transition"
                                      >
                                        {adminLocale === "ko"
                                          ? "이력"
                                          : "History"}
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* ── [확장] 패널티 해제 확인 모달 ── */}
                  {unflagConfirmModal && (
                    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                      <div className="bg-[#f4f6ef] rounded-xl p-6 w-full max-w-sm border border-[#e2e8df] shadow-2xl">
                        <h3 className="text-lg font-bold text-[#203b31] mb-2">
                          {adminLocale === "ko"
                            ? "패널티 해제"
                            : "Remove Penalty"}
                        </h3>
                        <p className="text-sm text-[#607166] mb-1">
                          {adminLocale === "ko" ? (
                            <>
                              <span className="font-bold text-[#203b31]">
                                {unflagConfirmModal.nickname}
                              </span>
                              님의 패널티를 해제하시겠습니까?
                            </>
                          ) : (
                            <>
                              Remove penalty for{" "}
                              <span className="font-bold text-[#203b31]">
                                {unflagConfirmModal.nickname}
                              </span>
                              ?
                            </>
                          )}
                        </p>
                        <p className="text-xs text-gray-500 mb-6">
                          {adminLocale === "ko"
                            ? "연속 노쇼 카운트도 0으로 초기화됩니다."
                            : "The consecutive no-show count will also be reset to 0."}
                        </p>
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => setUnflagConfirmModal(null)}
                            className="px-4 py-2 rounded-lg text-sm text-[#607166] hover:text-[#203b31] transition"
                          >
                            {adminLocale === "ko" ? "취소" : "Cancel"}
                          </button>
                          <button
                            onClick={handleUnflagConfirm}
                            className="px-4 py-2 rounded-lg text-sm font-bold bg-green-600 hover:bg-green-500 text-white transition"
                          >
                            {adminLocale === "ko"
                              ? "해제 확인"
                              : "Confirm Remove"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* ── [확장] 제재 이력 타임라인 모달 ── */}
                  {abuseTimeline && (
                    <div
                      className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4"
                      onClick={() => setAbuseTimeline(null)}
                    >
                      <div
                        className="bg-[#f4f6ef] rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto shadow-2xl border border-[#e2e8df]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="sticky top-0 bg-[#f4f6ef] border-b border-[#e2e8df] p-5 flex justify-between items-center z-10">
                          <div>
                            <h2 className="text-lg font-black text-[#203b31] flex items-center gap-2">
                              {adminLocale === "ko"
                                ? "📋 제재 이력 타임라인"
                                : "📋 Penalty History Timeline"}
                            </h2>
                            <p className="text-sm text-[#607166] mt-1">
                              {abuseTimeline.user.userName} (
                              {abuseTimeline.user.userEmail})
                            </p>
                          </div>
                          <button
                            onClick={() => setAbuseTimeline(null)}
                            className="text-[#607166] hover:text-[#203b31] text-xl font-bold px-2"
                          >
                            ✕
                          </button>
                        </div>

                        {/* 요약 카드 */}
                        <div className="px-5 pt-4 pb-2">
                          <div className="flex gap-3">
                            <div className="bg-gradient-to-br from-red-50 to-red-50 border-2 border-red-500/60 rounded-xl px-4 py-3 flex-1 text-center shadow-[0_0_12px_rgba(239,68,68,0.2)]">
                              <p className="text-3xl font-black text-red-700 drop-shadow-lg">
                                {
                                  abuseTimeline.logs.filter(
                                    (l) => l.action_type === "SUSPEND",
                                  ).length
                                }
                              </p>
                              <p className="text-xs text-red-700 font-bold mt-0.5">
                                {adminLocale === "ko"
                                  ? "누적 정지"
                                  : "Total Suspensions"}
                              </p>
                            </div>
                            <div className="bg-gradient-to-br from-green-50 to-green-50 border-2 border-green-500/60 rounded-xl px-4 py-3 flex-1 text-center shadow-[0_0_12px_rgba(34,197,94,0.2)]">
                              <p className="text-3xl font-black text-green-700 drop-shadow-lg">
                                {
                                  abuseTimeline.logs.filter(
                                    (l) => l.action_type === "UNSUSPEND",
                                  ).length
                                }
                              </p>
                              <p className="text-xs text-green-700 font-bold mt-0.5">
                                {adminLocale === "ko"
                                  ? "해제 횟수"
                                  : "Unsuspensions"}
                              </p>
                            </div>
                            <div className="bg-gradient-to-br from-gray-700/50 to-gray-800/30 border-2 border-gray-500/60 rounded-xl px-4 py-3 flex-1 text-center shadow-[0_0_12px_rgba(156,163,175,0.15)]">
                              <p className="text-3xl font-black text-[#203b31] drop-shadow-lg">
                                {abuseTimeline.logs.length}
                              </p>
                              <p className="text-xs text-[#607166] font-bold mt-0.5">
                                {adminLocale === "ko"
                                  ? "전체 로그"
                                  : "Total Logs"}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* 타임라인 */}
                        <div className="px-5 py-4">
                          {abuseTimeline.loading ? (
                            <div className="text-center py-10 text-gray-500">
                              {adminLocale === "ko"
                                ? "불러오는 중..."
                                : "Loading..."}
                            </div>
                          ) : abuseTimeline.logs.length === 0 ? (
                            <div className="text-center py-10 text-gray-500">
                              {adminLocale === "ko"
                                ? "제재 이력이 없습니다."
                                : "No penalty history."}
                            </div>
                          ) : (
                            <div className="relative border-l-2 border-[#e2e8df] ml-3 space-y-4">
                              {abuseTimeline.logs.map((log: any, i: number) => (
                                <div
                                  key={log.id || i}
                                  className="relative pl-6"
                                >
                                  <div
                                    className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 ${
                                      log.action_type === "SUSPEND"
                                        ? "bg-red-500 border-red-300"
                                        : log.action_type === "UNSUSPEND"
                                          ? "bg-green-500 border-green-300"
                                          : log.action_type === "FLAG"
                                            ? "bg-orange-500 border-orange-300"
                                            : "bg-[#21846b] border-[#a6cfba]"
                                    }`}
                                  />
                                  <div className="bg-white rounded-lg p-3 border border-[#e2e8df]">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span
                                        className={`text-xs font-bold px-2 py-0.5 rounded ${
                                          log.action_type === "SUSPEND"
                                            ? "bg-red-50 text-red-700"
                                            : log.action_type === "UNSUSPEND"
                                              ? "bg-green-50 text-green-700"
                                              : log.action_type === "FLAG"
                                                ? "bg-orange-50 text-orange-700"
                                                : "bg-[#e8f1e7] text-[#176b57]"
                                        }`}
                                      >
                                        {log.action_type === "SUSPEND"
                                          ? adminLocale === "ko"
                                            ? "⛔ 정지"
                                            : "⛔ Suspend"
                                          : log.action_type === "UNSUSPEND"
                                            ? adminLocale === "ko"
                                              ? "✅ 해제"
                                              : "✅ Unsuspend"
                                            : log.action_type === "FLAG"
                                              ? adminLocale === "ko"
                                                ? "🚨 적발"
                                                : "🚨 Flag"
                                              : adminLocale === "ko"
                                                ? "🔓 적발 해제"
                                                : "🔓 Unflag"}
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        {log.created_at
                                          ? new Date(
                                              log.created_at,
                                            ).toLocaleString("ko-KR")
                                          : "-"}
                                      </span>
                                    </div>
                                    {log.reason && (
                                      <p className="text-sm text-[#607166]">
                                        {log.reason}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
              {/* ═══ 신고 관리 ═══ */}
              {tab === "reports" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-xl font-bold text-[#203b31]">
                        {adminLocale === "ko"
                          ? "🚨 신고 관리"
                          : "🚨 Report Management"}
                      </h2>
                      <p className="text-[#607166] text-sm mt-1">
                        {adminLocale === "ko"
                          ? "채팅방에서 접수된 신고를 검토하고 제재를 처리합니다."
                          : "Review reports submitted from chat rooms and process sanctions."}
                      </p>
                    </div>
                    <button
                      onClick={fetchReports}
                      className="text-xs bg-white/10 hover:bg-white/20 text-[#203b31] px-3 py-1.5 rounded-lg transition"
                    >
                      {adminLocale === "ko" ? "🔄 새로고침" : "🔄 Refresh"}
                    </button>
                  </div>

                  {/* 필터/검색/정렬 UI */}
                  <div className="flex flex-wrap gap-2 items-center">
                    <div className="flex gap-1">
                      {(["all", "pending", "reviewed"] as const).map((f) => (
                        <button
                          key={f}
                          onClick={() => setReportFilter(f)}
                          className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${reportFilter === f ? "bg-red-500 text-white" : "bg-white/10 text-[#607166] hover:bg-white/20"}`}
                        >
                          {adminLocale === "ko"
                            ? f === "all"
                              ? "전체"
                              : f === "pending"
                                ? "미처리"
                                : "처리완료"
                            : f === "all"
                              ? "All"
                              : f === "pending"
                                ? "Pending"
                                : "Resolved"}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={reportSearch}
                      onChange={(e) => setReportSearch(e.target.value)}
                      placeholder={
                        adminLocale === "ko"
                          ? "신고자/피신고자/사유 검색..."
                          : "Search reporter/reported/reason..."
                      }
                      className="flex-1 min-w-[160px] bg-white/10 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-[#203b31] placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-red-500"
                    />
                    <select
                      value={reportSort}
                      onChange={(e) =>
                        setReportSort(
                          e.target.value as "latest" | "most_reported",
                        )
                      }
                      className="bg-white/10 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-[#203b31] focus:outline-none focus:ring-1 focus:ring-red-500"
                    >
                      {adminLocale === "ko" ? (
                        <>
                          <option value="latest">최신순</option>
                          <option value="most_reported">
                            누적 신고 많은 순
                          </option>
                        </>
                      ) : (
                        <>
                          <option value="latest">Latest</option>
                          <option value="most_reported">Most Reported</option>
                        </>
                      )}
                    </select>
                  </div>

                  {reportsLoading ? (
                    <div className="text-center py-10 text-[#607166]">
                      {adminLocale === "ko"
                        ? "신고 목록 로딩 중..."
                        : "Loading reports..."}
                    </div>
                  ) : filteredReports.length === 0 ? (
                    <div className="text-center py-10 text-[#607166]">
                      {reports.length === 0
                        ? adminLocale === "ko"
                          ? "접수된 신고가 없습니다."
                          : "No reports submitted."
                        : adminLocale === "ko"
                          ? "검색/필터 조건에 맞는 신고가 없습니다."
                          : "No reports match the search/filter."}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filteredReports.map((report) => (
                        <div
                          key={report.id}
                          className={`rounded-xl p-4 border ${report.status === "pending" ? "border-red-500/30 bg-red-500/5" : "border-white/10 bg-white/5"}`}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded-full ${report.status === "pending" ? "bg-red-500 text-white" : "bg-[#e1e8dc] text-[#607166]"}`}
                              >
                                {adminLocale === "ko"
                                  ? report.status === "pending"
                                    ? "미처리"
                                    : "처리완료"
                                  : report.status === "pending"
                                    ? "Pending"
                                    : "Resolved"}
                              </span>
                              <span className="text-xs text-gray-500">
                                {fmtDate(report.created_at)}
                              </span>
                            </div>
                            <button
                              onClick={() =>
                                chatPreview?.reportId === report.id
                                  ? setChatPreview(null)
                                  : fetchChatPreview(report.id, report.room_id)
                              }
                              className="text-xs text-[#176b57] hover:text-[#176b57] transition"
                            >
                              {adminLocale === "ko"
                                ? `💬 채팅 내역 ${chatPreview?.reportId === report.id ? "닫기" : "보기"}`
                                : `💬 Chat Log ${chatPreview?.reportId === report.id ? "Close" : "View"}`}
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                            <div>
                              <span className="text-gray-500 text-xs">
                                {adminLocale === "ko" ? "신고자" : "Reporter"}
                              </span>
                              <p className="text-[#203b31] font-medium">
                                {report.reporter?.nickname ||
                                  report.reporter?.name}
                                <span className="text-gray-500 text-xs ml-1">
                                  ({report.reporter?.role})
                                </span>
                              </p>
                            </div>
                            <div>
                              <span className="text-gray-500 text-xs">
                                {adminLocale === "ko" ? "피신고자" : "Reported"}
                              </span>
                              <p className="text-red-700 font-medium flex items-center gap-1 flex-wrap">
                                {report.reported?.nickname ||
                                  report.reported?.name}
                                <span className="text-gray-500 text-xs">
                                  ({report.reported?.role})
                                </span>
                                {report.reported?.status === "SUSPENDED" && (
                                  <span className="text-xs bg-red-50 text-red-700 px-1.5 py-0.5 rounded-full">
                                    {adminLocale === "ko"
                                      ? "정지됨"
                                      : "Suspended"}
                                  </span>
                                )}
                                <span
                                  className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                    report.reportedTotalCount >= 5
                                      ? "bg-red-500 text-white"
                                      : report.reportedTotalCount >= 3
                                        ? "bg-orange-500 text-white"
                                        : "bg-yellow-500/20 text-yellow-700"
                                  }`}
                                >
                                  {adminLocale === "ko"
                                    ? `🚨 누적 ${report.reportedTotalCount}회`
                                    : `🚨 Rep.${report.reportedTotalCount}`}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="text-sm text-[#607166] mb-3">
                            <span className="text-gray-500">
                              {adminLocale === "ko"
                                ? "신고 사유: "
                                : "Reason: "}
                            </span>
                            {report.reason}
                          </div>

                          {chatPreview?.reportId === report.id && (
                            <div className="bg-black/30 border border-white/10 rounded-lg p-3 mb-3 max-h-48 overflow-y-auto">
                              <p className="text-xs font-bold text-gray-500 mb-2">
                                {adminLocale === "ko"
                                  ? "채팅 내역 (최근 30건)"
                                  : "Chat Log (Last 30)"}
                              </p>
                              {chatPreview?.messages?.map((msg, i) => (
                                <div
                                  key={i}
                                  className="text-xs text-[#607166] mb-1"
                                >
                                  <span className="text-gray-600">
                                    {new Date(
                                      msg.created_at,
                                    ).toLocaleTimeString("ko-KR", {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                  <span className="ml-2 font-bold text-[#176b57]">
                                    {(msg.sender as any)?.nickname ||
                                      (msg.sender as any)?.name ||
                                      msg.sender_id?.slice(0, 8)}
                                  </span>
                                  <span className="ml-2 text-[#607166]">
                                    {msg.content}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex items-center justify-between">
                            {report.status === "pending" ? (
                              <button
                                onClick={() =>
                                  setReportSuspendModal({
                                    userId: report.reported?.user_id,
                                    role: (report.reported?.role?.toUpperCase() ||
                                      "") as "PRO" | "CUSTOMER" | "",
                                    currentStatus:
                                      report.reported?.status || "ACTIVE",
                                  })
                                }
                                className="text-xs bg-red-500 hover:bg-red-600 text-white font-bold px-4 py-2 rounded-lg transition"
                              >
                                {adminLocale === "ko"
                                  ? "⚡ 제재 처리"
                                  : "⚡ Sanction"}
                              </button>
                            ) : (
                              <p className="text-xs text-gray-500">
                                {adminLocale === "ko"
                                  ? `처리 메모: ${report.admin_note}`
                                  : `Memo: ${report.admin_note}`}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 신고 탭 전용 제재 모달 */}
                  {reportSuspendModal && (
                    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                      <div className="bg-[#f4f6ef] border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl">
                        <h3 className="text-lg font-bold text-[#203b31] mb-1">
                          {adminLocale === "ko"
                            ? "⚡ 제재 처리"
                            : "⚡ Sanction"}
                        </h3>
                        <p className="text-sm text-[#607166] mb-4">
                          {adminLocale === "ko" ? "대상: " : "Target: "}
                          <span className="font-bold text-red-700">
                            {reports.find(
                              (r) =>
                                r.reported?.user_id ===
                                  reportSuspendModal.userId &&
                                r.status === "pending",
                            )?.reported?.nickname ||
                              reports.find(
                                (r) =>
                                  r.reported?.user_id ===
                                    reportSuspendModal.userId &&
                                  r.status === "pending",
                              )?.reported?.name ||
                              reportSuspendModal.userId}
                          </span>
                        </p>
                        <div className="flex gap-2 mb-4">
                          {(["warning", "temporary", "permanent"] as const).map(
                            (type) => (
                              <button
                                key={type}
                                onClick={() => setSuspendType(type)}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold border transition ${suspendType === type ? "bg-red-500 text-white border-red-500" : "bg-white/5 text-[#607166] border-white/10 hover:border-red-400"}`}
                              >
                                {adminLocale === "ko"
                                  ? type === "warning"
                                    ? "⚠️ 경고"
                                    : type === "temporary"
                                      ? "⏱ 임시정지"
                                      : "🚫 영구정지"
                                  : type === "warning"
                                    ? "⚠️ Warning"
                                    : type === "temporary"
                                      ? "⏱ Temp Suspend"
                                      : "🚫 Permanent Ban"}
                              </button>
                            ),
                          )}
                        </div>
                        {suspendType === "temporary" && (
                          <div className="mb-4">
                            <label className="block text-xs font-bold text-[#607166] mb-1">
                              {adminLocale === "ko"
                                ? "정지 기간"
                                : "Suspension Period"}
                            </label>
                            <select
                              value={suspendDays}
                              onChange={(e) =>
                                setSuspendDays(Number(e.target.value))
                              }
                              className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-sm text-[#203b31] focus:outline-none focus:ring-2 focus:ring-red-500"
                            >
                              {adminLocale === "ko" ? (
                                <>
                                  <option value={1}>1일</option>
                                  <option value={3}>3일</option>
                                  <option value={7}>7일</option>
                                </>
                              ) : (
                                <>
                                  <option value={1}>1 day</option>
                                  <option value={3}>3 days</option>
                                  <option value={7}>7 days</option>
                                </>
                              )}
                            </select>
                          </div>
                        )}
                        <textarea
                          value={reportSuspendReason}
                          onChange={(e) =>
                            setReportSuspendReason(e.target.value)
                          }
                          placeholder={
                            adminLocale === "ko"
                              ? "제재 사유를 입력하세요 (유저에게 표시됩니다)"
                              : "Enter sanction reason (shown to user)"
                          }
                          className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-[#203b31] h-24 resize-none focus:outline-none focus:ring-2 focus:ring-red-500 mb-4"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setReportSuspendModal(null);
                              setReportSuspendReason("");
                              setSuspendType("warning");
                            }}
                            className="flex-1 border border-white/10 text-[#607166] font-bold py-2 rounded-xl text-sm hover:bg-white/5 transition"
                          >
                            {adminLocale === "ko" ? "취소" : "Cancel"}
                          </button>
                          <button
                            onClick={handleSuspend}
                            disabled={
                              suspendSubmitting || !reportSuspendReason.trim()
                            }
                            className="flex-1 bg-red-500 hover:bg-red-600 text-white font-bold py-2 rounded-xl text-sm disabled:opacity-50 transition"
                          >
                            {suspendSubmitting
                              ? adminLocale === "ko"
                                ? "처리 중..."
                                : "Processing..."
                              : adminLocale === "ko"
                                ? "제재 확정"
                                : "Confirm Sanction"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
              {/* ═══ DB CATEGORY MANAGEMENT ═══ */}
              {tab === "categories" && (
                <>
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h1 className="text-2xl font-black text-[#203b31]">
                        {adminLocale === "ko"
                          ? "🏷️ 카테고리/단가표 관리"
                          : "🏷️ Category / Pricing Management"}
                      </h1>
                      <p className="text-sm text-[#607166] mt-1">
                        {adminLocale === "ko"
                          ? "플랫폼의 서비스 카테고리와 견적 발송 단가를 관리합니다."
                          : "Manage service categories and quote sending prices for the platform."}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={categoryDepth1Filter}
                        onChange={(e) => {
                          setCategoryDepth1Filter(e.target.value);
                          setCategoryDepth2Filter("all");
                        }}
                        className="bg-white border border-[#e2e8df] rounded-lg px-3 py-2 text-sm text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                      >
                        <option value="all">
                          {adminLocale === "ko"
                            ? "Depth 1 (전체)"
                            : "Depth 1 (All)"}
                        </option>
                        {Array.from(
                          new Set(
                            dbCategories.map((c) => c.depth1).filter(Boolean),
                          ),
                        )
                          .sort()
                          .map((d1: any) => (
                            <option key={d1} value={d1}>
                              {d1}
                            </option>
                          ))}
                      </select>
                      {categoryDepth1Filter !== "all" && (
                        <select
                          value={categoryDepth2Filter}
                          onChange={(e) =>
                            setCategoryDepth2Filter(e.target.value)
                          }
                          className="bg-white border border-[#e2e8df] rounded-lg px-3 py-2 text-sm text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                        >
                          <option value="all">
                            {adminLocale === "ko"
                              ? "Depth 2 (전체)"
                              : "Depth 2 (All)"}
                          </option>
                          {Array.from(
                            new Set(
                              dbCategories
                                .filter(
                                  (c) => c.depth1 === categoryDepth1Filter,
                                )
                                .map((c) => c.depth2)
                                .filter(Boolean),
                            ),
                          )
                            .sort()
                            .map((d2: any) => (
                              <option key={d2} value={d2}>
                                {d2}
                              </option>
                            ))}
                        </select>
                      )}
                      <button
                        onClick={() => {
                          setIsAddingCategory(true);
                          setEditingCategory({
                            name: "",
                            base_price: 500,
                            is_active: true,
                          });
                        }}
                        className="bg-[#176b57] hover:bg-[#124c40] text-white px-4 py-2 rounded-lg font-bold text-sm shadow-md transition"
                      >
                        {adminLocale === "ko"
                          ? "+ 새 카테고리 추가"
                          : "+ Add Category"}
                      </button>
                    </div>
                  </div>

                  {!editingCategory && !isAddingCategory ? (
                    <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto shadow-sm">
                      <table className="w-full text-sm text-left text-[#607166]">
                        <thead className="text-xs uppercase bg-[#f4f6ef] text-gray-500">
                          <tr>
                            <th className="px-5 py-4 font-black text-[#607166]">
                              Depth 1
                            </th>
                            <th className="px-5 py-4 font-black text-[#607166]">
                              Depth 2
                            </th>
                            <th className="px-5 py-4 font-black text-[#607166]">
                              {adminLocale === "ko"
                                ? "카테고리명"
                                : "Category Name"}
                            </th>
                            <th className="px-5 py-4 font-black text-[#607166] text-right">
                              {adminLocale === "ko"
                                ? "기본 견적단가 (Cost)"
                                : "Base Quote Price"}
                            </th>
                            <th className="px-5 py-4 font-black text-[#607166] text-center">
                              {adminLocale === "ko" ? "활성 상태" : "Active"}
                            </th>
                            <th className="px-5 py-4 font-black text-[#607166] text-center">
                              {adminLocale === "ko" ? "수정일" : "Updated"}
                            </th>
                            <th className="px-5 py-4 text-right">
                              {adminLocale === "ko" ? "관리" : "Actions"}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {dbCategories
                            .filter(
                              (cat) =>
                                (categoryDepth1Filter === "all" ||
                                  cat.depth1 === categoryDepth1Filter) &&
                                (categoryDepth2Filter === "all" ||
                                  cat.depth2 === categoryDepth2Filter),
                            )
                            .map((cat) => (
                              <tr
                                key={cat.id}
                                className="border-b border-[#e2e8df] hover:bg-[#eef2e9] transition"
                              >
                                <td className="px-5 py-3 text-sm text-[#607166] font-medium">
                                  {cat.depth1 || "-"}
                                </td>
                                <td className="px-5 py-3 text-sm text-[#607166] font-medium">
                                  {cat.depth2 || "-"}
                                </td>
                                <td className="px-5 py-3 font-bold text-[#203b31] text-base">
                                  {cat.name}
                                </td>
                                <td className="px-5 py-3 text-right font-mono font-bold text-[#176b57]">
                                  {fmtNum(cat.base_price)}
                                </td>
                                <td className="px-5 py-3 text-center">
                                  <span
                                    className={`px-2 py-1 rounded text-xs font-bold ${cat.is_active ? "bg-green-50 text-green-700" : "bg-red-50 text-red-500"}`}
                                  >
                                    {adminLocale === "ko"
                                      ? cat.is_active
                                        ? "운영 중"
                                        : "사용 안함"
                                      : cat.is_active
                                        ? "Active"
                                        : "Inactive"}
                                  </span>
                                </td>
                                <td className="px-5 py-3 text-center text-gray-500 text-xs">
                                  {fmtDate(cat.updated_at || cat.created_at)}
                                </td>
                                <td className="px-5 py-3 text-right">
                                  <button
                                    onClick={() =>
                                      setEditingCategory({ ...cat })
                                    }
                                    className="text-[#21846b] hover:text-[#176b57] font-bold px-3 py-1 bg-[#e8f1e7] rounded transition text-xs mr-2"
                                  >
                                    {adminLocale === "ko" ? "수정" : "Edit"}
                                  </button>
                                  <button
                                    onClick={() => setDeletingCategory(cat)}
                                    className="text-red-500 hover:text-red-700 font-bold px-3 py-1 bg-red-50 rounded transition text-xs"
                                  >
                                    {adminLocale === "ko" ? "삭제" : "Delete"}
                                  </button>
                                </td>
                              </tr>
                            ))}
                          {dbCategories.filter(
                            (cat) =>
                              (categoryDepth1Filter === "all" ||
                                cat.depth1 === categoryDepth1Filter) &&
                              (categoryDepth2Filter === "all" ||
                                cat.depth2 === categoryDepth2Filter),
                          ).length === 0 && (
                            <tr>
                              <td
                                colSpan={7}
                                className="px-5 py-8 text-center text-gray-500"
                              >
                                {adminLocale === "ko"
                                  ? "카테고리 데이터가 없습니다. DB 마이그레이션을 확인하세요."
                                  : "No category data. Check DB migration."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleSaveCategory}
                      className="bg-white p-6 rounded-xl border border-[#e2e8df] shadow-md max-w-2xl"
                    >
                      <div className="flex justify-between items-center mb-6 border-b border-[#e2e8df] pb-4">
                        <h3 className="font-bold text-xl text-[#203b31]">
                          {isAddingCategory
                            ? adminLocale === "ko"
                              ? "새 카테고리 추가"
                              : "Add Category"
                            : adminLocale === "ko"
                              ? "카테고리 단가 수정"
                              : "Edit Category Price"}
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategory(null);
                            setIsAddingCategory(false);
                          }}
                          className="text-[#607166] hover:text-[#203b31] font-bold p-2 bg-[#eef2e9] rounded-full hover:bg-[#e1e8dc] transition"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="space-y-6">
                        <div>
                          <div className="flex gap-4 mb-4">
                            <div className="flex-1">
                              <label className="block text-sm font-bold text-[#607166] mb-2">
                                {adminLocale === "ko"
                                  ? "대분류 (Depth 1)"
                                  : "Category (Depth 1)"}
                              </label>
                              <input
                                type="text"
                                value={editingCategory.depth1 || ""}
                                onChange={(e) =>
                                  setEditingCategory({
                                    ...editingCategory,
                                    depth1: e.target.value,
                                  })
                                }
                                className="w-full bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-4 py-3 text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b] font-bold"
                                disabled={!isAddingCategory}
                                placeholder={
                                  adminLocale === "ko"
                                    ? "예: 이사/청소"
                                    : "e.g. Moving/Cleaning"
                                }
                              />
                            </div>
                            <div className="flex-1">
                              <label className="block text-sm font-bold text-[#607166] mb-2">
                                {adminLocale === "ko"
                                  ? "중분류 (Depth 2)"
                                  : "Sub-category (Depth 2)"}
                              </label>
                              <input
                                type="text"
                                value={editingCategory.depth2 || ""}
                                onChange={(e) =>
                                  setEditingCategory({
                                    ...editingCategory,
                                    depth2: e.target.value,
                                  })
                                }
                                className="w-full bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-4 py-3 text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b] font-bold"
                                disabled={!isAddingCategory}
                                placeholder={
                                  adminLocale === "ko"
                                    ? "예: 이사"
                                    : "e.g. Moving"
                                }
                              />
                            </div>
                          </div>
                          <label className="block text-sm font-bold text-[#607166] mb-2">
                            {adminLocale === "ko"
                              ? "카테고리명 (리프 노드)"
                              : "Category Name (Leaf)"}
                          </label>
                          <input
                            type="text"
                            value={editingCategory.name}
                            onChange={(e) =>
                              setEditingCategory({
                                ...editingCategory,
                                name: e.target.value,
                              })
                            }
                            className="w-full bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-4 py-3 text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b] font-bold"
                            required
                            disabled={!isAddingCategory}
                            placeholder={
                              adminLocale === "ko"
                                ? "예: 소형 이사"
                                : "e.g. Small Moving"
                            }
                          />
                          {!isAddingCategory && (
                            <p className="text-xs text-orange-700 mt-2 font-bold py-1 px-2 bg-orange-50 rounded inline-block">
                              {adminLocale === "ko"
                                ? "🔗 기준 카테고리명 및 분류는 시스템 매칭 무결성을 위해 수정 불가합니다."
                                : "🔗 Category name and classification cannot be edited to preserve system integrity."}
                            </p>
                          )}
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-[#607166] mb-2">
                            {adminLocale === "ko"
                              ? "기본 견적단가 (캐시 차감액)"
                              : "Base Quote Price (Credits Deducted)"}
                          </label>
                          <div className="relative">
                            <input
                              type="number"
                              min="0"
                              value={editingCategory.base_price}
                              onChange={(e) =>
                                setEditingCategory({
                                  ...editingCategory,
                                  base_price: parseInt(e.target.value) || 0,
                                })
                              }
                              className="w-full bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-4 py-3 text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b] font-mono text-lg font-bold"
                              required
                            />
                          </div>
                          <p className="text-xs text-[#176b57] mt-2">
                            {adminLocale === "ko"
                              ? "이 카테고리에서 고수가 견적서를 낼 때마다 차감할 캐시 비용입니다."
                              : "The credits amount deducted each time a pro sends a quote in this category."}
                          </p>
                        </div>
                        <div>
                          <label className="flex items-center gap-3 bg-[#f4f6ef] p-4 rounded-xl border border-[#e2e8df] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editingCategory.is_active}
                              onChange={(e) =>
                                setEditingCategory({
                                  ...editingCategory,
                                  is_active: e.target.checked,
                                })
                              }
                              className="w-5 h-5 accent-[#176b57] rounded"
                            />
                            <span className="text-sm font-bold text-[#253d32]">
                              {adminLocale === "ko"
                                ? "서비스 활성화 상태 여부"
                                : "Service active status"}
                            </span>
                          </label>
                        </div>
                      </div>
                      <div className="mt-8 pt-6 border-t border-[#e2e8df] flex justify-end gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategory(null);
                            setIsAddingCategory(false);
                          }}
                          className="px-5 py-2.5 rounded-lg text-sm font-bold text-[#607166] hover:text-[#203b31] transition"
                        >
                          {adminLocale === "ko" ? "취소" : "Cancel"}
                        </button>
                        <button
                          type="submit"
                          className="bg-[#176b57] hover:bg-[#124c40] text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-md transition"
                        >
                          {isAddingCategory
                            ? adminLocale === "ko"
                              ? "저장하기"
                              : "Save"
                            : adminLocale === "ko"
                              ? "수정 내역 반영"
                              : "Apply Changes"}
                        </button>
                      </div>
                    </form>
                  )}

                  {deletingCategory && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
                      <div className="bg-[#f4f6ef] border border-red-200 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden shadow-red-900/20">
                        <div className="bg-red-950/40 p-5 border-b border-red-200">
                          <h2 className="text-red-700 font-bold text-lg mb-1">
                            {adminLocale === "ko"
                              ? "카테고리 삭제 확인"
                              : "Confirm Delete Category"}
                          </h2>
                          <p className="text-xs text-red-700 leading-relaxed">
                            {adminLocale === "ko" ? (
                              <>
                                정말 이 카테고리{" "}
                                <span className="text-red-700 font-bold">
                                  [{deletingCategory.name}]
                                </span>
                                를 삭제하시겠습니까?
                                <br />이 작업은 되돌릴 수 없습니다.
                              </>
                            ) : (
                              <>
                                Are you sure you want to delete{" "}
                                <span className="text-red-700 font-bold">
                                  [{deletingCategory.name}]
                                </span>
                                ?<br />
                                This action cannot be undone.
                              </>
                            )}
                          </p>
                        </div>
                        <div className="p-5 flex gap-2 justify-end">
                          <button
                            onClick={() => setDeletingCategory(null)}
                            className="px-5 py-2.5 rounded-lg text-sm font-bold text-[#607166] hover:text-[#203b31] transition"
                          >
                            {adminLocale === "ko" ? "취소" : "Cancel"}
                          </button>
                          <button
                            onClick={handleDeleteCategory}
                            className="px-5 py-2.5 rounded-lg text-sm font-bold bg-red-600 hover:bg-red-500 text-white transition"
                          >
                            {adminLocale === "ko"
                              ? "영구 삭제"
                              : "Delete Permanently"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
              {/* ═══ PRO MANAGEMENT ═══ */}
              {tab === "pro" && (
                <>
                  <h1 className="text-2xl font-black mb-4">
                    {adminLocale === "ko"
                      ? "🔧 고수 관리"
                      : "🔧 Pro Management"}
                  </h1>
                  <div className="flex flex-col sm:flex-row gap-2 mb-4">
                    <input
                      type="text"
                      value={proSearch}
                      onChange={(e) => setProSearch(e.target.value)}
                      placeholder={
                        adminLocale === "ko"
                          ? "이름 / 활동명 / 이메일 / ID 검색..."
                          : "Search name / nickname / email / ID..."
                      }
                      className="flex-1 bg-white border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                    />
                    <select
                      value={proFilter}
                      onChange={(e) => setProFilter(e.target.value as any)}
                      className="bg-white border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31]"
                    >
                      <option value="all">
                        {adminLocale === "ko" ? "전체" : "All"}
                      </option>
                      <option value="suspended">
                        {adminLocale === "ko" ? "정지됨" : "Suspended"}
                      </option>
                      <option value="deleted">
                        {adminLocale === "ko" ? "탈퇴됨" : "Deleted"}
                      </option>
                    </select>
                  </div>
                  <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                          <th className="p-2.5 text-left">
                            {adminLocale === "ko" ? "이름" : "Name"}
                          </th>
                          <th className="p-2.5 text-left">
                            {adminLocale === "ko" ? "이메일/ID" : "Email/ID"}
                          </th>
                          <th className="p-2.5 text-left">
                            {adminLocale === "ko" ? "전화번호" : "Phone"}
                          </th>
                          <th className="p-2.5 text-right">
                            {adminLocale === "ko" ? "캐시" : "Cash"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "가입일" : "Joined"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "상태" : "Status"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "액션" : "Actions"}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPros.map((p) => (
                          <tr
                            key={p.pro_id}
                            className={`border-b border-[#e2e8df] hover:bg-[#eef2e9] cursor-pointer ${p.status === "SUSPENDED" || p.status === "DELETED" ? "opacity-40" : ""}`}
                          >
                            <td
                              className="p-2.5"
                              onClick={() => loadUserDetail(p.pro_id, "PRO")}
                            >
                              <div className="font-semibold text-[#203b31] hover:text-[#176b57] transition">
                                {p.nickname ||
                                  p.name ||
                                  (adminLocale === "ko"
                                    ? "(미설정)"
                                    : "(Not set)")}
                              </div>
                            </td>
                            <td
                              className="p-2.5 text-[#607166] text-xs font-mono"
                              onClick={() => loadUserDetail(p.pro_id, "PRO")}
                            >
                              {p.email || p.pro_id.slice(0, 12) + "..."}
                            </td>
                            <td className="p-2.5 text-[#607166] text-xs">
                              {p.phone || "-"}
                            </td>
                            <td className="p-2.5 text-right">
                              <span className="font-bold text-[#176b57]">
                                {fmtNum(p.current_cash)}
                              </span>
                              {(p.bonus_cash || 0) > 0 && (
                                <span className="text-green-700 text-xs ml-1">
                                  (+🎁{fmtNum(p.bonus_cash)})
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-center text-xs text-[#607166]">
                              {p.created_at
                                ? new Date(p.created_at)
                                    .toISOString()
                                    .slice(0, 10)
                                : "-"}
                            </td>
                            <td className="p-2.5 text-center">
                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded-full ${p.status === "DELETED" ? "bg-[#f4f6ef] text-gray-500 line-through" : p.status === "SUSPENDED" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                              >
                                {p.status === "DELETED"
                                  ? adminLocale === "ko"
                                    ? "삭제됨"
                                    : "Deleted"
                                  : p.status === "SUSPENDED"
                                    ? adminLocale === "ko"
                                      ? "정지"
                                      : "Suspended"
                                    : adminLocale === "ko"
                                      ? "활성"
                                      : "Active"}
                              </span>
                            </td>
                            <td className="p-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                {/* 충전/환불 버튼 — ADMIN 전용 */}
                                {adminRole === "ADMIN" && (
                                  <>
                                    <button
                                      onClick={() => {
                                        setCashModal({
                                          pro: p,
                                          type: "charge",
                                        });
                                        setCashAmount("");
                                        setCashDesc("");
                                      }}
                                      disabled={p.status === "DELETED"}
                                      className={`text-xs px-2 py-1 rounded font-bold ${p.status === "DELETED" ? "bg-[#eef2e9] text-gray-500 cursor-not-allowed" : "bg-[#176b57] hover:bg-[#124c40] text-white"}`}
                                    >
                                      {adminLocale === "ko" ? "충전" : "Top-up"}
                                    </button>
                                    <button
                                      onClick={() => {
                                        setCashModal({
                                          pro: p,
                                          type: "refund",
                                        });
                                        setCashAmount("");
                                        setCashDesc("");
                                      }}
                                      disabled={p.status === "DELETED"}
                                      className={`text-xs px-2 py-1 rounded font-bold ${p.status === "DELETED" ? "bg-[#eef2e9] text-gray-500 cursor-not-allowed" : "bg-orange-600 hover:bg-orange-700 text-white"}`}
                                    >
                                      {adminLocale === "ko" ? "환불" : "Refund"}
                                    </button>
                                  </>
                                )}
                                {/* 정지 버튼 — ADMIN, ADMIN_OPERATION 모두 표시 */}
                                {(adminRole === "ADMIN" ||
                                  adminRole === "ADMIN_OPERATION") && (
                                  <button
                                    onClick={() =>
                                      toggleSuspend(
                                        p.pro_id,
                                        p.status || "ACTIVE",
                                        true,
                                      )
                                    }
                                    disabled={p.status === "DELETED"}
                                    className={`text-xs px-2 py-1 rounded font-bold ${p.status === "DELETED" ? "bg-[#eef2e9] text-gray-500 cursor-not-allowed" : p.status === "SUSPENDED" ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}
                                  >
                                    {p.status === "SUSPENDED"
                                      ? adminLocale === "ko"
                                        ? "해제"
                                        : "Unsuspend"
                                      : adminLocale === "ko"
                                        ? "정지"
                                        : "Suspend"}
                                  </button>
                                )}
                                {/* [운영정책] 삭제 버튼 비활성화 — 데이터 무결성 보호 (정지 기능으로 대체 운영) */}
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredPros.length === 0 && (
                          <tr>
                            <td
                              colSpan={7}
                              className="p-6 text-center text-gray-500"
                            >
                              {adminLocale === "ko"
                                ? "결과 없음"
                                : "No results"}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-gray-600 mt-2">
                    {adminLocale === "ko"
                      ? `${filteredPros.length}명 / 전체 ${pros.length}명`
                      : `${filteredPros.length} / ${pros.length} total`}
                  </p>
                </>
              )}
              {/* ═══ CUSTOMER MANAGEMENT ═══ */}
              {tab === "customer" && (
                <>
                  <h1 className="text-2xl font-black mb-4">
                    {adminLocale === "ko"
                      ? "👥 고객 관리"
                      : "👥 Customer Management"}
                  </h1>
                  <input
                    type="text"
                    value={custSearch}
                    onChange={(e) => setCustSearch(e.target.value)}
                    placeholder={
                      adminLocale === "ko"
                        ? "이름 / 활동명 / 이메일 / 전화번호 검색..."
                        : "Search name / nickname / email / phone..."
                    }
                    className="w-full sm:w-96 bg-white border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#21846b] mb-4"
                  />
                  <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                          <th className="p-2.5 text-left">
                            {adminLocale === "ko" ? "이름" : "Name"}
                          </th>
                          <th className="p-2.5 text-left">
                            {adminLocale === "ko" ? "이메일" : "Email"}
                          </th>
                          <th className="p-2.5 text-left">
                            {adminLocale === "ko" ? "전화번호" : "Phone"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "가입일" : "Joined"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "상태" : "Status"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "액션" : "Actions"}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCustomers.map((c) => (
                          <tr
                            key={c.user_id}
                            className={`border-b border-[#e2e8df] hover:bg-[#eef2e9] cursor-pointer ${c.status === "SUSPENDED" || c.status === "DELETED" ? "opacity-40" : ""}`}
                          >
                            <td
                              className="p-2.5"
                              onClick={() =>
                                loadUserDetail(c.user_id, "CUSTOMER")
                              }
                            >
                              <div className="font-semibold text-[#203b31] hover:text-[#176b57]">
                                {c.nickname ||
                                  c.name ||
                                  (adminLocale === "ko"
                                    ? "(미설정)"
                                    : "(Not set)")}
                              </div>
                              <div className="text-xs text-gray-500 font-mono">
                                {c.user_id.slice(0, 12)}...
                              </div>
                            </td>
                            <td className="p-2.5 text-[#607166] text-xs">
                              {c.email || "-"}
                            </td>
                            <td className="p-2.5 text-[#607166] text-sm">
                              {c.phone || "-"}
                            </td>
                            <td className="p-2.5 text-center text-[#607166] text-xs">
                              {c.created_at ? fmtDate(c.created_at) : "-"}
                            </td>
                            <td className="p-2.5 text-center">
                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded-full ${c.status === "DELETED" ? "bg-[#f4f6ef] text-gray-500 line-through" : c.status === "SUSPENDED" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                              >
                                {c.status === "DELETED"
                                  ? adminLocale === "ko"
                                    ? "삭제됨"
                                    : "Deleted"
                                  : c.status === "SUSPENDED"
                                    ? adminLocale === "ko"
                                      ? "정지"
                                      : "Suspended"
                                    : adminLocale === "ko"
                                      ? "활성"
                                      : "Active"}
                              </span>
                            </td>
                            <td className="p-2.5 text-center">
                              {/* 정지 버튼 — ADMIN, ADMIN_OPERATION 모두 표시 */}
                              {(adminRole === "ADMIN" ||
                                adminRole === "ADMIN_OPERATION") && (
                                <button
                                  onClick={() =>
                                    toggleSuspend(
                                      c.user_id,
                                      c.status || "ACTIVE",
                                      false,
                                    )
                                  }
                                  className={`text-xs px-3 py-1 rounded font-bold ${c.status === "SUSPENDED" ? "bg-green-600 text-white" : "bg-red-600 text-white"}`}
                                >
                                  {c.status === "SUSPENDED"
                                    ? adminLocale === "ko"
                                      ? "해제"
                                      : "Unsuspend"
                                    : adminLocale === "ko"
                                      ? "정지"
                                      : "Suspend"}
                                </button>
                              )}
                              {/* [운영정책] 삭제 버튼 비활성화 — 데이터 무결성 보호 (정지 기능으로 대체 운영) */}
                            </td>
                          </tr>
                        ))}
                        {filteredCustomers.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="p-6 text-center text-gray-500"
                            >
                              {adminLocale === "ko"
                                ? "결과 없음"
                                : "No results"}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-gray-600 mt-2">
                    {adminLocale === "ko"
                      ? `${filteredCustomers.length}명 / 전체 ${customers.length}명`
                      : `${filteredCustomers.length} / ${customers.length} total`}
                  </p>
                </>
              )}
              {/* ═══ ADMIN MANAGEMENT ═══ */}
              {tab === "admin_mgmt" && (
                <>
                  <h1 className="text-2xl font-black mb-4">
                    {adminLocale === "ko"
                      ? "🛡️ 관리자 관리"
                      : "🛡️ Admin Management"}
                  </h1>

                  {/* ── 신규 관리자 승급 섹션 ── */}
                  <div className="bg-white border border-[#e2e8df] rounded-xl p-4 mb-6">
                    <h2 className="text-sm font-bold text-[#607166] mb-3">
                      {adminLocale === "ko"
                        ? "➕ 신규 관리자 승급"
                        : "➕ Promote New Admin"}
                    </h2>
                    <div className="flex flex-wrap gap-2 items-center">
                      <input
                        type="email"
                        value={promoteEmail}
                        onChange={(e) => setPromoteEmail(e.target.value)}
                        placeholder={
                          adminLocale === "ko"
                            ? "승급할 계정 이메일 입력"
                            : "Enter email to promote"
                        }
                        className="bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-3 py-2 text-sm text-[#203b31] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#21846b] w-72"
                      />
                      <select
                        value={promoteRole}
                        onChange={(e) =>
                          setPromoteRole(
                            e.target.value as
                              "ADMIN_OPERATION" | "ADMIN_VIEWER",
                          )
                        }
                        className="bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-3 py-2 text-sm text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                      >
                        <option value="ADMIN_OPERATION">
                          {adminLocale === "ko"
                            ? "🔧 운영 관리자 (ADMIN_OPERATION)"
                            : "🔧 Operations Admin (ADMIN_OPERATION)"}
                        </option>
                        <option value="ADMIN_VIEWER">
                          {adminLocale === "ko"
                            ? "📊 뷰어 (ADMIN_VIEWER)"
                            : "📊 Viewer (ADMIN_VIEWER)"}
                        </option>
                      </select>
                      <button
                        onClick={handlePromoteAdmin}
                        disabled={promoting}
                        className="bg-[#176b57] hover:bg-[#124c40] disabled:bg-[#eef2e9] disabled:text-gray-500 text-white text-sm font-bold px-4 py-2 rounded-lg transition"
                      >
                        {promoting
                          ? adminLocale === "ko"
                            ? "처리 중..."
                            : "Processing..."
                          : adminLocale === "ko"
                            ? "승급"
                            : "Promote"}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      {adminLocale === "ko"
                        ? "※ ADMIN(최고 관리자) 등급은 이 화면에서 부여할 수 없습니다."
                        : "※ ADMIN (Super Admin) role cannot be granted from this screen."}
                    </p>
                  </div>

                  {/* ── 관리자 목록 ── */}
                  <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                          <th className="p-2.5 text-left">
                            {adminLocale === "ko" ? "이름" : "Name"}
                          </th>
                          <th className="p-2.5 text-left">
                            {adminLocale === "ko" ? "이메일" : "Email"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "등급" : "Role"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "가입일" : "Joined"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko"
                              ? "마지막 접속"
                              : "Last Active"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "상태" : "Status"}
                          </th>
                          <th className="p-2.5 text-center">
                            {adminLocale === "ko" ? "액션" : "Actions"}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {admins.map((a) => (
                          <tr
                            key={a.user_id}
                            className="border-b border-[#e2e8df] hover:bg-[#eef2e9]"
                          >
                            <td className="p-2.5">
                              <div className="font-semibold text-[#203b31]">
                                {a.nickname ||
                                  a.name ||
                                  (adminLocale === "ko"
                                    ? "(미설정)"
                                    : "(Not set)")}
                              </div>
                              <div className="text-xs text-gray-500 font-mono">
                                {a.user_id.slice(0, 12)}...
                              </div>
                            </td>
                            <td className="p-2.5 text-[#607166] text-xs">
                              {a.email || "-"}
                            </td>
                            <td className="p-2.5 text-center">
                              {a.role === "ADMIN" && (
                                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-700">
                                  {adminLocale === "ko"
                                    ? "👑 최고 관리자"
                                    : "👑 Super Admin"}
                                </span>
                              )}
                              {a.role === "ADMIN_OPERATION" && (
                                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#e8f1e7] text-[#176b57]">
                                  {adminLocale === "ko"
                                    ? "🔧 운영 관리자"
                                    : "🔧 Ops Admin"}
                                </span>
                              )}
                              {a.role === "ADMIN_VIEWER" && (
                                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#eef2e9] text-[#607166]">
                                  {adminLocale === "ko"
                                    ? "📊 뷰어"
                                    : "📊 Viewer"}
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-center text-[#607166] text-xs">
                              {a.created_at ? fmtDate(a.created_at) : "-"}
                            </td>
                            <td className="p-2.5 text-center">
                              {isOnline(a.last_sign_in_at) ? (
                                <span className="flex items-center justify-center gap-1 text-xs font-bold text-green-700">
                                  <span className="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                                  {ko ? "온라인" : "Online"}
                                </span>
                              ) : (
                                <span className="text-xs text-[#607166]">
                                  {formatRelativeTime(a.last_sign_in_at, adminLocale)}
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-center">
                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded-full ${a.status === "SUSPENDED" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"}`}
                              >
                                {a.status === "SUSPENDED"
                                  ? adminLocale === "ko"
                                    ? "정지"
                                    : "Suspended"
                                  : adminLocale === "ko"
                                    ? "활성"
                                    : "Active"}
                              </span>
                            </td>
                            <td className="p-2.5 text-center">
                              {/* 본인 계정 및 ADMIN 등급은 회수 불가 */}
                              {a.user_id !== adminId && a.role !== "ADMIN" && (
                                <button
                                  onClick={() =>
                                    setModal({
                                      type: "confirm",
                                      title:
                                        adminLocale === "ko"
                                          ? "권한 회수"
                                          : "Revoke Admin",
                                      message:
                                        adminLocale === "ko"
                                          ? "권한을 회수하면 해당 계정이 즉시 정지됩니다.\n계속하시겠습니까?"
                                          : "Revoking admin will immediately suspend the account.\nContinue?",
                                      onConfirm: () =>
                                        handleRevokeAdmin(a.user_id, a.email),
                                    })
                                  }
                                  disabled={revokeLoading === a.user_id}
                                  className="text-xs px-2 py-1 rounded font-bold bg-red-50 text-red-700 hover:bg-red-700 hover:text-white disabled:opacity-50 transition"
                                >
                                  {revokeLoading === a.user_id
                                    ? adminLocale === "ko"
                                      ? "처리 중..."
                                      : "Processing..."
                                    : adminLocale === "ko"
                                      ? "권한 회수"
                                      : "Revoke"}
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                        {admins.length === 0 && (
                          <tr>
                            <td
                              colSpan={7}
                              className="p-6 text-center text-gray-500"
                            >
                              {adminLocale === "ko"
                                ? "관리자 없음"
                                : "No admins"}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-gray-600 mt-2">
                    {admins.length}
                    {adminLocale === "ko" ? "명" : ""}
                  </p>
                </>
              )}
              {/* ═══ QUOTES/MATCHING ═══ */}
              {tab === "quotes" && (
                <>
                  {selectedRequest ? (
                    <div>
                      <button
                        onClick={() => setSelectedRequest(null)}
                        className="text-sm text-[#607166] hover:text-[#203b31] mb-4 flex items-center gap-1"
                      >
                        {adminLocale === "ko"
                          ? "← 요청 목록"
                          : "← Request List"}
                      </button>

                      <h1 className="text-2xl font-black mb-6 text-yellow-700">
                        {adminLocale === "ko"
                          ? "🚨 CS 관제탑 (Control Tower)"
                          : "🚨 CS Control Tower"}
                      </h1>

                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                        {/* 기본 요청 정보 */}
                        <div className="bg-white rounded-xl border border-[#e2e8df] p-6">
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h2 className="text-lg font-bold text-[#203b31]">
                                {(() => {
                                  const da = selectedRequest.dynamic_answers;
                                  if (
                                    da?._history &&
                                    Array.isArray(da._history)
                                  ) {
                                    const detailStep = da._history.find(
                                      (h: any) =>
                                        h.stepText
                                          ?.toLowerCase()
                                          .includes("detailed service"),
                                    );
                                    if (detailStep?.userAnswer)
                                      return detailStep.userAnswer;
                                  }
                                  return selectedRequest.service_type;
                                })()}
                              </h2>
                              <p className="text-sm text-[#607166]">
                                {selectedRequest.region}
                              </p>
                            </div>
                            <span
                              className={`text-xs font-bold px-3 py-1.5 rounded-full ${statusColor(selectedRequest.status)}`}
                            >
                              {statusLabel(selectedRequest.status)}
                            </span>
                          </div>
                          <p className="text-xs text-gray-500">
                            {adminLocale === "ko" ? "생성" : "Created"}:{" "}
                            {fmtDate(selectedRequest.created_at, adminLocale)}
                          </p>

                          {/* 고객 요청 상세 답변 — _history Q&A 형식 우선 */}
                          {selectedRequest.dynamic_answers &&
                            typeof selectedRequest.dynamic_answers ===
                              "object" &&
                            Object.keys(selectedRequest.dynamic_answers)
                              .length > 0 && (
                              <div className="mt-4 pt-4 border-t border-[#e2e8df]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCsDetailOpen((prev) => !prev)
                                  }
                                  className="w-full flex items-center justify-between text-xs font-bold text-[#607166] mb-2 hover:text-[#253d32] transition-colors"
                                >
                                  <span>
                                    {adminLocale === "ko"
                                      ? "📋 고객 요청 상세 내용"
                                      : "📋 Customer Request Details"}
                                  </span>
                                  <span
                                    className={`transition-transform duration-200 ${csDetailOpen ? "rotate-180" : ""}`}
                                  >
                                    ▼
                                  </span>
                                </button>
                                {csDetailOpen && (
                                  <div className="space-y-2">
                                    {(() => {
                                      const da =
                                        selectedRequest.dynamic_answers as Record<
                                          string,
                                          any
                                        >;
                                      const history = da._history;

                                      // _history가 있으면 Q&A 형식으로 표시
                                      if (
                                        Array.isArray(history) &&
                                        history.length > 0
                                      ) {
                                        return history
                                          .map((item: any, idx: number) => {
                                            if (
                                              !item.stepText ||
                                              !item.userAnswer
                                            )
                                              return null;
                                            return (
                                              <div
                                                key={idx}
                                                className="bg-[#eef2e9] rounded-lg p-2.5"
                                              >
                                                <p className="text-xs text-[#176b57] font-medium mb-1">
                                                  Q. {item.stepText}
                                                </p>
                                                <p className="text-xs text-[#253d32]">
                                                  {Array.isArray(
                                                    item.userAnswer,
                                                  )
                                                    ? item.userAnswer.join(", ")
                                                    : String(item.userAnswer)}
                                                </p>
                                              </div>
                                            );
                                          })
                                          .filter(Boolean);
                                      }

                                      // _history가 없으면 기존 key-value 방식 (fallback)
                                      const SKIP_KEYS = [
                                        "_history",
                                        "depth1",
                                        "depth2",
                                        "details_mode",
                                        "region_reg",
                                        "region_city",
                                      ];
                                      const ORDERED_KEYS = [
                                        "service_type",
                                        "merged_region",
                                        "move_type",
                                        "move_date",
                                        "from_region",
                                        "from_floor",
                                        "from_size",
                                        "from_elevator",
                                        "appliances",
                                        "furniture",
                                        "images",
                                        "to_region",
                                        "to_floor",
                                        "to_elevator",
                                        "house_type",
                                        "service_frequency",
                                        "extra_services",
                                        "cleaning_supplies",
                                        "has_pets",
                                        "visit_timing",
                                        "care_schedule",
                                        "children_info",
                                        "language_pref",
                                        "extra_tasks",
                                        "child_health_note",
                                        "meal_headcount",
                                        "meal_time",
                                        "cuisine_style",
                                        "grocery_needed",
                                        "allergy_note",
                                        "deep_clean_type",
                                        "house_size",
                                        "furnished_status",
                                        "utilities_status",
                                        "special_options",
                                        "cleaning_cycle",
                                        "focus_areas",
                                        "pool_type",
                                        "pool_condition",
                                        "chemicals_supply",
                                        "extra_repair",
                                        "clean_items",
                                        "item_size_qty",
                                        "material_type",
                                        "stain_issues",
                                        "ac_quantity",
                                        "ac_size",
                                        "ac_symptoms",
                                        "ac_height",
                                        "ac_clean_date",
                                        "visit_time",
                                        "outdoor_unit_location",
                                        "indoor_unit_access",
                                        "work_time",
                                        "ac_types",
                                        "ceiling_height",
                                        "visit_date",
                                        "building_type",
                                        "damage_status",
                                        "area_size",
                                        "treatment_method",
                                        "children_pets",
                                        "pest_types",
                                        "problem_types",
                                        "problem_locations",
                                        "mold_severity",
                                        "pickup_date",
                                        "waste_items",
                                        "waste_volume",
                                        "floor_access",
                                        "disassembly_needed",
                                        "leak_problems",
                                        "leak_locations",
                                        "main_valve_status",
                                        "equipment_types",
                                        "pump_symptoms",
                                        "pump_hp",
                                        "pump_location",
                                        "clog_locations",
                                        "clog_severity",
                                        "prior_attempts",
                                        "clog_cause",
                                        "service_type_wh",
                                        "heater_type",
                                        "heater_symptoms",
                                        "electrical_ready",
                                        "electrical_symptoms",
                                        "outage_scope",
                                        "panel_board_access",
                                        "service_type_gen",
                                        "fuel_type",
                                        "gen_capacity",
                                        "gen_symptoms",
                                        "work_types",
                                        "ceiling_type",
                                        "materials_ready",
                                        "wiring_condition",
                                        "service_type_solar",
                                        "system_type",
                                        "system_capacity",
                                        "roof_type",
                                        "ac_hp",
                                        "appliance_type",
                                        "appliance_symptoms",
                                        "appliance_brand",
                                        "appliance_age",
                                        "tv_size",
                                        "install_type",
                                        "bracket_ready",
                                        "wall_type",
                                        "service_type_cctv",
                                        "camera_count",
                                        "install_location",
                                        "wifi_available",
                                        "screen_locations",
                                        "screen_qty",
                                        "screen_material",
                                        "screen_frame_status",
                                        "lock_service_type",
                                        "door_material",
                                        "lock_type_new",
                                        "lock_product_supply",
                                        "furniture_types",
                                        "furniture_brand",
                                        "furniture_qty",
                                        "wall_mount_needed",
                                        "gas_service_type",
                                        "gas_brand",
                                        "gas_capacity",
                                        "empty_cylinder",
                                        "gas_symptoms",
                                        "remodel_scope",
                                        "remodel_start",
                                        "permit_status",
                                        "material_supply",
                                        "site_infra",
                                        "remodel_budget",
                                        "interior_scope",
                                        "unit_condition",
                                        "condo_permit_status",
                                        "work_schedule",
                                        "interior_supply",
                                        "interior_budget",
                                        "commercial_space_type",
                                        "commercial_unit_condition",
                                        "commercial_permit_status",
                                        "admin_requirements",
                                        "design_status",
                                        "commercial_budget",
                                        "commercial_start",
                                        "tile_spaces",
                                        "floor_material",
                                        "floor_condition",
                                        "tile_material_supply",
                                        "tile_permit_status",
                                        "tile_site_access",
                                        "tile_area_sqm",
                                        "tile_work_schedule",
                                        "paint_scope",
                                        "paint_site_condition",
                                        "wall_condition",
                                        "paint_material_supply",
                                        "paint_permit_status",
                                        "floor_height",
                                        "paint_work_schedule",
                                        "carpentry_work_types",
                                        "carpentry_material",
                                        "design_doc",
                                        "carpentry_site_condition",
                                        "carpentry_permit_status",
                                        "carpentry_work_schedule",
                                        "drywall_purpose",
                                        "insulation_needed",
                                        "ceiling_height_drywall",
                                        "finish_level",
                                        "drywall_permit_status",
                                        "drywall_material_supply",
                                        "drywall_work_schedule",
                                        "roofing_work_types",
                                        "roof_problem_status",
                                        "roof_material",
                                        "roof_access",
                                        "roof_permit_status",
                                        "roof_work_schedule",
                                        "landscaping_work_types",
                                        "garden_condition",
                                        "garden_area_sqm",
                                        "garden_infra",
                                        "garden_material_supply",
                                        "garden_permit_status",
                                        "garden_work_schedule",
                                        "signage_types",
                                        "signage_location",
                                        "signage_design_status",
                                        "signage_power",
                                        "signage_permit_status",
                                        "signage_size",
                                        "signage_work_schedule",
                                        "deck_fence_types",
                                        "deck_material",
                                        "deck_ground_condition",
                                        "deck_material_supply",
                                        "deck_permit_status",
                                        "deck_size",
                                        "deck_work_schedule",
                                        "va_tasks",
                                        "va_english_level",
                                        "va_work_schedule",
                                        "va_tools",
                                        "va_wfh_infra",
                                        "va_budget",
                                        "va_start_date",
                                        "cs_channels",
                                        "cs_languages",
                                        "cs_agent_count",
                                        "cs_coverage",
                                        "cs_infra",
                                        "cs_ticket_volume",
                                        "cs_start_date",
                                        "tm_campaign_goal",
                                        "tm_target_country",
                                        "tm_script_db",
                                        "tm_payment_type",
                                        "tm_dialer",
                                        "tm_agent_count",
                                        "tm_start_date",
                                        "bizreg_entity_type",
                                        "bizreg_foreign_ownership",
                                        "bizreg_scope",
                                        "bizreg_address_status",
                                        "bizreg_capital",
                                        "bizreg_start_date",
                                        "tax_service_types",
                                        "tax_vat_status",
                                        "tax_transaction_volume",
                                        "tax_bir_status",
                                        "tax_accounting_system",
                                        "tax_start_date",
                                        "visa_service_types",
                                        "visa_headcount",
                                        "visa_stay_status",
                                        "visa_sponsor_docs",
                                        "visa_new_or_renewal",
                                        "visa_start_date",
                                        "permit_types",
                                        "permit_current_status",
                                        "permit_biz_docs",
                                        "permit_item_count",
                                        "permit_inspection_ready",
                                        "permit_start_date",
                                        "tl_service_types",
                                        "tl_field",
                                        "tl_doc_volume",
                                        "tl_interp_duration",
                                        "tl_notarization",
                                        "tl_location",
                                        "tl_start_date",
                                        "vi_service_types",
                                        "vi_dialect",
                                        "vi_field",
                                        "vi_doc_volume",
                                        "vi_interp_duration",
                                        "vi_location",
                                        "vi_start_date",
                                        "en_service_types",
                                        "en_field",
                                        "en_target_country",
                                        "en_doc_volume",
                                        "en_interp_duration",
                                        "en_apostille",
                                        "en_start_date",
                                        "ml_language_pair",
                                        "ml_service_types",
                                        "ml_field",
                                        "ml_doc_volume",
                                        "ml_interp_duration",
                                        "ml_location",
                                        "ml_start_date",
                                        "gd_work_types",
                                        "gd_reference_status",
                                        "gd_usage_purpose",
                                        "gd_source_files",
                                        "gd_meeting_type",
                                        "gd_start_date",
                                        "wd_platform_types",
                                        "wd_project_stage",
                                        "wd_local_integration",
                                        "wd_hosting_status",
                                        "wd_budget",
                                        "wd_start_date",
                                        "ve_platform_purpose",
                                        "ve_footage_status",
                                        "ve_video_length",
                                        "ve_edit_elements",
                                        "ve_work_style",
                                        "ve_start_date",
                                        "sns_platforms",
                                        "sns_target_audience",
                                        "sns_work_scope",
                                        "sns_ads_budget_type",
                                        "sns_page_status",
                                        "sns_start_date",
                                        "debut_theme",
                                        "debut_scope",
                                        "debut_guest_count",
                                        "debut_venue_status",
                                        "debut_catering_rules",
                                        "debut_budget",
                                        "debut_date",
                                        "ch_scope",
                                        "ch_guest_count",
                                        "ch_church_status",
                                        "ch_reception_venue",
                                        "ch_catering_style",
                                        "ch_date",
                                        "bday_party_type",
                                        "bday_scope",
                                        "bday_guest_count",
                                        "bday_venue_status",
                                        "bday_vendor_rules",
                                        "bday_budget",
                                        "bday_date",
                                        "wed_service_scope",
                                        "wed_venue_type",
                                        "wed_guest_count",
                                        "wed_booked_items",
                                        "wed_logistics",
                                        "wed_budget",
                                        "wed_date",
                                        "corp_event_types",
                                        "corp_headcount",
                                        "corp_work_scope",
                                        "corp_venue_status",
                                        "corp_billing_req",
                                        "corp_setup_timing",
                                        "corp_date",
                                        "details",
                                      ];
                                      const labelMap: Record<string, string> = {
                                        service_type: ko ? "상세 서비스" : "Detailed Service",
                                        merged_region: ko ? "서비스 지역" : "Service Area",
                                        details:
                                          ko
                                            ? "추가 메모 / 특별 요청"
                                            : "Additional Notes / Special Requests",
                                      };
                                      const workingDa = { ...da };
                                      if (
                                        workingDa.region_reg &&
                                        workingDa.region_city
                                      ) {
                                        workingDa.merged_region = `${workingDa.region_reg}, ${workingDa.region_city}`;
                                      }
                                      const entries = Object.entries(workingDa)
                                        .filter(
                                          ([k, v]) =>
                                            v !== null &&
                                            v !== undefined &&
                                            v !== "" &&
                                            !SKIP_KEYS.includes(k),
                                        )
                                        .sort(([a], [b]) => {
                                          const ia = ORDERED_KEYS.indexOf(a);
                                          const ib = ORDERED_KEYS.indexOf(b);
                                          if (ia === -1 && ib === -1) return 0;
                                          if (ia === -1) return 1;
                                          if (ib === -1) return -1;
                                          return ia - ib;
                                        });
                                      return entries.map(
                                        ([key, value]: [string, any]) => (
                                          <div
                                            key={key}
                                            className="flex gap-2 text-xs"
                                          >
                                            <span className="text-[#607166] shrink-0">
                                              {labelMap[key] || key}:
                                            </span>
                                            <span className="text-[#607166] break-all">
                                              {Array.isArray(value)
                                                ? value.join(", ")
                                                : typeof value === "object"
                                                  ? JSON.stringify(value)
                                                  : String(value ?? "-")}
                                            </span>
                                          </div>
                                        ),
                                      );
                                    })()}
                                  </div>
                                )}
                              </div>
                            )}

                          {/* Chat Audit Button */}
                          {chatLogs.length > 0 && (
                            <button
                              onClick={() => setIsChatOpen(true)}
                              className="mt-4 w-full bg-[#e2efdf] hover:bg-[#e2efdf] border border-[#21846b]/50 text-[#176b57] font-bold py-2.5 rounded-lg transition text-sm flex items-center justify-center gap-2"
                            >
                              {adminLocale === "ko"
                                ? `💬 양방향 채팅 로그 열람 (${chatLogs.length}개)`
                                : `💬 Chat Log Viewer (${chatLogs.length})`}
                            </button>
                          )}
                        </div>

                        {/* 당사자 연락처 강제 열람 (CS Only) */}
                        <div className="bg-white rounded-xl border border-[#e2e8df] p-6 flex flex-col justify-center">
                          <h3 className="text-sm font-black text-[#607166] mb-4 border-b border-[#e2e8df] pb-2">
                            {adminLocale === "ko"
                              ? "당사자 연락처 (마스킹 해제)"
                              : "Party Contacts (Unmasked)"}
                          </h3>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-[#f4f6ef] p-3 rounded-lg border border-[#e2e8df]">
                              <span className="text-xs font-bold text-green-700 mb-1 block">
                                {ko ? "고객" : "Customer"}
                              </span>
                              <p className="text-[#203b31] font-semibold text-sm">
                                {csContactInfo?.customer?.nickname ||
                                  csContactInfo?.customer?.name ||
                                  selectedRequest.customerName}
                              </p>
                              <p className="text-xs text-[#607166] mt-1">
                                {csContactInfo?.customer?.email ||
                                  (adminLocale === "ko"
                                    ? "이메일 없음"
                                    : "No email")}
                              </p>
                              <p className="text-xs text-[#607166] font-mono mt-1">
                                {csContactInfo?.customer?.phone ||
                                  (adminLocale === "ko"
                                    ? "연락처 미등록"
                                    : "No phone")}
                              </p>
                            </div>
                            <div className="bg-[#f4f6ef] p-3 rounded-lg border border-[#e2e8df]">
                              <span className="text-xs font-bold text-[#176b57] mb-1 block">
                                {ko ? "매칭된 고수" : "Matched Pro"}
                              </span>
                              {csContactInfo?.pro ? (
                                <>
                                  <p className="text-[#203b31] font-semibold text-sm">
                                    {csContactInfo.pro.nickname ||
                                      csContactInfo.pro.name}
                                  </p>
                                  <p className="text-xs text-[#607166] mt-1">
                                    {csContactInfo.pro.email ||
                                      (ko ? "이메일 없음" : "No email")}
                                  </p>
                                  <p className="text-xs text-[#607166] font-mono mt-1 text-[#176b57]">
                                    {csContactInfo.pro.phone ||
                                      (ko ? "연락처 미등록" : "No phone")}
                                  </p>
                                </>
                              ) : (
                                <p className="text-xs text-gray-500 mt-4 flex items-center justify-center">
                                  {ko ? "매칭된 고수 없음" : "No matched pro"}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <h3 className="text-sm font-bold text-[#607166] mb-3 border-t border-[#e2e8df] pt-6">
                        {ko
                          ? "📝 이 요청에 보낸 견적 ("
                          : "📝 Quotes Sent for This Request ("}
                        {(selectedRequest.match_quotes || []).length})
                      </h3>
                      <div className="space-y-2 mb-6">
                        {(selectedRequest.match_quotes || [])
                          .sort(
                            (a: any, b: any) =>
                              new Date(a.created_at).getTime() -
                              new Date(b.created_at).getTime(),
                          )
                          .map((q: any, i: number) => (
                            <div
                              key={q.quote_id}
                              className={`bg-white rounded-xl border p-4 flex items-center gap-4 relative ${q.status === "ACCEPTED" ? "border-[#21846b]/50 bg-[#e8f1e7]" : "border-[#e2e8df]"}`}
                            >
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${q.status === "ACCEPTED" ? "bg-[#e2efdf] text-[#176b57]" : "bg-[#eef2e9] text-[#607166]"}`}
                              >
                                {i + 1}
                              </div>
                              <div className="flex-1">
                                <div className="flex justify-between items-center">
                                  <span
                                    className={`font-bold ${q.status === "ACCEPTED" ? "text-[#176b57]" : "text-[#203b31]"}`}
                                  >
                                    {fmtNum(q.price || 0)}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {fmtDate(q.created_at)}
                                  </span>
                                </div>
                                <p className="text-xs text-[#607166] mt-1">
                                  {q.description ||
                                    (ko ? "설명 없음" : "No description")}
                                </p>
                                {q.image_url &&
                                  (() => {
                                    let imgs: string[] = [];
                                    if (q.image_url.startsWith("[")) {
                                      try {
                                        imgs = JSON.parse(q.image_url);
                                      } catch {
                                        imgs = [q.image_url];
                                      }
                                    } else {
                                      imgs = [q.image_url];
                                    }
                                    return imgs.length > 0 ? (
                                      <div className="flex flex-wrap gap-1.5 mt-2">
                                        {imgs.map(
                                          (url: string, idx: number) => (
                                            <a
                                              key={idx}
                                              href={url}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="inline-block"
                                            >
                                              <img
                                                src={url}
                                                alt={
                                                  ko
                                                    ? `견적 첨부 이미지 ${idx + 1}`
                                                    : `Quote attachment ${idx + 1}`
                                                }
                                                className="w-20 h-20 object-cover rounded-lg border border-[#e2e8df] hover:opacity-80 transition"
                                              />
                                            </a>
                                          ),
                                        )}
                                      </div>
                                    ) : null;
                                  })()}
                                <div className="flex justify-between items-center mt-2">
                                  <div className="flex items-center gap-2">
                                    <p className="text-xs font-mono text-gray-500">
                                      {ko ? "고수:" : "Pro:"}{" "}
                                      {q.pro?.nickname ||
                                        q.pro?.name ||
                                        q.pro_id?.slice(0, 12)}
                                    </p>
                                    <button
                                      onClick={() =>
                                        handleOpenProDetail(q.pro_id)
                                      }
                                      className="text-xs bg-[#e8f1e7] hover:bg-[#124c40] text-[#176b57] px-2 py-0.5 rounded font-bold transition"
                                    >
                                      {ko ? "상세 보기" : "View Detail"}
                                    </button>
                                    <button
                                      onClick={() =>
                                        handleOpenCsChat(
                                          q.pro_id,
                                          q.pro?.nickname ||
                                            q.pro?.name ||
                                            (ko ? "고수" : "Pro"),
                                          selectedRequest.request_id,
                                          selectedRequest.customer_id,
                                          csContactInfo?.customer?.nickname ||
                                            csContactInfo?.customer?.name ||
                                            (ko ? "고객" : "Customer"),
                                        )
                                      }
                                      className="text-xs bg-green-50 hover:bg-green-700 text-green-700 px-2 py-0.5 rounded font-bold transition"
                                    >
                                      {ko ? "💬 채팅 기록" : "💬 Chat Log"}
                                    </button>
                                  </div>
                                  <span
                                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${q.status === "ACCEPTED" ? "bg-[#e8f1e7] text-[#176b57]" : "bg-[#eef2e9] text-[#607166]"}`}
                                  >
                                    {q.status}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        {(selectedRequest.match_quotes || []).length === 0 && (
                          <p className="text-center text-gray-500 py-8 bg-white border border-[#e2e8df] rounded-xl border-dashed">
                            {ko ? "보낸 견적이 없습니다." : "No quotes sent."}
                          </p>
                        )}
                      </div>

                      {/* Danger Zone */}
                      <div className="bg-red-950/20 border border-red-200 rounded-xl p-6 mb-6">
                        <h3 className="text-red-500 font-black mb-1 flex items-center gap-2">
                          {ko
                            ? "⚠️ 위험 구역 (관리자 강제 조치)"
                            : "⚠️ DANGER ZONE (Admin Override)"}
                        </h3>
                        <p className="text-xs text-red-700 mb-4">
                          {ko
                            ? "여기서 수행한 작업은 플랫폼 기록에 영구적으로 반영되며 감사 로그에 기록됩니다."
                            : "Actions here permanently affect platform records and are logged in the Audit Trail."}
                        </p>

                        <div className="flex flex-wrap gap-3">
                          <button
                            onClick={handleForceCancelMatch}
                            disabled={
                              selectedRequest.status === "CANCELED_BY_ADMIN"
                            }
                            className={`px-4 py-2 rounded-lg text-sm font-bold border transition ${selectedRequest.status === "CANCELED_BY_ADMIN" ? "bg-white text-gray-500 border-[#e2e8df] cursor-not-allowed" : "bg-red-50 text-red-700 border-red-200 hover:bg-red-50 hover:text-[#203b31]"}`}
                          >
                            {ko ? "매칭/요청 강제 취소" : "Force Cancel Match/Request"}
                          </button>

                          <button
                            onClick={() =>
                              setSuspendModal({
                                isOpen: true,
                                userId: selectedRequest.customer_id,
                                role: "CUSTOMER",
                                currentStatus: "ACTIVE",
                              })
                            }
                            className="px-4 py-2 bg-white text-[#607166] border border-[#e2e8df] hover:bg-[#eef2e9] hover:text-[#203b31] rounded-lg text-sm font-bold transition"
                          >
                            {ko ? "고객 계정 정지" : "Suspend Customer Account"}
                          </button>

                          {selectedRequest.matchedProName &&
                            selectedRequest.matchedProName !== "-" &&
                            !selectedRequest.matchedProName.includes("bids") &&
                            csContactInfo?.pro && (
                              <button
                                onClick={() =>
                                  setSuspendModal({
                                    isOpen: true,
                                    userId: csContactInfo.pro.user_id,
                                    role: "PRO",
                                    currentStatus: "ACTIVE",
                                  })
                                }
                                className="px-4 py-2 bg-white text-yellow-500 border border-yellow-200 hover:bg-yellow-50 hover:border-yellow-600 rounded-lg text-sm font-bold transition"
                              >
                                {ko
                                  ? "매칭된 고수 계정 정지"
                                  : "Suspend Matched Pro Account"}
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h1 className="text-2xl font-black mb-4">
                        {ko ? "📋 견적 / 매칭" : "📋 Quotes / Matching"}
                      </h1>

                      {/* Advanced Filters */}
                      <div className="bg-white border border-[#e2e8df] rounded-xl p-4 mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                        <div className="flex flex-col">
                          <label className="text-xs text-gray-500 mb-1 font-bold">
                            {ko ? "검색" : "Search"}
                          </label>
                          <input
                            type="text"
                            value={reqSearch}
                            onChange={(e) => setReqSearch(e.target.value)}
                            placeholder={ko ? "서비스 / 지역 / 이름..." : "Service / Region / Name..."}
                            className="w-full bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31] focus:outline-none focus:border-[#21846b]"
                          />
                        </div>
                        <div className="flex flex-col">
                          <label className="text-xs text-gray-500 mb-1 font-bold">
                            {ko ? "상태" : "Status"}
                          </label>
                          <select
                            value={reqFilter}
                            onChange={(e) =>
                              setReqFilter(e.target.value as any)
                            }
                            className="w-full bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31] focus:outline-none focus:border-[#21846b]"
                          >
                            <option value="all">{ko ? "전체 상태" : "All Status"}</option>
                            <option value="OPEN">{ko ? "대기 중" : "Pending"}</option>
                            <option value="MATCHED">{ko ? "매칭 완료" : "Matched"}</option>
                            <option value="EXPIRED">{ko ? "만료됨" : "Expired"}</option>
                          </select>
                        </div>
                        <div className="flex flex-col">
                          <label className="text-xs text-gray-500 mb-1 font-bold">
                            {ko ? "카테고리" : "Category"}
                          </label>
                          <select
                            value={reqCategory}
                            onChange={(e) => setReqCategory(e.target.value)}
                            className="w-full bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31] focus:outline-none focus:border-[#21846b]"
                          >
                            <option value="all">{ko ? "전체 카테고리" : "All Categories"}</option>
                            <option value="Cleaning">{ko ? "청소" : "Cleaning"}</option>
                            <option value="Moving">{ko ? "이사" : "Moving"}</option>
                            <option value="Interior">
                              {ko ? "인테리어/시공" : "Interior/Construction"}
                            </option>
                            <option value="Repair">{ko ? "설치/수리" : "Repair/Installation"}</option>
                            <option value="Business">{ko ? "비즈니스/외주" : "Business"}</option>
                            <option value="Event">{ko ? "이벤트/파티" : "Events"}</option>
                          </select>
                        </div>
                        <div className="flex flex-col">
                          <label className="text-xs text-gray-500 mb-1 font-bold">
                            {ko ? "시작일" : "Start Date"}
                          </label>
                          <input
                            type="date"
                            value={reqStartDate}
                            onChange={(e) => setReqStartDate(e.target.value)}
                            className="w-full bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31] focus:outline-none focus:border-[#21846b] [color-scheme:dark]"
                          />
                        </div>
                        <div className="flex flex-col">
                          <label className="text-xs text-gray-500 mb-1 font-bold">
                            {ko ? "종료일" : "End Date"}
                          </label>
                          <input
                            type="date"
                            value={reqEndDate}
                            onChange={(e) => setReqEndDate(e.target.value)}
                            className="w-full bg-[#f4f6ef] border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31] focus:outline-none focus:border-[#21846b] [color-scheme:dark]"
                          />
                        </div>
                      </div>

                      <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase whitespace-nowrap">
                              <th className="p-3 text-left">
                                {ko ? "서비스 / 지역" : "Service / Region"}
                              </th>
                              <th className="p-3 text-left">{ko ? "고객" : "Customer"}</th>
                              <th className="p-3 text-left">{ko ? "매칭된 고수" : "Matched Pro"}</th>
                              <th className="p-3 text-right">{ko ? "견적 금액" : "Quote Amount"}</th>
                              <th className="p-3 text-center">{ko ? "상태" : "Status"}</th>
                              <th className="p-3 text-center">{ko ? "등록일" : "Created"}</th>
                              <th className="p-3 text-right">{ko ? "액션" : "Actions"}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredRequests.map((r) => (
                              <tr
                                key={r.request_id}
                                className="border-b border-[#e2e8df] hover:bg-[#eef2e9] transition-colors whitespace-nowrap"
                              >
                                <td className="p-3">
                                  <div className="font-semibold text-[#203b31]">
                                    {(() => {
                                      const da = r.dynamic_answers;
                                      if (
                                        da?._history &&
                                        Array.isArray(da._history)
                                      ) {
                                        const detailStep = da._history.find(
                                          (h: any) =>
                                            h.stepText
                                              ?.toLowerCase()
                                              .includes("detailed service"),
                                        );
                                        if (detailStep?.userAnswer)
                                          return detailStep.userAnswer;
                                      }
                                      return r.service_type || "-";
                                    })()}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {r.region || "-"}
                                  </div>
                                </td>
                                <td className="p-3 text-[#607166] font-medium">
                                  {r.customerName}
                                </td>
                                <td className="p-3 text-[#176b57] font-medium">
                                  {r.matchedProName}
                                </td>
                                <td className="p-3 text-right font-semibold text-[#203b31]">
                                  {r.status === "MATCHED" && r.matchedPrice > 0
                                    ? `${fmtNum(r.matchedPrice)}`
                                    : "-"}
                                </td>
                                <td className="p-3 text-center">
                                  <span
                                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColor(r.status)}`}
                                  >
                                    {statusLabel(r.status)}
                                  </span>
                                </td>
                                <td className="p-3 text-center text-[#607166] text-xs">
                                  {fmtDate(r.created_at)}
                                </td>
                                <td className="p-3 text-right">
                                  <button
                                    onClick={() => handleSelectRequest(r)}
                                    className="text-xs bg-[#eef2e9] hover:bg-[#e1e8dc] border border-[#e2e8df] text-[#203b31] px-3 py-1.5 rounded-lg font-bold transition"
                                  >
                                    {ko ? "상세 보기" : "View Detail"}
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {filteredRequests.length === 0 && (
                              <tr>
                                <td
                                  colSpan={7}
                                  className="p-8 text-center text-gray-500"
                                >
                                  {ko ? "요청이 없습니다." : "No requests found."}
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </>
              )}
              {/* ═══ REVIEWS ═══ */}
              {tab === "reviews" && (
                <>
                  <h1 className="text-2xl font-black mb-4">
                    {ko ? "⭐ 리뷰 관리" : "⭐ Review Management"}
                  </h1>
                  <input
                    type="text"
                    value={reviewSearch}
                    onChange={(e) => setReviewSearch(e.target.value)}
                    placeholder={ko ? "고객 / 고수 / 리뷰 내용으로 검색..." : "Search by customer / pro / comment..."}
                    className="w-full sm:w-96 bg-white border border-[#e2e8df] rounded-lg px-3 py-2.5 text-sm text-[#203b31] placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#21846b] mb-4"
                  />
                  <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                          <th className="p-2.5 text-left">{ko ? "고객" : "Customer"}</th>
                          <th className="p-2.5 text-left">{ko ? "고수" : "Pro"}</th>
                          <th className="p-2.5 text-center">{ko ? "평점" : "Rating"}</th>
                          <th className="p-2.5 text-left">{ko ? "리뷰 내용" : "Comment"}</th>
                          <th className="p-2.5 text-center">{ko ? "날짜" : "Date"}</th>
                          <th className="p-2.5 text-center">{ko ? "액션" : "Actions"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredReviews.map((r) => (
                          <tr
                            key={r.review_id}
                            className={`border-b border-[#e2e8df] hover:bg-[#eef2e9] ${r.is_hidden ? "opacity-40" : ""}`}
                          >
                            <td className="p-2.5 text-[#203b31] text-sm">
                              {r.customerName}
                            </td>
                            <td className="p-2.5 text-[#607166] text-sm">
                              {r.proName}
                            </td>
                            <td className="p-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((s) => (
                                    <span
                                      key={s}
                                      className={`text-xs ${s <= r.rating ? "text-yellow-700" : "text-gray-600"}`}
                                    >
                                      ★
                                    </span>
                                  ))}
                                </div>
                                <span className="text-[#203b31] font-bold text-xs ml-1">
                                  {Number(r.rating).toFixed(1)}
                                </span>
                              </div>
                            </td>
                            <td className="p-2.5 text-[#607166] text-xs max-w-xs truncate">
                              {r.comment || (ko ? "(없음)" : "(none)")}
                            </td>
                            <td className="p-2.5 text-center text-gray-500 text-xs">
                              {fmtDate(r.created_at)}
                            </td>
                            <td className="p-2.5 text-center">
                              <div className="flex items-center justify-center gap-1">
                                {(() => {
                                  const isEligible =
                                    r.rating >= 4.5 &&
                                    (r.comment?.length || 0) >= 50;
                                  return (
                                    <button
                                      onClick={() =>
                                        isEligible
                                          ? toggleReviewFeatured(
                                              r.review_id,
                                              !!r.is_featured_on_main,
                                            )
                                          : alert(
                                              ko
                                                ? "평점 4.5 이상이고 50자 이상인 리뷰만 메인 페이지에 노출할 수 있습니다."
                                                : "Only reviews with rating 4.5+ and 50+ characters can be featured on the main page.",
                                            )
                                      }
                                      className={`text-xs px-2 py-1 rounded font-bold border transition-colors ${
                                        !isEligible
                                          ? "border-[#e2e8df] text-gray-500 bg-white opacity-50 cursor-not-allowed"
                                          : r.is_featured_on_main
                                            ? "bg-[#176b57] text-white border-[#21846b]"
                                            : "bg-transparent text-[#176b57] hover:bg-[#173c31] border-[#21846b] border-opacity-50"
                                      }`}
                                      title={
                                        !isEligible
                                          ? (ko ? "노출 불가 (평점 4.5 이상, 50자 이상 필요)" : "Not eligible (requires 4.5+ rating & 50+ characters)")
                                          : (ko ? "메인 페이지 노출 전환" : "Toggle main page featured")
                                      }
                                    >
                                      {r.is_featured_on_main
                                        ? ko
                                          ? "★ 노출 중"
                                          : "★ Featured"
                                        : ko
                                          ? "☆ 일반"
                                          : "☆ Normal"}
                                    </button>
                                  );
                                })()}
                                <button
                                  onClick={() =>
                                    toggleReviewHidden(
                                      r.review_id,
                                      !!r.is_hidden,
                                    )
                                  }
                                  className={`text-xs px-2 py-1 rounded font-bold ${r.is_hidden ? "bg-green-600 text-white" : "bg-yellow-600 text-white"}`}
                                >
                                  {r.is_hidden
                                    ? ko
                                      ? "복원"
                                      : "Restore"
                                    : ko
                                      ? "블라인드"
                                      : "Hide"}
                                </button>
                                <button
                                  onClick={() => deleteReview(r.review_id)}
                                  className="text-xs bg-red-600 text-white px-2 py-1 rounded font-bold"
                                >
                                  {ko ? "삭제" : "Delete"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredReviews.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="p-6 text-center text-gray-500"
                            >
                              {ko ? "리뷰 없음" : "No reviews"}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              {/* ═══ SEARCH LOGS ═══ */}
              {tab === "search_logs" && (
                <>
                  <h1 className="text-2xl font-black mb-4">
                    {ko
                      ? "🔍 검색 / 트래픽 분석 (검색 결과 없음)"
                      : "🔍 Search / Traffic Analysis (Zero-Search)"}
                  </h1>
                  <p className="text-sm text-[#607166] mb-6">
                    {ko
                      ? "검색 결과가 0건이었던 키워드입니다. 유효한 키워드는 특정 카테고리에 매핑하면 이후 검색에서 결과가 나옵니다."
                      : "These are keywords that returned 0 results. Valid keywords can be mapped to a specific category so future searches return results."}
                  </p>

                  <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                          <th className="p-3 text-center w-16">{ko ? "순위" : "Rank"}</th>
                          <th className="p-3 text-left">{ko ? "결과 없는 키워드" : "Zero-Result Keyword"}</th>
                          <th className="p-3 text-center w-24">{ko ? "실패 횟수" : "Fail Count"}</th>
                          <th className="p-3 text-right">
                            {ko ? "매핑 / 무시 처리" : "Map / Ignore Action"}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {searchLogsLoading ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="p-12 text-center text-gray-500"
                            >
                              {ko ? "데이터 집계 중..." : "Aggregating data..."}
                            </td>
                          </tr>
                        ) : searchLogs.length === 0 ? (
                          <tr>
                            <td
                              colSpan={4}
                              className="p-12 text-center text-gray-500"
                            >
                              {ko
                                ? "결과 없는 검색 기록이 없습니다. (검색 실패 기록 없음)"
                                : "No zero-result search logs found. (Zero Search clean zone)"}
                            </td>
                          </tr>
                        ) : (
                          searchLogs.map((log, idx) => (
                            <tr
                              key={log.keyword}
                              className="border-b border-[#e2e8df] hover:bg-[#eef2e9]"
                            >
                              <td className="p-3 text-center text-yellow-700 font-bold">
                                {idx + 1}
                              </td>
                              <td className="p-3 text-[#203b31] font-medium">
                                {log.keyword}
                              </td>
                              <td className="p-3 text-center text-[#607166] font-mono text-xs">
                                {fmtNum(Number(log.fail_count))}
                              </td>
                              <td className="p-3 text-right flex items-center justify-end gap-2">
                                <select
                                  value={
                                    selectedCategoryMapping[log.keyword] || ""
                                  }
                                  onChange={(e) =>
                                    setSelectedCategoryMapping((prev) => ({
                                      ...prev,
                                      [log.keyword]: e.target.value,
                                    }))
                                  }
                                  className="bg-[#f4f6ef] border border-[#e2e8df] rounded px-2 py-1 text-xs text-[#203b31] focus:outline-none focus:border-[#21846b]"
                                >
                                  <option value="" disabled>
                                    {ko ? "카테고리 선택..." : "Select category..."}
                                  </option>
                                  {MAPPING_CATEGORIES.map((cat) => (
                                    <option key={cat} value={cat}>
                                      {cat}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  onClick={() =>
                                    handleMapSearchTag(log.keyword)
                                  }
                                  className={`text-xs px-3 py-1.5 rounded font-bold transition-colors ${selectedCategoryMapping[log.keyword] ? "bg-[#176b57] hover:bg-[#124c40] text-white" : "bg-[#eef2e9] text-gray-500 cursor-not-allowed"}`}
                                  disabled={
                                    !selectedCategoryMapping[log.keyword]
                                  }
                                >
                                  {ko ? "태그 추가" : "Add Tag"}
                                </button>
                                <button
                                  onClick={() =>
                                    handleIgnoreSearchKeyword(log.keyword)
                                  }
                                  className="text-xs text-[#607166] hover:text-red-700 px-2 py-1 flex items-center justify-center font-bold transition"
                                  title={ko ? "매핑하지 않고 이 키워드를 영구 삭제(무시)합니다." : "Permanently delete (ignore) this keyword without mapping."}
                                >
                                  {ko ? "무시/삭제" : "Ignore/Delete"}
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              {/* ═══ REFERRAL ═══ */}
              {tab === "referral" && <AdminReferralTab locale={adminLocale} />}
              {/* ═══ SETTINGS ═══ */}
              {tab === "settings" && (
                <>
                  <h1 className="text-2xl font-black mb-6">
                    {ko ? "⚙️ 과금 설정" : "⚙️ Billing Controller"}
                  </h1>
                  <div className="bg-white rounded-xl border border-[#e2e8df] p-6 space-y-6">
                    {[
                      {
                        key: "quote_cost",
                        t: ko ? "견적 발송 비용" : "Quote Sending Cost",
                        d: ko ? "고수가 견적을 보낼 때마다 차감되는 캐시" : "Credits deducted from a pro per quote sent",
                      },
                      {
                        key: "max_quotes_per_request",
                        t: ko ? "요청당 최대 견적 수" : "Max Quotes per Request",
                        d: ko ? "요청 1건당 받을 수 있는 최대 견적 수" : "Maximum number of quotes receivable per request",
                      },
                      {
                        key: "signup_bonus",
                        t: ko ? "신규 가입 보너스" : "New Member Signup Bonus",
                        d: ko ? "가입 시 고수에게 자동 지급되는 캐시" : "Credits automatically granted to pros on signup",
                      },
                    ].map((s, i) => (
                      <div
                        key={s.key}
                        className={
                          i > 0 ? "border-t border-[#e2e8df] pt-6" : ""
                        }
                      >
                        <h3 className="text-base font-bold mb-1">{s.t}</h3>
                        <p className="text-[#607166] text-sm mb-3">
                          {s.d} ({ko ? "현재:" : "Current:"}{" "}
                          <span className="text-[#203b31] font-bold">
                            {fmtNum(platformSettings[s.key] ?? 0)}
                          </span>
                          )
                        </p>
                        <div className="flex items-center gap-3">
                          <input
                            type="number"
                            value={
                              settingsInputs[s.key] ??
                              String(platformSettings[s.key] ?? 0)
                            }
                            onChange={(e) =>
                              setSettingsInputs((prev) => ({
                                ...prev,
                                [s.key]: e.target.value,
                              }))
                            }
                            className="bg-[#eef2e9] border border-[#e2e8df] rounded-lg px-3 py-2 text-[#203b31] w-36 focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                          />
                          <button
                            disabled={savingKey === s.key}
                            onClick={async () => {
                              const val = Number(settingsInputs[s.key]);
                              if (isNaN(val) || val < 0) {
                                alert(ko ? "올바른 값을 입력해 주세요." : "Please enter a valid value.");
                                return;
                              }
                              setSavingKey(s.key);
                              const { error } = await supabase.rpc(
                                "update_platform_setting",
                                { p_key: s.key, p_value: val },
                              );
                              if (error) {
                                alert((ko ? "저장 실패: " : "Save failed: ") + error.message);
                              } else {
                                setPlatformSettings((prev) => ({
                                  ...prev,
                                  [s.key]: val,
                                }));
                                alert(
                                  ko
                                    ? `${s.t} 값이 ${fmtNum(val)}(으)로 저장되었습니다.`
                                    : `${s.t} has been saved as ${fmtNum(val)}.`,
                                );
                              }
                              setSavingKey(null);
                            }}
                            className="bg-[#176b57] hover:bg-[#124c40] text-white px-5 py-2 rounded-lg font-bold text-sm disabled:opacity-50"
                          >
                            {savingKey === s.key
                              ? ko
                                ? "저장 중..."
                                : "Saving..."
                              : ko
                                ? "저장"
                                : "Save"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ── [확장] 테스트 데이터 초기화 위험 구역 ── */}
                  <div className="mt-8 bg-gradient-to-br from-red-50 to-red-50 rounded-xl border-2 border-red-600/50 p-6">
                    <h2 className="text-lg font-black text-red-700 mb-2 flex items-center gap-2">
                      <span className="text-2xl">⚠️</span>{" "}
                      {ko
                        ? "위험 구역 — 테스트 데이터 초기화"
                        : "DANGER ZONE — Reset Test Data"}
                    </h2>
                    <p className="text-sm text-[#607166] mb-4 leading-relaxed break-keep">
                      <strong className="text-red-700">
                        {ko ? "영구적으로" : "Permanently deletes"}
                      </strong>{" "}
                      {ko
                        ? "모든 활동 기록(요청, 견적, 채팅, 리뷰, 결제, 알림, 제재 이력, 신고, 문의, 템플릿)을 삭제하고 캐시와 통계를 0으로 초기화합니다."
                        : "all activity records (requests, quotes, chats, reviews, payments, notifications, sanction history, reports, inquiries, templates) and resets cash and statistics to 0."}
                      <br />
                      {ko
                        ? "회원 계정(users, auth.users, pro_profiles)은 100% 보존됩니다. 삭제 전에 자동 백업 스냅샷이 생성됩니다."
                        : "Member accounts (users, auth.users, pro_profiles) are 100% preserved. An automatic backup snapshot is created before deletion."}
                    </p>
                    <button
                      onClick={() => {
                        setShowResetModal(true);
                        setResetConfirmText("");
                      }}
                      className="bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-[#203b31] font-bold px-6 py-3 rounded-xl transition shadow-[0_0_12px_rgba(220,38,38,0.4)] hover:shadow-[0_0_20px_rgba(220,38,38,0.6)] text-sm"
                    >
                      {ko ? "🗑️ 테스트 데이터 초기화" : "🗑️ Reset Test Data"}
                    </button>
                  </div>

                  {/* ── [확장] 2-Depth 하드락 초기화 모달 ── */}
                  {showResetModal && (
                    <div
                      className="fixed inset-0 z-[200] flex items-center justify-center"
                      onClick={(e) => {
                        if (e.target === e.currentTarget)
                          setShowResetModal(false);
                      }}
                    >
                      <div className="absolute inset-0 bg-black/70"></div>
                      <div className="relative bg-[#f4f6ef] rounded-2xl border-2 border-red-600/60 shadow-2xl max-w-md w-full mx-4 p-6">
                        <div className="text-center mb-5">
                          <span className="text-5xl block mb-3">💣</span>
                          <h3 className="text-xl font-black text-red-700">
                            {ko ? "최종 확인" : "Final Confirmation"}
                          </h3>
                          <p className="text-sm text-[#607166] mt-2 break-keep">
                            {ko ? "이 작업은" : "This action will delete"}{" "}
                            <strong className="text-[#203b31]">
                              {ko
                                ? "10개 테이블의 모든 활동 데이터"
                                : "all activity data from 10 tables"}
                            </strong>{ko ? "를 삭제하고" : ""}
                            <br />
                            {ko
                              ? "캐시와 통계를 0으로 초기화합니다."
                              : "and reset cash and statistics to 0."}
                          </p>
                        </div>

                        <div className="bg-white rounded-xl p-4 mb-4 border border-[#e2e8df]">
                          <p className="text-xs text-[#607166] mb-2 font-bold">
                            {ko ? "아래 입력란에" : "Type"}{" "}
                            <span className="text-red-700">
                              &quot;CONFIRM RESET&quot;
                            </span>{ko ? "" : " "}
                            {ko
                              ? "을 정확히 입력하세요."
                              : "exactly in the field below."}
                          </p>
                          <input
                            value={resetConfirmText}
                            onChange={(e) =>
                              setResetConfirmText(e.target.value)
                            }
                            placeholder="CONFIRM RESET"
                            className="w-full bg-[#eef2e9] border border-[#e2e8df] rounded-lg px-3 py-2.5 text-[#203b31] text-center font-bold focus:outline-none focus:ring-2 focus:ring-red-500 placeholder:text-gray-600"
                            disabled={resetting}
                          />
                        </div>

                        <div className="flex gap-3">
                          <button
                            onClick={() => setShowResetModal(false)}
                            disabled={resetting}
                            className="flex-1 bg-[#eef2e9] hover:bg-[#e1e8dc] text-[#607166] font-bold py-3 rounded-xl transition text-sm"
                          >
                            {ko ? "취소" : "Cancel"}
                          </button>
                          <button
                            disabled={
                              resetConfirmText !== "CONFIRM RESET" || resetting
                            }
                            onClick={async () => {
                              setResetting(true);
                              try {
                                await supabase
                                  .from("admin_action_logs")
                                  .delete()
                                  .gt("id", 0);
                                await supabase
                                  .from("referral_rewards")
                                  .delete()
                                  .neq(
                                    "id",
                                    "00000000-0000-0000-0000-000000000000",
                                  );
                                await supabase
                                  .from("referral_coupons")
                                  .delete()
                                  .neq(
                                    "id",
                                    "00000000-0000-0000-0000-000000000000",
                                  );
                                const { data, error } = await supabase.rpc(
                                  "reset_test_transaction_data",
                                );
                                if (error) throw error;
                                await supabase
                                  .from("reports")
                                  .delete()
                                  .neq(
                                    "id",
                                    "00000000-0000-0000-0000-000000000000",
                                  );
                                await supabase
                                  .from("inquiries")
                                  .delete()
                                  .neq(
                                    "id",
                                    "00000000-0000-0000-0000-000000000000",
                                  );
                                setShowResetModal(false);
                                // 전역 상태 리프레시
                                window.dispatchEvent(
                                  new Event("wallet-updated"),
                                );
                                window.dispatchEvent(
                                  new Event("notifications-updated"),
                                );
                                showToast(
                                  ko
                                    ? "모든 테스트 데이터가 초기화되었습니다(캐시/거래/신고 포함). 백업 스냅샷은 backup_*_temp 테이블에 보존되어 있습니다."
                                    : "All test data has been reset (including cash/transactions/reports). Backup snapshots preserved in backup_*_temp tables.",
                                  "success",
                                );
                              } catch (e: any) {
                                showToast(
                                  (ko ? "초기화 실패: " : "Reset failed: ") + e.message,
                                  "error",
                                );
                              } finally {
                                setResetting(false);
                              }
                            }}
                            className={`flex-1 font-bold py-3 rounded-xl transition text-sm ${
                              resetConfirmText === "CONFIRM RESET" && !resetting
                                ? "bg-gradient-to-r from-red-700 to-red-600 hover:from-red-600 hover:to-red-500 text-[#203b31] shadow-[0_0_12px_rgba(220,38,38,0.4)]"
                                : "bg-[#eef2e9] text-gray-500 cursor-not-allowed"
                            }`}
                          >
                            {resetting
                              ? ko
                                ? "초기화 중..."
                                : "Resetting..."
                              : ko
                                ? "🗑️ 최종 초기화 실행"
                                : "🗑️ Execute Final Reset"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
              {/* ═══ CMS ═══ */}
              {tab === "cms" && (
                <>
                  <h1 className="text-2xl font-black mb-6">
                    {ko ? "🖼️ 홈페이지 CMS 관리" : "🖼️ Homepage CMS Control"}
                  </h1>

                  <div className="space-y-8">
                    {/* 배너 관리 */}

                    {/* 배너 관리 */}
                    <h2 className="text-xl font-bold mb-4">
                      {ko ? "메인 배너 미디어" : "Main Banner Media"}
                    </h2>
                    <p className="text-sm text-[#607166] mb-6">
                      {ko
                        ? "고객 퍼널 오른쪽에 표시되는 큰 배너(이미지 또는 영상)를 교체합니다."
                        : "Replace the large banner (image or video) on the right side of the customer funnel."}
                    </p>

                    <div className="flex flex-col md:flex-row gap-6 items-start">
                      <div className="w-full md:w-1/2">
                        {cmsBanners[0] ? (
                          <div className="rounded-xl overflow-hidden border border-[#e2e8df] aspect-video relative">
                            {cmsBanners[0].media_type === "VIDEO" ? (
                              <video
                                src={cmsBanners[0].media_url}
                                controls
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <img
                                src={cmsBanners[0].media_url}
                                className="w-full h-full object-cover"
                                alt={ko ? "배너" : "Banner"}
                              />
                            )}
                          </div>
                        ) : (
                          <div className="rounded-xl border border-dashed border-[#e2e8df] aspect-video flex items-center justify-center text-gray-500">
                            {ko ? "배너 없음" : "No banner"}
                          </div>
                        )}
                      </div>
                      <div className="w-full md:w-1/2 flex flex-col gap-4">
                        <input
                          type="file"
                          id="cmsUpload"
                          accept="image/*,video/*"
                          className="block w-full text-sm text-[#607166] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-bold file:bg-[#e8f1e7] file:text-[#176b57] hover:file:bg-[#e8f1e7] cursor-pointer"
                        />
                        <button
                          disabled={cmsUploading}
                          onClick={async () => {
                            const fileInput = document.getElementById(
                              "cmsUpload",
                            ) as HTMLInputElement;
                            const file = fileInput.files?.[0];
                            if (!file) {
                              alert(ko ? "파일을 선택해 주세요." : "Please select a file.");
                              return;
                            }
                            setCmsUploading(true);
                            try {
                              const mType = file.type.startsWith("video/")
                                ? "VIDEO"
                                : "IMAGE";
                              const optimizedFile =
                                mType === "IMAGE"
                                  ? await optimizeImage(file, 1920, 1080, 0.8)
                                  : file;
                              const ext =
                                optimizedFile.name.split(".").pop() || "png";
                              const fileName = `home_banner_${Date.now()}.${mType === "IMAGE" ? "webp" : ext}`;

                              const { error: upErr } = await supabase.storage
                                .from("quote_images")
                                .upload(`cms/${fileName}`, optimizedFile);
                              if (upErr) throw upErr;
                              const {
                                data: { publicUrl },
                              } = supabase.storage
                                .from("quote_images")
                                .getPublicUrl(`cms/${fileName}`);

                              // 모두 삭제 후 새로 추가 (단일 배너 유지)
                              await supabase
                                .from("cms_banners")
                                .delete()
                                .neq(
                                  "id",
                                  "00000000-0000-0000-0000-000000000000",
                                );
                              await supabase.from("cms_banners").insert({
                                media_url: publicUrl,
                                media_type: mType,
                                is_active: true,
                              });

                              fileInput.value = "";
                              alert(ko ? "배너가 교체되었습니다." : "Banner replaced successfully.");
                              loadCms();
                            } catch (err: any) {
                              alert((ko ? "업로드 실패: " : "Upload failed: ") + err.message);
                            } finally {
                              setCmsUploading(false);
                            }
                          }}
                          className="bg-[#176b57] hover:bg-[#124c40] text-white px-5 py-2.5 rounded-lg font-bold text-sm disabled:opacity-50"
                        >
                          {cmsUploading
                            ? ko
                              ? "업로드 중..."
                              : "Uploading..."
                            : ko
                              ? "업로드 및 미디어 교체"
                              : "Upload & Replace Media"}
                        </button>
                      </div>
                    </div>
                    {/* 고객 지원 페이지 (CMS V2) 관리 */}
                    <div className="bg-white rounded-xl border border-[#e2e8df] p-6">
                      <div className="flex justify-between items-center mb-6">
                        <div>
                          <h2 className="text-xl font-bold">
                            {ko
                              ? "고객 지원 페이지 관리 (CMS V2)"
                              : "Support Page Management (CMS V2)"}
                          </h2>
                          <p className="text-sm text-[#607166] mt-1">
                            {ko
                              ? "플랫폼 소개, 고객 가이드 같은 2단계(2-depth) 텍스트 문서를 직접 관리합니다."
                              : "Directly manage 2-depth text documents such as platform introductions and customer guides."}
                          </p>
                        </div>
                      </div>

                      {!editingSupportPage ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left text-[#607166]">
                            <thead className="text-xs uppercase bg-[#f4f6ef] text-gray-500">
                              <tr>
                                <th className="px-4 py-3">
                                  {ko ? "카테고리 (Depth 1)" : "Category (Depth 1)"}
                                </th>
                                <th className="px-4 py-3">{ko ? "슬러그 (URL)" : "Slug (URL)"}</th>
                                <th className="px-4 py-3">
                                  {ko
                                    ? "페이지 제목 (Depth 2)"
                                    : "Page Title (Depth 2)"}
                                </th>
                                <th className="px-4 py-3 text-center">
                                  {ko ? "상태" : "Status"}
                                </th>
                                <th className="px-4 py-3 text-right">
                                  {ko ? "액션" : "Actions"}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {supportPages.map((page) => {
                                const cat = supportCategories.find(
                                  (c) => c.id === page.category_id,
                                );
                                return (
                                  <tr
                                    key={page.id}
                                    className="border-b border-[#e2e8df] hover:bg-[#eef2e9] transition"
                                  >
                                    <td className="px-4 py-3 font-bold text-[#607166]">
                                      {cat ? cat.title : (ko ? "미분류" : "Uncategorized")}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs text-[#176b57]">
                                      /support/{cat ? cat.slug : ""}/{page.slug}
                                    </td>
                                    <td className="px-4 py-3 font-bold text-[#203b31]">
                                      {page.title}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                      <span
                                        className={`px-2 py-1 rounded text-xs font-bold ${page.is_active ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}
                                      >
                                        {page.is_active
                                          ? (ko ? "공개 중" : "Published")
                                          : (ko ? "숨김" : "Hidden")}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                      <button
                                        onClick={() =>
                                          setEditingSupportPage({ ...page })
                                        }
                                        className="bg-[#e2efdf] text-[#176b57] hover:bg-[#e2efdf] font-bold py-1 px-4 rounded text-sm transition"
                                      >
                                        {ko ? "내용 수정" : "Edit Content"}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                          {supportPages.length === 0 && (
                            <div className="text-center p-8 text-gray-500">
                              {ko
                                ? "등록된 2단계 페이지가 없습니다."
                                : "No 2-depth pages registered."}
                            </div>
                          )}
                        </div>
                      ) : (
                        <form
                          onSubmit={handleSaveSupportPage}
                          className="bg-[#f4f6ef] p-6 rounded-xl border border-[#e2e8df]"
                        >
                          <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-lg text-[#203b31]">
                              {ko ? "문서 수정" : "Edit Document"}{" "}
                              <span className="text-gray-500 text-sm ml-2">
                                (/support/
                                {
                                  supportCategories.find(
                                    (c) =>
                                      c.id === editingSupportPage.category_id,
                                  )?.slug
                                }
                                /{editingSupportPage.slug})
                              </span>
                            </h3>
                            <button
                              type="button"
                              onClick={() => setEditingSupportPage(null)}
                              className="text-[#607166] hover:text-[#203b31]"
                            >
                              {ko ? "✕ 취소" : "✕ Cancel"}
                            </button>
                          </div>

                          <div className="space-y-4">
                            <div className="flex gap-4">
                              <div className="w-1/3">
                                <label className="block text-sm font-bold text-[#607166] mb-1">
                                  {ko ? "상위 카테고리" : "Parent Category"}
                                </label>
                                <select
                                  value={editingSupportPage.category_id}
                                  onChange={(e) =>
                                    setEditingSupportPage({
                                      ...editingSupportPage,
                                      category_id: Number(e.target.value),
                                    })
                                  }
                                  className="w-full bg-white border border-[#e2e8df] rounded p-2 text-[#203b31] focus:ring-2 focus:ring-[#21846b] outline-none"
                                >
                                  {supportCategories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.title}
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className="w-2/3">
                                <label className="block text-sm font-bold text-[#607166] mb-1">
                                  {ko ? "문서 슬러그" : "Document Slug"}
                                </label>
                                <input
                                  type="text"
                                  value={editingSupportPage.slug}
                                  onChange={(e) =>
                                    setEditingSupportPage({
                                      ...editingSupportPage,
                                      slug: e.target.value,
                                    })
                                  }
                                  className="w-full bg-white border border-[#e2e8df] rounded p-2 text-[#203b31] focus:ring-2 focus:ring-[#21846b] outline-none"
                                  required
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-sm font-bold text-[#607166] mb-1">
                                {ko ? "페이지 제목 (한국어)" : "Page Title (Korean)"}
                              </label>
                              <input
                                type="text"
                                value={editingSupportPage.title}
                                onChange={(e) =>
                                  setEditingSupportPage({
                                    ...editingSupportPage,
                                    title: e.target.value,
                                  })
                                }
                                className="w-full bg-white border border-[#e2e8df] rounded p-2 text-[#203b31] focus:ring-2 focus:ring-[#21846b] outline-none"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-bold text-[#607166] mb-1">
                                {ko ? "페이지 제목 (영어)" : "Page Title (English)"}
                              </label>
                              <input
                                type="text"
                                value={editingSupportPage.title_en ?? ""}
                                onChange={(e) =>
                                  setEditingSupportPage({
                                    ...editingSupportPage,
                                    title_en: e.target.value,
                                  })
                                }
                                className="w-full bg-white border border-[#e2e8df] rounded p-2 text-[#203b31] focus:ring-2 focus:ring-[#21846b] outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-bold text-[#607166] mb-1">
                                {ko
                                  ? "내용 (한국어, HTML 사용 가능)"
                                  : "Content (Korean, HTML supported)"}
                              </label>
                              <textarea
                                value={editingSupportPage.content}
                                onChange={(e) =>
                                  setEditingSupportPage({
                                    ...editingSupportPage,
                                    content: e.target.value,
                                  })
                                }
                                className="w-full bg-white border border-[#e2e8df] rounded p-3 h-64 font-mono text-xs text-[#176b57] focus:ring-2 focus:ring-[#21846b] outline-none"
                                required
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-bold text-[#607166] mb-1">
                                {ko
                                  ? "내용 (영어, HTML 사용 가능) — 비워 두면 영어 화면에도 한국어 내용이 나옵니다"
                                  : "Content (English, HTML supported) — if empty, the Korean content is shown"}
                              </label>
                              <textarea
                                value={editingSupportPage.content_en ?? ""}
                                onChange={(e) =>
                                  setEditingSupportPage({
                                    ...editingSupportPage,
                                    content_en: e.target.value,
                                  })
                                }
                                className="w-full bg-white border border-[#e2e8df] rounded p-3 h-64 font-mono text-xs text-[#176b57] focus:ring-2 focus:ring-[#21846b] outline-none"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                id="support-active"
                                checked={editingSupportPage.is_active}
                                onChange={(e) =>
                                  setEditingSupportPage({
                                    ...editingSupportPage,
                                    is_active: e.target.checked,
                                  })
                                }
                                className="w-4 h-4 rounded bg-white border-[#e2e8df] text-[#176b57]"
                              />
                              <label
                                htmlFor="support-active"
                                className="text-sm font-bold text-[#607166]"
                              >
                                {ko ? "게시" : "Publish"}
                              </label>
                            </div>
                            <div className="pt-4 flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingSupportPage(null)}
                                className="px-4 py-2 border border-[#e2e8df] text-[#607166] font-bold rounded hover:bg-white transition"
                              >
                                {ko ? "취소" : "Cancel"}
                              </button>
                              <button
                                type="submit"
                                className="px-6 py-2 bg-[#176b57] hover:bg-[#124c40] text-white font-bold rounded transition"
                              >
                                {ko ? "저장" : "Save"}
                              </button>
                            </div>
                          </div>
                        </form>
                      )}
                    </div>
                    {/* ═══ End Settings Tabs ═══ */}

                    {/* 법적 고지 관리 (Legal Docs) */}
                    <div className="bg-white rounded-xl border border-[#e2e8df] p-6">
                      <div className="flex justify-between items-center mb-6">
                        <div>
                          <h2 className="text-xl font-bold">
                            {ko
                              ? "법적 문서 관리 (버전 이력)"
                              : "Legal Document Management (Version History)"}
                          </h2>
                          <p className="text-sm text-[#607166] mt-1">
                            {ko
                              ? "이용약관, 개인정보처리방침처럼 버전 이력이 필요한 문서를 관리합니다."
                              : "Manage documents requiring version history such as Terms of Service and Privacy Policy."}
                          </p>
                        </div>
                        {!editingLegalDoc && (
                          <button
                            onClick={() =>
                              setEditingLegalDoc({
                                document_type: "TERMS",
                                version: "v1.1",
                                title: "",
                                content: "",
                                effective_date: new Date()
                                  .toISOString()
                                  .split("T")[0],
                                is_active: false,
                              })
                            }
                            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-bold text-sm transition"
                          >
                            {ko ? "+ 새 문서/버전 추가" : "+ Add New Document/Version"}
                          </button>
                        )}
                      </div>

                      {!editingLegalDoc ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left text-[#607166]">
                            <thead className="text-xs uppercase bg-[#f4f6ef] text-gray-500">
                              <tr>
                                <th className="px-4 py-3">
                                  {ko ? "문서 유형 (경로)" : "Document Type (Route)"}
                                </th>
                                <th className="px-4 py-3 text-center">
                                  {ko ? "버전" : "Version"}
                                </th>
                                <th className="px-4 py-3">{ko ? "문서 제목" : "Document Title"}</th>
                                <th className="px-4 py-3 text-center">
                                  {ko ? "시행일" : "Effective Date"}
                                </th>
                                <th className="px-4 py-3 text-center">
                                  {ko ? "상태" : "Status"}
                                </th>
                                <th className="px-4 py-3 text-right">
                                  {ko ? "액션" : "Actions"}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {legalDocs.map((doc) => (
                                <tr
                                  key={doc.id}
                                  className="border-b border-[#e2e8df] hover:bg-[#eef2e9] transition"
                                >
                                  <td className="px-4 py-3 font-bold text-[#203b31]">
                                    {doc.document_type === "TERMS"
                                      ? (ko ? "이용약관 " : "Terms of Service ")
                                      : doc.document_type === "PRIVACY"
                                        ? (ko ? "개인정보처리방침 " : "Privacy Policy ")
                                        : (ko ? "환불 정책 " : "Refund Policy ")}
                                    <span className="text-[#176b57] font-mono text-xs font-normal">
                                      (/legal/{doc.document_type.toLowerCase()})
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-center font-mono text-[#176b57]">
                                    {doc.version}
                                  </td>
                                  <td className="px-4 py-3 text-[#607166]">
                                    {doc.title}
                                  </td>
                                  <td className="px-4 py-3 text-center font-mono text-xs">
                                    {doc.effective_date}
                                  </td>
                                  <td className="px-4 py-3 text-center">
                                    <span
                                      className={`px-2 py-1 rounded text-xs font-bold ${doc.is_active ? "bg-purple-50 text-purple-700" : "bg-[#eef2e9] text-[#607166]"}`}
                                    >
                                      {doc.is_active
                                        ? (ko ? "적용 중" : "Active")
                                        : (ko ? "이전/대기" : "Previous/Pending")}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <button
                                      onClick={() =>
                                        setEditingLegalDoc({ ...doc })
                                      }
                                      className="bg-[#e2efdf] text-[#176b57] hover:bg-[#e2efdf] font-bold py-1 px-4 rounded text-sm transition"
                                    >
                                      {ko ? "수정" : "Edit"}
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          {legalDocs.length === 0 && (
                            <div className="text-center p-8 text-gray-500">
                              {ko
                                ? "등록된 법적 문서가 없습니다."
                                : "No legal documents registered."}
                            </div>
                          )}
                        </div>
                      ) : (
                        <form
                          onSubmit={handleSaveLegalDoc}
                          className="bg-[#f4f6ef] p-6 rounded-xl border border-[#e2e8df]"
                        >
                          <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-lg text-[#203b31]">
                              {ko ? "법적 문서" : "Legal Document"}{" "}
                              {editingLegalDoc.id
                                ? ko
                                  ? "수정"
                                  : "Edit"
                                : ko
                                  ? "생성"
                                  : "Create"}{" "}
                              <span className="text-gray-500 text-sm ml-2">
                                (/legal/
                                {editingLegalDoc.document_type.toLowerCase()})
                              </span>
                            </h3>
                            <button
                              type="button"
                              onClick={() => setEditingLegalDoc(null)}
                              className="text-[#607166] hover:text-[#203b31]"
                            >
                              {ko ? "✕ 취소" : "✕ Cancel"}
                            </button>
                          </div>

                          <div className="space-y-4">
                            <div className="flex gap-4">
                              <div className="w-1/3">
                                <label className="block text-sm font-bold text-[#607166] mb-1">
                                  {ko ? "문서 유형" : "Document Type"}
                                </label>
                                <select
                                  value={editingLegalDoc.document_type}
                                  onChange={(e) =>
                                    setEditingLegalDoc({
                                      ...editingLegalDoc,
                                      document_type: e.target.value,
                                    })
                                  }
                                  className="w-full bg-white border border-[#e2e8df] rounded p-2 text-[#203b31] focus:ring-2 focus:ring-[#21846b] outline-none"
                                  disabled={!!editingLegalDoc.id}
                                >
                                  <option value="TERMS">
                                    {ko
                                      ? "이용약관 (TERMS)"
                                      : "Terms of Service (TERMS)"}
                                  </option>
                                  <option value="PRIVACY">
                                    {ko
                                      ? "개인정보처리방침 (PRIVACY)"
                                      : "Privacy Policy (PRIVACY)"}
                                  </option>
                                  <option value="REFUND">
                                    {ko
                                      ? "환불 정책 (REFUND)"
                                      : "Refund Policy (REFUND)"}
                                  </option>
                                </select>
                              </div>
                              <div className="w-1/3">
                                <label className="block text-sm font-bold text-[#607166] mb-1">
                                  {ko ? "버전" : "Version"}
                                </label>
                                <input
                                  type="text"
                                  value={editingLegalDoc.version}
                                  onChange={(e) =>
                                    setEditingLegalDoc({
                                      ...editingLegalDoc,
                                      version: e.target.value,
                                    })
                                  }
                                  className="w-full bg-white border border-[#e2e8df] rounded p-2 text-[#203b31] focus:ring-2 focus:ring-[#21846b] outline-none"
                                  placeholder={ko ? "예: v1.0, v2026.1" : "e.g. v1.0, v2026.1"}
                                  required
                                />
                              </div>
                              <div className="w-1/3">
                                <label className="block text-sm font-bold text-[#607166] mb-1">
                                  {ko ? "시행일" : "Effective Date"}
                                </label>
                                <input
                                  type="date"
                                  value={editingLegalDoc.effective_date}
                                  onChange={(e) =>
                                    setEditingLegalDoc({
                                      ...editingLegalDoc,
                                      effective_date: e.target.value,
                                    })
                                  }
                                  className="w-full bg-white border border-[#e2e8df] rounded p-2 text-[#203b31] focus:ring-2 focus:ring-[#21846b] outline-none"
                                  required
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-bold text-[#607166] mb-1">
                                {ko ? "문서 제목 (한국어)" : "Document Title (Korean)"}
                              </label>
                              <input
                                type="text"
                                value={editingLegalDoc.title}
                                onChange={(e) =>
                                  setEditingLegalDoc({
                                    ...editingLegalDoc,
                                    title: e.target.value,
                                  })
                                }
                                className="w-full bg-white border border-[#e2e8df] rounded p-2 text-[#203b31] focus:ring-2 focus:ring-[#21846b] outline-none"
                                placeholder={ko ? "예: HiddenPro 이용약관" : "e.g., HiddenPro 이용약관"}
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-bold text-[#607166] mb-1">
                                {ko ? "문서 제목 (영어)" : "Document Title (English)"}
                              </label>
                              <input
                                type="text"
                                value={editingLegalDoc.title_en ?? ""}
                                onChange={(e) =>
                                  setEditingLegalDoc({
                                    ...editingLegalDoc,
                                    title_en: e.target.value,
                                  })
                                }
                                className="w-full bg-white border border-[#e2e8df] rounded p-2 text-[#203b31] focus:ring-2 focus:ring-[#21846b] outline-none"
                                placeholder="e.g., HiddenPro Terms of Service"
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-bold text-[#607166] mb-1">
                                {ko
                                  ? "내용 (한국어, HTML 사용 가능)"
                                  : "Content (Korean, HTML supported)"}
                              </label>
                              <textarea
                                value={editingLegalDoc.content}
                                onChange={(e) =>
                                  setEditingLegalDoc({
                                    ...editingLegalDoc,
                                    content: e.target.value,
                                  })
                                }
                                className="w-full bg-white border border-[#e2e8df] rounded p-3 h-64 font-mono text-xs text-[#176b57] focus:ring-2 focus:ring-[#21846b] outline-none"
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-sm font-bold text-[#607166] mb-1">
                                {ko
                                  ? "내용 (영어, HTML 사용 가능) — 비워 두면 영어 화면에도 한국어 내용이 나옵니다"
                                  : "Content (English, HTML supported) — if empty, the Korean content is shown"}
                              </label>
                              <textarea
                                value={editingLegalDoc.content_en ?? ""}
                                onChange={(e) =>
                                  setEditingLegalDoc({
                                    ...editingLegalDoc,
                                    content_en: e.target.value,
                                  })
                                }
                                className="w-full bg-white border border-[#e2e8df] rounded p-3 h-64 font-mono text-xs text-[#176b57] focus:ring-2 focus:ring-[#21846b] outline-none"
                              />
                            </div>

                            <div className="flex items-center gap-2 bg-purple-50 p-3 rounded border border-purple-200">
                              <input
                                type="checkbox"
                                id="legal-active"
                                checked={editingLegalDoc.is_active}
                                onChange={(e) =>
                                  setEditingLegalDoc({
                                    ...editingLegalDoc,
                                    is_active: e.target.checked,
                                  })
                                }
                                className="w-4 h-4 rounded bg-white border-[#e2e8df] text-purple-600"
                              />
                              <label
                                htmlFor="legal-active"
                                className="text-sm font-bold text-purple-700"
                              >
                                {ko
                                  ? "이 문서를 현재 적용 버전으로 게시합니다. (기존 버전을 대체합니다)"
                                  : "Publish this document as the current active version. (Will replace existing versions)"}
                              </label>
                            </div>

                            <div className="pt-4 flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingLegalDoc(null)}
                                className="px-4 py-2 border border-[#e2e8df] text-[#607166] font-bold rounded hover:bg-white transition"
                              >
                                {ko ? "취소" : "Cancel"}
                              </button>
                              <button
                                type="submit"
                                className="px-6 py-2 bg-[#176b57] hover:bg-[#124c40] text-white font-bold rounded transition"
                              >
                                {ko ? "저장 및 적용" : "Save & Apply"}
                              </button>
                            </div>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>
                </>
              )}{" "}
              {/* ═══ Inquiries (1:1 문의) ═══ */}
              {tab === "inquiries" && (
                <>
                  <h1 className="text-2xl font-black mb-6">
                    {ko ? "🎧 1:1 문의 관리" : "🎧 1:1 Inquiry Management"}
                  </h1>
                  <div className="flex flex-wrap gap-2 mb-6">
                    <div className="flex items-center gap-2 bg-white border border-[#e2e8df] rounded-lg px-3 py-2">
                      <span className="text-[#607166] text-sm">🔍</span>
                      <input
                        type="text"
                        value={inquiriesSearch}
                        onChange={(e) => setInquiriesSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") loadInquiries();
                        }}
                        placeholder={ko ? "활동명 또는 이메일로 검색 후 Enter" : "Search by nickname or email, then Enter"}
                        className="bg-transparent text-sm text-[#203b31] placeholder-gray-500 focus:outline-none w-52"
                      />
                      {inquiriesSearch && (
                        <button
                          onClick={() => {
                            setInquiriesSearch("");
                          }}
                          className="text-gray-500 hover:text-[#203b31] text-xs"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <select
                      value={inquiriesFilter}
                      onChange={(e) => {
                        setInquiriesFilter(e.target.value as any);
                      }}
                      className="bg-white border border-[#e2e8df] rounded-lg px-3 py-2 text-sm text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b] cursor-pointer"
                    >
                      <option value="all">{ko ? "전체 상태" : "All Status"}</option>
                      <option value="pending">{ko ? "대기 중" : "Pending"}</option>
                      <option value="in_progress">{ko ? "처리 중" : "In Progress"}</option>
                      <option value="resolved">{ko ? "답변 완료" : "Resolved"}</option>
                    </select>
                    <select
                      value={inquiriesCategory}
                      onChange={(e) => {
                        setInquiriesCategory(e.target.value);
                      }}
                      className="bg-white border border-[#e2e8df] rounded-lg px-3 py-2 text-sm text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b] cursor-pointer"
                    >
                      <option value="all">{ko ? "전체 카테고리" : "All Categories"}</option>
                      <option value="ACCOUNT">{ko ? "계정 및 로그인" : "Account & Login"}</option>
                      <option value="PAYMENT">{ko ? "결제 및 환불" : "Payment & Refund"}</option>
                      <option value="MATCHING">{ko ? "견적 및 매칭" : "Quotes & Matching"}</option>
                      <option value="REPORT">{ko ? "사용자 신고" : "User Report"}</option>
                      <option value="OTHER">{ko ? "서비스 이용 (기타)" : "Service Usage (Other)"}</option>
                    </select>
                  </div>

                  <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                    {inquiriesLoading ? (
                      <div className="p-12 text-center text-gray-500">
                        {ko ? "불러오는 중..." : "Loading..."}
                      </div>
                    ) : (
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                            <th className="p-3 text-left w-20">{ko ? "상태" : "Status"}</th>
                            <th className="p-3 text-left w-28">{ko ? "유형" : "Type"}</th>
                            <th className="p-3 text-left flex-1 min-w-[200px]">
                              {ko ? "제목" : "Title"}
                            </th>
                            <th className="p-3 text-left w-40">{ko ? "작성자" : "Author"}</th>
                            <th className="p-3 text-left w-36">{ko ? "날짜" : "Date"}</th>
                            <th className="p-3 text-right w-24">{ko ? "액션" : "Actions"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {inquiries.map((iq) => (
                            <tr
                              key={iq.id}
                              className="border-b border-[#e2e8df] hover:bg-[#eef2e9] transition"
                            >
                              <td className="p-3">
                                <span
                                  className={`text-xs font-bold px-2 py-1 rounded-full ${iq.status === "resolved" ? "bg-green-50 text-green-700" : iq.status === "in_progress" ? "bg-[#e8f1e7] text-[#176b57]" : "bg-yellow-50 text-yellow-700"}`}
                                >
                                  {iq.status === "resolved"
                                    ? (ko ? "답변 완료" : "Resolved")
                                    : iq.status === "in_progress"
                                      ? (ko ? "처리 중" : "In Progress")
                                      : (ko ? "대기 중" : "Pending")}
                                </span>
                              </td>
                              <td className="p-3 text-[#607166] text-xs font-mono">
                                {iq.category}
                              </td>
                              <td className="p-3 text-[#203b31] font-medium line-clamp-1 break-all flex-1">
                                {iq.title}
                                {Array.isArray(iq.image_urls) &&
                                  iq.image_urls.length > 0 && (
                                    <span className="ml-2 text-xs text-gray-500">
                                      📎 {iq.image_urls.length}
                                    </span>
                                  )}
                              </td>
                              <td className="p-3 text-[#607166] text-xs">
                                <span className="font-bold text-[#607166]">
                                  {iq.users?.nickname ||
                                    iq.users?.name ||
                                    (ko ? "알 수 없음" : "Unknown")}
                                </span>
                                <span className="text-gray-500 block text-xs mt-0.5">
                                  {iq.user_type}
                                </span>
                              </td>
                              <td className="p-3 text-gray-500 text-xs">
                                {fmtDate(iq.created_at)}
                              </td>
                              <td className="p-3 text-right">
                                {iq.status === "resolved" ? (
                                  <button
                                    onClick={() => {
                                      setSelectedInquiry(iq);
                                      setReplyContent(iq.admin_reply || "");
                                    }}
                                    className="text-green-700 bg-green-50 border border-green-200 hover:bg-green-700 hover:text-white px-3 py-1.5 rounded transition text-xs font-bold"
                                  >
                                    {ko ? "답변 보기" : "View Reply"}
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setSelectedInquiry(iq);
                                      setReplyContent(iq.admin_reply || "");
                                    }}
                                    className="text-[#176b57] bg-[#e8f1e7] border border-[#173c31]/60 hover:bg-[#176b57] hover:text-white px-3 py-1.5 rounded transition text-xs font-bold"
                                  >
                                    {ko ? "답변" : "Reply"}
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                          {inquiries.length === 0 && (
                            <tr>
                              <td
                                colSpan={6}
                                className="p-12 text-center text-gray-500"
                              >
                                {ko
                                  ? "문의가 없습니다. 선택한 필터를 확인해 주세요."
                                  : "No inquiries found. Please check the selected filters."}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    )}
                  </div>
                  {inquiriesTotalCount > INQUIRIES_PAGE_SIZE && (
                    <div className="flex items-center justify-between px-4 py-3 border-t border-[#e2e8df]">
                      <span className="text-xs text-gray-500">
                        {ko ? "총" : "Total"} {inquiriesTotalCount}
                        {ko ? "건" : ""} · {ko ? "페이지" : "Page"}{" "}
                        {inquiriesPage} /{" "}
                        {Math.ceil(inquiriesTotalCount / INQUIRIES_PAGE_SIZE)}
                      </span>
                      <div className="flex gap-1">
                        <button
                          onClick={() => loadInquiries(inquiriesPage - 1)}
                          disabled={inquiriesPage <= 1 || inquiriesLoading}
                          className="px-3 py-1.5 text-xs bg-[#eef2e9] hover:bg-[#e1e8dc] disabled:opacity-30 text-[#203b31] rounded transition"
                        >
                          {ko ? "← 이전" : "← Prev"}
                        </button>
                        {Array.from(
                          {
                            length: Math.min(
                              5,
                              Math.ceil(
                                inquiriesTotalCount / INQUIRIES_PAGE_SIZE,
                              ),
                            ),
                          },
                          (_, i) => {
                            const totalPages = Math.ceil(
                              inquiriesTotalCount / INQUIRIES_PAGE_SIZE,
                            );
                            const startPage = Math.max(
                              1,
                              Math.min(inquiriesPage - 2, totalPages - 4),
                            );
                            const p = startPage + i;
                            if (p > totalPages) return null;
                            return (
                              <button
                                key={p}
                                onClick={() => loadInquiries(p)}
                                className={`px-3 py-1.5 text-xs rounded transition ${p === inquiriesPage ? "bg-[#176b57] text-white font-bold" : "bg-[#eef2e9] hover:bg-[#e1e8dc] text-[#607166]"}`}
                              >
                                {p}
                              </button>
                            );
                          },
                        )}
                        <button
                          onClick={() => loadInquiries(inquiriesPage + 1)}
                          disabled={
                            inquiriesPage >=
                              Math.ceil(
                                inquiriesTotalCount / INQUIRIES_PAGE_SIZE,
                              ) || inquiriesLoading
                          }
                          className="px-3 py-1.5 text-xs bg-[#eef2e9] hover:bg-[#e1e8dc] disabled:opacity-30 text-[#203b31] rounded transition"
                        >
                          {ko ? "다음 →" : "Next →"}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
              {/* ═══ PAYOUT MANAGEMENT ═══ */}
              {tab === "payout" && (
                <>
                  <h1 className="text-2xl font-black mb-4">
                    {ko ? "💸 출금 관리" : "💸 Payout Management"}
                  </h1>

                  {/* 상단: 필터 탭 + 새로고침 */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex gap-1 bg-white rounded-xl p-1">
                      {(
                        [
                          "all",
                          "PENDING",
                          "HELD",
                          "APPROVED",
                          "REJECTED",
                        ] as const
                      ).map((f) => (
                        <button
                          key={f}
                          onClick={() => setPayoutFilter(f)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${payoutFilter === f ? "bg-[#eef2e9] text-[#203b31]" : "text-gray-500 hover:text-[#203b31]"}`}
                        >
                          {
                            {
                              all: ko ? "전체" : "All",
                              PENDING: ko ? "대기 중" : "Pending",
                              HELD: ko ? "보류" : "Held",
                              APPROVED: ko ? "승인됨" : "Approved",
                              REJECTED: ko ? "거절됨" : "Rejected",
                            }[f]
                          }
                          {f === "PENDING" &&
                            payoutRequests.filter((p) => p.status === "PENDING")
                              .length > 0 && (
                              <span className="ml-1.5 bg-[#21846b] text-white text-xs px-1.5 py-0.5 rounded-full">
                                {
                                  payoutRequests.filter(
                                    (p) => p.status === "PENDING",
                                  ).length
                                }
                              </span>
                            )}
                          {f === "HELD" &&
                            payoutRequests.filter((p) => p.status === "HELD")
                              .length > 0 && (
                              <span className="ml-1.5 bg-yellow-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                                {
                                  payoutRequests.filter(
                                    (p) => p.status === "HELD",
                                  ).length
                                }
                              </span>
                            )}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={loadPayoutRequests}
                      className="text-xs text-[#607166] hover:text-[#203b31] flex items-center gap-1"
                    >
                      {ko ? "🔄 새로고침" : "🔄 Refresh"}
                    </button>
                  </div>

                  <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                          <th className="p-2.5 text-left">{ko ? "신청일" : "Request Date"}</th>
                          <th className="p-2.5 text-left">{ko ? "고수" : "Pro"}</th>
                          <th className="p-2.5 text-left">{ko ? "계좌 정보" : "Account Info"}</th>
                          <th className="p-2.5 text-right">{ko ? "금액" : "Amount"}</th>
                          <th className="p-2.5 text-center">{ko ? "상태" : "Status"}</th>
                          <th className="p-2.5 text-center">{ko ? "액션" : "Actions"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payoutLoading ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="p-6 text-center text-gray-500"
                            >
                              {ko ? "불러오는 중..." : "Loading..."}
                            </td>
                          </tr>
                        ) : payoutRequests.filter(
                            (p) =>
                              payoutFilter === "all" ||
                              p.status === payoutFilter,
                          ).length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="p-6 text-center text-gray-500"
                            >
                              {ko ? "출금 요청이 없습니다." : "No payout requests"}
                            </td>
                          </tr>
                        ) : (
                          payoutRequests
                            .filter(
                              (p) =>
                                payoutFilter === "all" ||
                                p.status === payoutFilter,
                            )
                            .map((p) => (
                              <tr
                                key={p.id}
                                className="border-b border-[#e2e8df] hover:bg-[#eef2e9]"
                              >
                                <td className="p-2.5 text-[#607166] text-xs">
                                  {new Date(
                                    p.requested_at,
                                  ).toLocaleDateString()}
                                </td>
                                <td className="p-2.5">
                                  <p className="font-semibold text-[#203b31] text-xs">
                                    {p.pro?.nickname ||
                                      p.pro?.users?.name ||
                                      "-"}
                                  </p>
                                  <p className="text-gray-500 text-xs">
                                    {p.pro?.users?.email || "-"}
                                  </p>
                                </td>
                                <td className="p-2.5">
                                  <p className="text-[#203b31] text-xs font-bold">
                                    {p.bank_name}
                                  </p>
                                  <p className="text-[#607166] text-xs font-mono">
                                    {p.account_number}
                                  </p>
                                  <p className="text-[#607166] text-xs">
                                    {p.account_holder}
                                  </p>
                                </td>
                                <td className="p-2.5 text-right font-bold text-green-700">
                                  {p.amount.toLocaleString()}
                                </td>
                                <td className="p-2.5 text-center">
                                  <span
                                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                      p.status === "APPROVED"
                                        ? "bg-green-50 text-green-700"
                                        : p.status === "REJECTED"
                                          ? "bg-red-50 text-red-700"
                                          : p.status === "HELD"
                                            ? "bg-yellow-50 text-yellow-700"
                                            : "bg-[#e8f1e7] text-[#176b57]"
                                    }`}
                                  >
                                    {p.status === "APPROVED"
                                      ? (ko ? "승인됨" : "Approved")
                                      : p.status === "REJECTED"
                                        ? (ko ? "거절됨" : "Rejected")
                                        : p.status === "HELD"
                                          ? (ko ? "보류" : "Held")
                                          : (ko ? "대기 중" : "Pending")}
                                  </span>
                                  {p.status === "HELD" && p.hold_reason && (
                                    <p className="text-xs text-yellow-700 mt-1 max-w-[160px] break-words">
                                      {p.hold_reason}
                                    </p>
                                  )}
                                  {p.admin_note && (
                                    <p className="text-xs text-gray-500 mt-1">
                                      {p.admin_note}
                                    </p>
                                  )}
                                </td>
                                <td className="p-2.5 text-center">
                                  {/* HELD: 승인/거절 버튼 노출 금지 — 7일 홀드 정책 준수 */}
                                  {p.status === "HELD" ? (
                                    <div className="text-center">
                                      <p className="text-xs text-yellow-700 font-semibold">
                                        {ko ? "7일 홀드" : "7-Day Hold"}
                                      </p>
                                      <p className="text-xs text-gray-500 mt-0.5">
                                        {ko
                                          ? "고수에게 재신청 안내"
                                          : "Notify pro to re-apply"}
                                      </p>
                                    </div>
                                  ) : p.status === "PENDING" ? (
                                    <div className="flex flex-col gap-1 items-center">
                                      {/* 승인 시 명의 확인 메모 필수 */}
                                      <input
                                        type="text"
                                        placeholder={ko ? "명의 확인 메모 (필수)" : "Identity verification memo (required)"}
                                        value={payoutNote[p.id] || ""}
                                        onChange={(e) =>
                                          setPayoutNote((prev) => ({
                                            ...prev,
                                            [p.id]: e.target.value,
                                          }))
                                        }
                                        className="text-xs bg-[#eef2e9] border border-[#e2e8df] rounded px-2 py-1 text-[#203b31] w-32 focus:outline-none focus:border-[#21846b]"
                                      />
                                      <div className="flex gap-1">
                                        <button
                                          disabled={
                                            payoutActionLoading === p.id
                                          }
                                          onClick={async () => {
                                            if (!payoutNote[p.id]?.trim()) {
                                              alert(
                                                ko
                                                  ? "출금을 승인하기 전에 예금주 명의 확인 메모를 입력해 주세요.\n예: \"명의 확인 완료 - 홍길동\""
                                                  : 'Please enter the account holder identity verification memo before approving.\ne.g., "Identity verified - John Doe"',
                                              );
                                              return;
                                            }
                                            if (
                                              !window.confirm(
                                                ko
                                                  ? `예금주 [${p.account_holder}]이(가) 등록된 이름과 일치하는지 확인하셨습니까?\n\n확인을 누르면 승인됩니다.`
                                                  : `Have you verified that the account holder [${p.account_holder}] matches the registered name?\n\nClick OK to approve.`,
                                              )
                                            )
                                              return;
                                            setPayoutActionLoading(p.id);
                                            const { data: adminData } =
                                              await supabase.auth.getUser();
                                            const { error } =
                                              await supabase.rpc(
                                                "admin_process_payout",
                                                {
                                                  p_admin_id:
                                                    adminData.user?.id,
                                                  p_payout_id: p.id,
                                                  p_action: "APPROVE",
                                                  p_note:
                                                    payoutNote[p.id] || "",
                                                },
                                              );
                                            if (error)
                                              alert(
                                                (ko ? "처리 실패: " : "Action failed: ") +
                                                  error.message,
                                              );
                                            else {
                                              // ── 감사 로그 기록 ──
                                              const { error: logErr } =
                                                await supabase
                                                  .from("admin_action_logs")
                                                  .insert({
                                                    target_user_id: p.pro_id,
                                                    admin_id:
                                                      adminData.user?.id,
                                                    action_type:
                                                      "PAYOUT_APPROVE",
                                                    reason: `Payout approved ${p.amount.toLocaleString()} credits — ${payoutNote[p.id] || "No memo"}`,
                                                  });
                                              if (logErr)
                                                console.error(
                                                  "❌ 출금 승인 감사 로그 실패:",
                                                  logErr,
                                                );
                                              alert(ko ? "승인되었습니다." : "Approved.");
                                              loadPayoutRequests();
                                            }
                                            setPayoutActionLoading(null);
                                          }}
                                          className="text-xs bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white px-2 py-1 rounded font-bold"
                                        >
                                          {ko ? "승인" : "Approve"}
                                        </button>
                                        <button
                                          disabled={
                                            payoutActionLoading === p.id
                                          }
                                          onClick={async () => {
                                            if (!payoutNote[p.id]?.trim()) {
                                              alert(
                                                ko
                                                  ? "거절 사유를 입력해 주세요."
                                                  : "Please enter a rejection reason.",
                                              );
                                              return;
                                            }
                                            setPayoutActionLoading(p.id);
                                            const { data: adminData } =
                                              await supabase.auth.getUser();
                                            const { error } =
                                              await supabase.rpc(
                                                "admin_process_payout",
                                                {
                                                  p_admin_id:
                                                    adminData.user?.id,
                                                  p_payout_id: p.id,
                                                  p_action: "REJECT",
                                                  p_note:
                                                    payoutNote[p.id] || "",
                                                },
                                              );
                                            if (error)
                                              alert(
                                                (ko ? "처리 실패: " : "Action failed: ") +
                                                  error.message,
                                              );
                                            else {
                                              // ── 감사 로그 기록 ──
                                              const { error: logErr } =
                                                await supabase
                                                  .from("admin_action_logs")
                                                  .insert({
                                                    target_user_id: p.pro_id,
                                                    admin_id:
                                                      adminData.user?.id,
                                                    action_type:
                                                      "PAYOUT_REJECT",
                                                    reason: `Payout rejected ${p.amount.toLocaleString()} credits — ${payoutNote[p.id] || "No reason"}`,
                                                  });
                                              if (logErr)
                                                console.error(
                                                  "❌ 출금 거절 감사 로그 실패:",
                                                  logErr,
                                                );
                                              alert(ko ? "거절되었습니다." : "Rejected.");
                                              loadPayoutRequests();
                                            }
                                            setPayoutActionLoading(null);
                                          }}
                                          className="text-xs bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-2 py-1 rounded font-bold"
                                        >
                                          {ko ? "거절" : "Reject"}
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <span className="text-xs text-gray-600">
                                      {ko ? "처리 완료" : "Processed"}
                                    </span>
                                  )}
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              {/* ═══ AUDIT LOG ═══ */}
              {tab === "audit_log" && (
                <>
                  <h1 className="text-2xl font-black mb-4">{ko ? "🔒 감사 로그" : "🔒 Audit Log"}</h1>
                  <p className="text-gray-500 text-xs mb-4">
                    {ko
                      ? "관리자가 수행한 모든 주요 작업의 기록입니다. 누가 언제 무엇을 했는지 추적합니다."
                      : "A record of all major actions performed by admins. Tracks who did what and when."}
                  </p>

                  {/* 필터 + 새로고침 */}
                  <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                    <div className="flex flex-wrap gap-1 bg-white rounded-xl p-1">
                      {(
                        [
                          ["all", ko ? "전체" : "All"],
                          ["CASH_CHARGE", ko ? "캐시 충전" : "Credits Top-up"],
                          ["CASH_REFUND", ko ? "캐시 환불" : "Credits Refund"],
                          ["PAYOUT_APPROVE", ko ? "출금 승인" : "Payout Approved"],
                          ["PAYOUT_REJECT", ko ? "출금 거절" : "Payout Rejected"],
                          ["SUSPEND", ko ? "정지" : "Suspend"],
                          ["UNSUSPEND", ko ? "정지 해제" : "Unsuspend"],
                          ["DELETE", ko ? "계정 삭제" : "Delete Account"],
                          ["REVIEW_BLIND", ko ? "리뷰 블라인드" : "Review Hidden"],
                          ["REVIEW_DELETE", ko ? "리뷰 삭제" : "Review Deleted"],
                          ["ADMIN_ROLE_CHANGE", ko ? "관리자 권한 변경" : "Admin Role Change"],
                        ] as const
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          onClick={() => {
                            setAuditFilter(k);
                            setAuditPage(1);
                            loadAuditLogs(1, k);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${auditFilter === k ? "bg-[#eef2e9] text-[#203b31]" : "text-gray-500 hover:text-[#203b31]"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => loadAuditLogs(auditPage, auditFilter)}
                      className="text-xs text-[#607166] hover:text-[#203b31] flex items-center gap-1"
                    >
                      {ko ? "🔄 새로고침" : "🔄 Refresh"}
                    </button>
                  </div>

                  {/* 총 건수 */}
                  <p className="text-xs text-gray-500 mb-3">
                    {ko ? "총" : "Total"} {auditTotal.toLocaleString()}
                    {ko ? "건" : ""}
                  </p>

                  {/* 테이블 */}
                  <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase">
                          <th className="p-2.5 text-left">{ko ? "시간" : "Time"}</th>
                          <th className="p-2.5 text-left">{ko ? "관리자" : "Admin"}</th>
                          <th className="p-2.5 text-left">{ko ? "대상 사용자" : "Target User"}</th>
                          <th className="p-2.5 text-center">{ko ? "작업" : "Action"}</th>
                          <th className="p-2.5 text-left">{ko ? "사유 / 상세" : "Reason / Details"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {auditLoading ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="p-6 text-center text-gray-500"
                            >
                              {ko ? "불러오는 중..." : "Loading..."}
                            </td>
                          </tr>
                        ) : auditLogs.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="p-6 text-center text-gray-500"
                            >
                              {ko ? "기록이 없습니다." : "No records"}
                            </td>
                          </tr>
                        ) : (
                          auditLogs.map((log, i) => (
                            <tr
                              key={log.id || i}
                              className="border-b border-[#e2e8df] hover:bg-[#eef2e9]"
                            >
                              <td className="p-2.5 text-[#607166] text-xs whitespace-nowrap">
                                {fmtDate(log.created_at)}
                              </td>
                              <td className="p-2.5">
                                <p className="text-[#203b31] text-xs font-semibold">
                                  {log.admin?.name ||
                                    log.admin?.email ||
                                    log.admin_id?.slice(0, 8) + "..."}
                                </p>
                                <p className="text-gray-500 text-xs">
                                  {log.admin?.email || ""}
                                </p>
                              </td>
                              <td className="p-2.5">
                                {log.target ? (
                                  <>
                                    <p className="text-[#203b31] text-xs font-semibold">
                                      {log.target?.nickname ||
                                        log.target?.name ||
                                        "-"}
                                    </p>
                                    <p className="text-gray-500 text-xs">
                                      {log.target?.email || ""}
                                    </p>
                                  </>
                                ) : (
                                  <span className="text-gray-600 text-xs">
                                    -
                                  </span>
                                )}
                              </td>
                              <td className="p-2.5 text-center">
                                <span
                                  className={`text-xs font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
                                    log.action_type === "CASH_CHARGE"
                                      ? "bg-[#e8f1e7] text-[#176b57]"
                                      : log.action_type === "CASH_REFUND"
                                        ? "bg-purple-50 text-purple-700"
                                        : log.action_type === "PAYOUT_APPROVE"
                                          ? "bg-green-50 text-green-700"
                                          : log.action_type === "PAYOUT_REJECT"
                                            ? "bg-red-50 text-red-700"
                                            : log.action_type === "SUSPEND"
                                              ? "bg-orange-50 text-orange-700"
                                              : log.action_type === "UNSUSPEND"
                                                ? "bg-teal-50 text-teal-700"
                                                : log.action_type === "DELETE"
                                                  ? "bg-[#eef2e9] text-[#607166]"
                                                  : log.action_type ===
                                                      "REVIEW_BLIND"
                                                    ? "bg-yellow-50 text-yellow-700"
                                                    : log.action_type ===
                                                        "REVIEW_DELETE"
                                                      ? "bg-red-50 text-red-700"
                                                      : "bg-[#eef2e9] text-[#607166]"
                                  }`}
                                >
                                  {{
                                    CASH_CHARGE: ko ? "캐시 충전" : "Credits Top-up",
                                    CASH_REFUND: ko ? "캐시 환불" : "Credits Refund",
                                    PAYOUT_APPROVE: ko ? "출금 승인" : "Payout Approved",
                                    PAYOUT_REJECT: ko ? "출금 거절" : "Payout Rejected",
                                    SUSPEND: ko ? "정지" : "Suspend",
                                    UNSUSPEND: ko ? "정지 해제" : "Unsuspend",
                                    DELETE: ko ? "계정 삭제" : "Delete Account",
                                    REVIEW_BLIND: ko ? "리뷰 블라인드" : "Review Hidden",
                                    REVIEW_DELETE: ko ? "리뷰 삭제" : "Review Deleted",
                                    REVIEW_FEATURE: ko ? "리뷰 메인 노출" : "Review Featured",
                                  }[log.action_type as string] ||
                                    log.action_type}
                                </span>
                              </td>
                              <td className="p-2.5 text-[#607166] text-xs max-w-xs truncate">
                                {log.reason || "-"}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* 페이지네이션 */}
                  {auditTotal > AUDIT_PAGE_SIZE && (
                    <div className="flex justify-center gap-2 mt-4">
                      <button
                        disabled={auditPage === 1}
                        onClick={() => {
                          const p = auditPage - 1;
                          setAuditPage(p);
                          loadAuditLogs(p, auditFilter);
                        }}
                        className="px-3 py-1.5 text-xs bg-white border border-[#e2e8df] rounded-lg text-[#607166] hover:text-[#203b31] disabled:opacity-40"
                      >
                        {ko ? "← 이전" : "← Prev"}
                      </button>
                      <span className="px-3 py-1.5 text-xs text-[#607166]">
                        {auditPage} / {Math.ceil(auditTotal / AUDIT_PAGE_SIZE)}
                      </span>
                      <button
                        disabled={
                          auditPage >= Math.ceil(auditTotal / AUDIT_PAGE_SIZE)
                        }
                        onClick={() => {
                          const p = auditPage + 1;
                          setAuditPage(p);
                          loadAuditLogs(p, auditFilter);
                        }}
                        className="px-3 py-1.5 text-xs bg-white border border-[#e2e8df] rounded-lg text-[#607166] hover:text-[#203b31] disabled:opacity-40"
                      >
                        {ko ? "다음 →" : "Next →"}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </main>

      {/* ─── Inquiries Modal ─── */}
      {selectedInquiry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setSelectedInquiry(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-2xl border border-[#e2e8df] shadow-2xl flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-[#e2e8df] flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-[#203b31] flex items-center gap-2">
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${
                      selectedInquiry.status === "resolved"
                        ? "bg-green-50 text-green-700"
                        : selectedInquiry.status === "in_progress"
                          ? "bg-[#e8f1e7] text-[#176b57]"
                          : "bg-yellow-50 text-yellow-700"
                    }`}
                  >
                    {selectedInquiry.status === "resolved"
                      ? (ko ? "답변 완료" : "Resolved")
                      : selectedInquiry.status === "in_progress"
                        ? (ko ? "처리 중" : "In Progress")
                        : (ko ? "대기 중" : "Pending")}
                  </span>
                  {ko ? "1:1 문의 상세" : "1:1 Inquiry Detail"}
                </h3>
              </div>
              <button
                onClick={() => {
                  setSelectedInquiry(null);
                  setReplyImages([]);
                  setReplyImagePreviews([]);
                }}
                className="text-[#607166] hover:text-[#203b31] text-xl"
              >
                ✕
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-6">
              <div>
                <div className="flex justify-between items-start mb-2">
                  <h4 className="text-xl font-bold text-[#203b31] leading-snug">
                    {selectedInquiry.title}
                  </h4>
                </div>
                <div className="flex gap-4 text-xs text-[#607166] mb-4 bg-[#f4f6ef] p-3 rounded-lg border border-[#e2e8df]">
                  <p>
                    <strong>{ko ? "작성자:" : "Author:"}</strong>{" "}
                    {selectedInquiry.users?.nickname ||
                      selectedInquiry.users?.name ||
                      (ko ? "알 수 없음" : "Unknown")}{" "}
                    ({selectedInquiry.user_type})
                  </p>
                  <p>
                    <strong>{ko ? "유형:" : "Type:"}</strong> {selectedInquiry.category}
                  </p>
                  <p>
                    <strong>{ko ? "날짜:" : "Date:"}</strong> {fmtDate(selectedInquiry.created_at)}
                  </p>
                </div>
                <p className="text-[#607166] text-sm whitespace-pre-wrap bg-[#eef2e9] p-4 rounded-xl leading-relaxed border border-[#e2e8df]">
                  {selectedInquiry.content}
                </p>
                {Array.isArray(selectedInquiry.image_urls) &&
                  selectedInquiry.image_urls.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {selectedInquiry.image_urls.map(
                        (url: string, idx: number) => (
                          <a
                            key={idx}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <img
                              src={url}
                              alt={
                                ko
                                  ? `첨부 이미지 ${idx + 1}`
                                  : `Attachment ${idx + 1}`
                              }
                              className="w-20 h-20 object-cover rounded-lg border border-[#e2e8df] hover:opacity-80 transition"
                            />
                          </a>
                        ),
                      )}
                    </div>
                  )}
              </div>

              <div className="border-t border-[#e2e8df] pt-6">
                <label className="flex items-center gap-2 text-sm font-bold text-[#176b57] mb-3">
                  <span className="text-lg">🧑‍💻</span>
                  {selectedInquiry.status === "resolved"
                    ? (ko ? "등록된 답변 (읽기 전용)" : "Registered Reply (Read-only)")
                    : (ko ? "관리자 답변 작성" : "Write Admin Reply")}
                </label>
                <textarea
                  value={replyContent}
                  onChange={(e) => {
                    if (selectedInquiry.status !== "resolved")
                      setReplyContent(e.target.value);
                  }}
                  readOnly={selectedInquiry.status === "resolved"}
                  placeholder={
                    selectedInquiry.status === "resolved"
                      ? (ko ? "등록된 답변이 없습니다." : "No reply registered.")
                      : (ko ? "고객에게 발송할 답변을 작성하세요. (HTML 태그 사용 가능)" : "Write the reply to be sent to the customer. (HTML tags supported)")
                  }
                  className={`w-full rounded-xl p-4 text-sm text-[#203b31] focus:outline-none min-h-[160px] ${
                    selectedInquiry.status === "resolved"
                      ? "bg-[#eef2e9] border border-[#e2e8df] cursor-default text-[#607166]"
                      : "bg-[#f4f6ef] border border-[#e2e8df] focus:ring-2 focus:ring-[#21846b]"
                  }`}
                />
                <p className="text-xs text-gray-500 mt-2 ml-1">
                  {ko
                    ? "저장하면 상태가 자동으로 '답변 완료'로 변경되고 사용자에게 바로 표시됩니다."
                    : "When saved, the status will automatically change to 'Resolved' and be immediately visible to the user."}
                </p>
                {/* 기존 등록된 답변 이미지 표시 */}
                {Array.isArray(selectedInquiry.admin_reply_images) &&
                  selectedInquiry.admin_reply_images.length > 0 && (
                    <div className="mt-3">
                      <p className="text-xs font-bold text-[#607166] mb-2">
                        {ko ? "📎 등록된 답변 이미지" : "📎 Registered Reply Images"}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedInquiry.admin_reply_images.map(
                          (url: string, idx: number) => (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <img
                                src={url}
                                alt={
                                  ko
                                    ? `답변 첨부 이미지 ${idx + 1}`
                                    : `Reply attachment ${idx + 1}`
                                }
                                className="w-20 h-20 object-cover rounded-lg border border-[#e2e8df] hover:opacity-80 transition"
                              />
                            </a>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                {/* 답변 이미지 첨부 */}
                <div className="mt-4">
                  <p className="text-xs font-bold text-[#607166] mb-2">
                    {ko ? "📎 답변 이미지 첨부" : "📎 Attach Reply Images"}{" "}
                    <span className="font-normal text-gray-500">
                      {ko ? "(선택, 최대 5장)" : "(optional, max 5)"}
                    </span>
                  </p>
                  {replyImagePreviews.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {replyImagePreviews.map((src, idx) => (
                        <div
                          key={idx}
                          className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#e2e8df]"
                        >
                          <img
                            src={src}
                            alt={
                              ko
                                ? `답변 첨부 이미지 ${idx + 1}`
                                : `Reply attachment ${idx + 1}`
                            }
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveReplyImage(idx)}
                            className="absolute top-0.5 right-0.5 bg-black/60 text-[#203b31] rounded-full w-4 h-4 flex items-center justify-center text-xs font-bold hover:bg-black/80"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {replyImages.length < 5 && (
                    <>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        id="reply-image-input"
                        onChange={handleReplyImageSelect}
                        className="hidden"
                      />
                      <label
                        htmlFor="reply-image-input"
                        className="inline-flex items-center gap-1.5 px-3 py-2 border border-dashed border-[#e2e8df] rounded-lg text-xs text-[#607166] font-medium hover:border-[#21846b] hover:text-[#176b57] cursor-pointer transition"
                      >
                        {ko ? "🖼️ 이미지 추가" : "🖼️ Add Image"} (
                        {replyImages.length}/5)
                      </label>
                    </>
                  )}
                </div>
              </div>
            </div>
            <div className="p-5 border-t border-[#e2e8df] flex justify-between items-center bg-white rounded-b-2xl">
              {/* 왼쪽: 상태 전환 버튼 */}
              <div className="flex gap-2">
                {selectedInquiry.status !== "pending" && (
                  <button
                    onClick={() =>
                      handleUpdateInquiryStatus(selectedInquiry.id, "pending")
                    }
                    disabled={inquiryStatusUpdating}
                    className="px-3 py-2 text-xs bg-yellow-50 border border-yellow-200 text-yellow-700 hover:bg-yellow-50 disabled:opacity-40 font-bold rounded-lg transition"
                  >
                    {ko ? "대기 중으로 변경" : "Set to Pending"}
                  </button>
                )}
                {selectedInquiry.status !== "in_progress" && (
                  <button
                    onClick={() =>
                      handleUpdateInquiryStatus(
                        selectedInquiry.id,
                        "in_progress",
                      )
                    }
                    disabled={inquiryStatusUpdating}
                    className="px-3 py-2 text-xs bg-[#e8f1e7] border border-[#124c40]/50 text-[#176b57] hover:bg-[#e8f1e7] disabled:opacity-40 font-bold rounded-lg transition"
                  >
                    {ko ? "처리 중으로 변경" : "Set to In Progress"}
                  </button>
                )}
                {selectedInquiry.status !== "resolved" && (
                  <button
                    onClick={() =>
                      handleUpdateInquiryStatus(selectedInquiry.id, "resolved")
                    }
                    disabled={inquiryStatusUpdating}
                    className="px-3 py-2 text-xs bg-green-50 border border-green-200 text-green-700 hover:bg-green-50 disabled:opacity-40 font-bold rounded-lg transition"
                  >
                    {ko ? "답변 완료로 변경" : "Set to Resolved"}
                  </button>
                )}
              </div>
              {/* 오른쪽: 닫기 + 저장 버튼 */}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setSelectedInquiry(null);
                    setReplyImages([]);
                    setReplyImagePreviews([]);
                  }}
                  className="px-5 py-2.5 border border-[#e2e8df] text-[#607166] hover:bg-[#eef2e9] font-bold rounded-lg transition text-sm"
                >
                  {ko ? "닫기" : "Close"}
                </button>
                {selectedInquiry.status !== "resolved" && (
                  <button
                    onClick={handleSaveInquiryReply}
                    disabled={replySaving || !replyContent.trim()}
                    className="px-5 py-2.5 bg-[#176b57] hover:bg-[#124c40] disabled:bg-[#153f35] disabled:text-[#176b57] disabled:cursor-not-allowed text-white font-bold rounded-lg transition text-sm flex items-center gap-2"
                  >
                    {replySaving
                      ? ko
                        ? "저장 중..."
                        : "Saving..."
                      : ko
                        ? "저장 및 답변 완료 처리"
                        : "Save & Mark Resolved"}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Cash Modal ─── */}
      {cashModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md border border-[#e2e8df] shadow-2xl">
            <div className="p-5 border-b border-[#e2e8df]">
              <h3 className="text-lg font-bold">
                {cashModal.type === "charge"
                  ? (ko ? "💎 캐시 충전" : "💎 Credits Top-up")
                  : (ko ? "🔥 캐시 환불/차감" : "🔥 Credits Refund/Deduct")}
              </h3>
              <p className="text-sm text-[#607166] mt-1">
                {ko ? "대상:" : "Target:"}{" "}
                <span className="text-[#203b31] font-semibold">
                  {cashModal.pro.nickname ||
                    cashModal.pro.name ||
                    cashModal.pro.pro_id.slice(0, 12)}
                </span>
              </p>
              <p className="text-sm text-[#607166]">
                {ko ? "보유 캐시:" : "Available Credits:"}{" "}
                <span className="text-[#176b57] font-bold">
                  {fmtNum(cashModal.pro.current_cash)}
                </span>
              </p>
            </div>
            <div className="p-5 space-y-3">
              {/* [보너스 캐시 확장] 캐시 유형 선택 라디오 */}
              <div>
                <label className="text-xs text-[#607166] font-bold mb-2 block">
                  {ko ? "캐시 유형" : "Credit Type"}
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCashType("REAL")}
                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition border ${cashType === "REAL" ? "bg-[#e2efdf] text-[#176b57] border-[#21846b]" : "bg-[#eef2e9] text-[#607166] border-[#e2e8df] hover:border-gray-500"}`}
                  >
                    {ko ? "💎 실제 캐시" : "💎 Real Credits"}
                  </button>
                  <button
                    onClick={() => setCashType("BONUS")}
                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition border ${cashType === "BONUS" ? "bg-green-600/20 text-green-700 border-green-500" : "bg-[#eef2e9] text-[#607166] border-[#e2e8df] hover:border-gray-500"}`}
                  >
                    {ko ? "🎁 보너스 캐시" : "🎁 Bonus Credits"}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs text-[#607166] font-bold mb-1 block">
                  {cashModal.type === "charge"
                    ? ko
                      ? "충전"
                      : "Top-up"
                    : ko
                      ? "환불/차감"
                      : "Refund/Deduct"}{" "}
                  {ko ? "금액" : "Amount"}
                </label>
                <input
                  type="number"
                  value={cashAmount}
                  onChange={(e) => setCashAmount(e.target.value)}
                  placeholder={ko ? "금액 입력" : "Enter amount"}
                  className="w-full bg-[#eef2e9] border border-[#e2e8df] rounded-lg px-3 py-2.5 text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs text-[#607166] font-bold mb-1 block">
                  {ko ? "사유 (원장 기록)" : "Reason (ledger record)"}
                </label>
                <input
                  type="text"
                  value={cashDesc}
                  onChange={(e) => setCashDesc(e.target.value)}
                  placeholder={
                    cashType === "BONUS"
                      ? (ko ? "예: 이벤트 보너스 지급" : "e.g., Event bonus payout")
                      : (ko ? "예: 고객 서비스 보상" : "e.g., Customer service compensation")
                  }
                  className="w-full bg-[#eef2e9] border border-[#e2e8df] rounded-lg px-3 py-2.5 text-[#203b31] focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                />
              </div>
              {cashAmount && Number(cashAmount) > 0 && (
                <div className="bg-[#f4f6ef] rounded-lg p-3 text-sm space-y-1">
                  <div className="flex justify-between text-[#607166]">
                    <span>
                      {cashType === "BONUS"
                        ? ko
                          ? "보너스 캐시"
                          : "Bonus Credits"
                        : ko
                          ? "실제 캐시"
                          : "Real Credits"}
                    </span>
                    <span>
                      {fmtNum(
                        cashType === "BONUS"
                          ? cashModal.pro.bonus_cash || 0
                          : cashModal.pro.current_cash,
                      )}
                    </span>
                  </div>
                  <div
                    className={`flex justify-between font-bold ${cashModal.type === "charge" ? "text-[#176b57]" : "text-red-700"}`}
                  >
                    <span>{cashModal.type === "charge" ? "+" : "-"}</span>
                    <span>{fmtNum(Number(cashAmount))}</span>
                  </div>
                  <div className="border-t border-[#e2e8df] pt-1 flex justify-between text-[#203b31] font-bold">
                    <span>{ko ? "처리 후" : "After"}</span>
                    <span>
                      {fmtNum(
                        (cashType === "BONUS"
                          ? cashModal.pro.bonus_cash || 0
                          : cashModal.pro.current_cash) +
                          (cashModal.type === "charge"
                            ? Number(cashAmount)
                            : -Number(cashAmount)),
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>
            <div className="p-5 border-t border-[#e2e8df] flex gap-2">
              <button
                onClick={() => setCashModal(null)}
                className="flex-1 py-2.5 rounded-lg bg-[#eef2e9] hover:bg-[#e1e8dc] text-[#203b31] font-bold text-sm"
              >
                {ko ? "취소" : "Cancel"}
              </button>
              <button
                onClick={handleCashAction}
                disabled={cashProcessing}
                className={`flex-1 py-2.5 rounded-lg font-bold text-sm disabled:opacity-50 ${cashModal.type === "charge" ? "bg-[#176b57] hover:bg-[#124c40] text-white" : "bg-red-600 hover:bg-red-700 text-white"}`}
              >
                {cashProcessing
                  ? ko
                    ? "처리 중..."
                    : "Processing..."
                  : cashModal.type === "charge"
                    ? ko
                      ? "충전 확인"
                      : "Confirm Top-up"
                    : ko
                      ? "환불 확인"
                      : "Confirm Refund"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Pro Drill-down Modal ─── */}
      {drilldown && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setDrilldown(null)}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-3xl border border-[#e2e8df] shadow-2xl max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-[#e2e8df] flex justify-between items-start">
              <div>
                <h3 className="text-lg font-bold">
                  🔍 {drilldown.proName}{" "}
                  {ko ? "캐시 내역" : "Credit History"}
                </h3>
                <p className="text-xs text-[#607166] mt-1">
                  {drilldown.proEmail}
                  {drilldown.proPhone ? ` · ${drilldown.proPhone}` : ""}
                </p>
              </div>
              <button
                onClick={() => setDrilldown(null)}
                className="text-[#607166] hover:text-[#203b31] text-xl leading-none"
              >
                ✕
              </button>
            </div>
            {drilldown.loading ? (
              <div className="p-12 text-center text-gray-500">{ko ? "불러오는 중..." : "Loading..."}</div>
            ) : (
              <>
                {/* Drill-down stats */}
                {(() => {
                  const txs = drilldown.txs;
                  const sumByType = (types: string[]) =>
                    txs
                      .filter((t) => types.includes(t.tx_type))
                      .reduce((s, t) => s + Number(t.amount), 0);
                  const stats = [
                    {
                      l: ko ? "합계" : "Total",
                      v: txs.reduce((s, t) => s + Number(t.amount), 0),
                      c: "text-[#203b31]",
                    },
                    {
                      l: ko ? "견적 차감" : "Credits Used",
                      v: sumByType(["DEDUCT_QUOTE"]),
                      c: "text-red-700",
                    },
                    {
                      l: ko ? "충전" : "Top-up",
                      v: sumByType(["CHARGE", "ADMIN_CHARGE", "BONUS"]),
                      c: "text-[#176b57]",
                    },
                    {
                      l: ko ? "환불" : "Refund",
                      v: sumByType(["REFUND", "ADMIN_REFUND"]),
                      c: "text-orange-700",
                    },
                  ];
                  return (
                    <div className="grid grid-cols-4 gap-2 p-4 border-b border-[#e2e8df]">
                      {stats.map((s, i) => (
                        <div
                          key={i}
                          className="bg-[#f4f6ef] rounded-lg p-3 text-center"
                        >
                          <p className="text-gray-500 text-xs font-bold uppercase">
                            {s.l}
                          </p>
                          <p className={`text-lg font-black ${s.c}`}>
                            {s.v >= 0 ? "+" : ""}
                            {fmtNum(Math.abs(s.v))}
                          </p>
                        </div>
                      ))}
                    </div>
                  );
                })()}
                {/* Drill-down filter tabs */}
                <div className="flex gap-1 p-3 border-b border-[#e2e8df]">
                  {(
                    [
                      ["all", ko ? "전체" : "All"],
                      ["DEDUCT_QUOTE", ko ? "견적 차감" : "Credits Used"],
                      ["CHARGE", ko ? "충전" : "Top-up"],
                      ["REFUND", ko ? "환불" : "Refund"],
                    ] as [
                      "all" | "DEDUCT_QUOTE" | "CHARGE" | "REFUND",
                      string,
                    ][]
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      onClick={() => setDrilldownFilter(k)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${drilldownFilter === k ? "bg-[#176b57] text-white" : "text-[#607166] hover:bg-[#eef2e9]"}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {/* Drill-down table */}
                <div className="overflow-auto flex-1">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase sticky top-0 bg-white">
                        <th className="p-2.5 text-left">{ko ? "시간" : "Time"}</th>
                        <th className="p-2.5 text-left">{ko ? "유형" : "Type"}</th>
                        <th className="p-2.5 text-right">{ko ? "금액" : "Amount"}</th>
                        <th className="p-2.5 text-right">{ko ? "잔액" : "Balance"}</th>
                        <th className="p-2.5 text-left">{ko ? "설명" : "Description"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {drilldown.txs
                        .filter((tx) => {
                          if (drilldownFilter === "all") return true;
                          if (drilldownFilter === "CHARGE")
                            return ["CHARGE", "ADMIN_CHARGE", "BONUS"].includes(
                              tx.tx_type,
                            );
                          if (drilldownFilter === "REFUND")
                            return ["REFUND", "ADMIN_REFUND"].includes(
                              tx.tx_type,
                            );
                          return tx.tx_type === drilldownFilter;
                        })
                        .map((tx: any, i: number) => (
                          <tr
                            key={i}
                            className="border-b border-[#e2e8df] hover:bg-[#eef2e9]"
                          >
                            <td className="p-2.5 text-[#607166] text-xs whitespace-nowrap">
                              {fmtDate(tx.created_at)}
                            </td>
                            <td className="p-2.5">
                              <span
                                className={`text-xs font-bold px-2 py-0.5 rounded-full ${tx.amount > 0 ? "bg-[#e8f1e7] text-[#176b57]" : "bg-red-50 text-red-700"}`}
                              >
                                {txLabel(tx.tx_type)}
                              </span>
                            </td>
                            <td
                              className={`p-2.5 text-right font-bold ${tx.amount > 0 ? "text-[#176b57]" : "text-red-700"}`}
                            >
                              {tx.amount > 0 ? "+" : ""}
                              {fmtNum(Math.abs(Number(tx.amount)))}
                            </td>
                            <td className="p-2.5 text-right text-[#607166] text-xs">
                              {fmtNum(Number(tx.balance_snapshot))}
                            </td>
                            <td className="p-2.5 text-gray-500 text-xs">
                              {txDesc(tx.tx_type, tx.description)}
                            </td>
                          </tr>
                        ))}
                      {drilldown.txs.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="p-6 text-center text-gray-500"
                          >
                            {ko ? "거래 내역이 없습니다." : "No transactions"}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {/* ─── Modals Add ─── */}
      {isChatOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#f4f6ef] border border-[#e2e8df] rounded-2xl w-full max-w-lg shadow-2xl flex flex-col max-h-[80vh]">
            <div className="p-4 border-b border-[#e2e8df] flex justify-between items-center">
              <h2 className="text-lg font-bold text-[#203b31]">
                {ko ? "💬 채팅 기록 (읽기 전용)" : "💬 Chat Log (ReadOnly)"}
              </h2>
              <button
                onClick={() => setIsChatOpen(false)}
                className="text-[#607166] hover:text-[#203b31]"
              >
                ✕
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 flex flex-col-reverse gap-3">
              {chatLogs.map((msg: any) => {
                const isCustomer =
                  msg.sender_id === selectedRequest.customer_id;
                return (
                  <div
                    key={msg.message_id}
                    className={`flex flex-col ${isCustomer ? "items-end" : "items-start"}`}
                  >
                    <span className="text-xs text-gray-500 mb-0.5 px-1">
                      {isCustomer
                        ? ko
                          ? "고객"
                          : "Customer"
                        : ko
                          ? "고수"
                          : "Pro"}
                    </span>
                    <div
                      className={`px-3 py-2 rounded-2xl max-w-[80%] text-sm ${isCustomer ? "bg-[#176b57] text-white rounded-br-none" : "bg-white text-[#253d32] border border-[#e2e8df] rounded-bl-none"}`}
                    >
                      {msg.content}
                    </div>
                    <span className="text-[9px] text-gray-600 mt-0.5 px-1">
                      {fmtDate(msg.created_at)}
                    </span>
                  </div>
                );
              })}
              {chatLogs.length === 0 && (
                <p className="text-center text-gray-500 my-10">
                  {ko ? "채팅 기록이 없습니다." : "No chat history."}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {suspendModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#f4f6ef] border border-red-200 rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden shadow-red-900/20">
            <div className="bg-red-950/40 p-5 border-b border-red-200">
              <h2 className="text-red-700 font-bold text-lg mb-1">
                {ko
                  ? "계정 정지 사유 입력 (감사 로그)"
                  : "Enter Account Suspension Reason (Audit Log)"}
              </h2>
              <p className="text-xs text-red-700 leading-relaxed">
                {ko
                  ? "입력한 사유는 데이터베이스 감사 로그(suspension_reason)에 영구 저장됩니다."
                  : "The reason entered will be permanently stored in the database audit log (suspension_reason)."}
              </p>
            </div>
            <div className="p-5">
              <div className="mb-4">
                <label className="block text-xs font-bold text-[#607166] mb-2">
                  {ko
                    ? "CS 제재 사유 (최소 5자)"
                    : "CS Sanction Reason (min. 5 characters)"}
                </label>
                <textarea
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  className="w-full bg-gray-950 border border-[#e2e8df] rounded-xl px-4 py-3 text-sm text-[#203b31] focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition resize-none placeholder-gray-600"
                  placeholder={ko ? "예: 허위 견적 및 욕설로 인한 영구 정지" : "e.g., Permanent suspension due to fraudulent quotes and verbal abuse"}
                  rows={3}
                />
              </div>
              <div className="flex gap-2 justify-end mt-6">
                <button
                  onClick={() => {
                    setSuspendModal(null);
                    setSuspendReason("");
                  }}
                  className="px-5 py-2.5 rounded-lg text-sm font-bold text-[#607166] hover:text-[#203b31] transition"
                >
                  {ko ? "취소" : "Cancel"}
                </button>
                <button
                  onClick={handleSuspendUserWithReason}
                  className={`px-5 py-2.5 rounded-lg text-sm font-bold transition ${suspendReason.length >= 5 ? "bg-red-600 hover:bg-red-500 text-white" : "bg-red-50 text-red-500/50 cursor-not-allowed"}`}
                >
                  {ko ? "정지 실행" : "Execute Suspension"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── CS 채팅 팝업 모달 ── */}
      {csChatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div
            className="bg-[#f4f6ef] border border-[#e2e8df] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col"
            style={{ maxHeight: "80vh" }}
          >
            {/* 헤더 */}
            <div className="p-4 border-b border-[#e2e8df] flex justify-between items-center flex-shrink-0">
              <div>
                <h2 className="text-base font-bold text-[#203b31]">
                  {ko ? "💬 채팅 내역" : "💬 Chat History"}
                </h2>
                <p className="text-xs text-[#607166] mt-0.5">
                  👤 {csChatModal.customerName} &nbsp;↔&nbsp; 🔧{" "}
                  {csChatModal.proName}
                </p>
              </div>
              <button
                onClick={() => {
                  setCsChatModal(null);
                  setCsChatMessages([]);
                  setCsChatRoomId(undefined);
                  setCsChatOffset(0);
                  setCsChatHasMore(false);
                }}
                className="text-[#607166] hover:text-[#203b31] text-xl flex-shrink-0"
              >
                ✕
              </button>
            </div>

            {/* 본문 */}
            <div className="overflow-y-auto flex-1 p-4 space-y-2">
              {csChatRoomId === undefined && csChatLoading ? (
                <div className="text-center text-gray-500 py-10 text-xs">
                  {ko ? "불러오는 중..." : "Loading..."}
                </div>
              ) : csChatRoomId === null ? (
                <p className="text-center text-gray-600 py-10 text-xs bg-white border border-[#e2e8df] rounded-xl border-dashed">
                  {ko ? "채팅방이 아직 없습니다." : "No chat room yet."}
                </p>
              ) : (
                <>
                  {/* 이전 대화 더 보기 (상단) */}
                  {csChatHasMore && (
                    <div className="text-center mb-2">
                      <button
                        onClick={loadCsChatMore}
                        disabled={csChatLoading}
                        className="text-xs text-[#176b57] hover:text-[#176b57] bg-white border border-[#e2e8df] px-3 py-1.5 rounded-lg transition disabled:opacity-50"
                      >
                        {csChatLoading
                          ? ko
                            ? "불러오는 중..."
                            : "Loading..."
                          : ko
                            ? "이전 메시지 더 보기"
                            : "Load earlier messages"}
                      </button>
                    </div>
                  )}
                  {/* 메시지 목록 */}
                  {csChatMessages.length === 0 && !csChatLoading ? (
                    <p className="text-center text-gray-600 py-6 text-xs">
                      {ko ? "채팅 기록이 없습니다." : "No chat history."}
                    </p>
                  ) : (
                    [...csChatMessages].reverse().map((msg: any) => {
                      const senderName =
                        (msg.sender as any)?.nickname ||
                        (msg.sender as any)?.name ||
                        msg.sender_id?.slice(0, 8) + "...";
                      const isCustomer =
                        msg.sender_id === csChatModal.customerId;
                      return (
                        <div
                          key={msg.message_id}
                          className={`flex flex-col ${isCustomer ? "items-start" : "items-end"}`}
                        >
                          <span className="text-xs text-gray-500 mb-0.5">
                            {isCustomer
                              ? ko
                                ? "👤 고객"
                                : "👤 Customer"
                              : ko
                                ? "🔧 고수"
                                : "🔧 Pro"}{" "}
                            ·{" "}
                            {senderName} · {fmtDate(msg.created_at)}
                          </span>
                          <div
                            className={`max-w-[80%] px-3 py-2 rounded-xl text-xs leading-relaxed break-words ${isCustomer ? "bg-[#eef2e9] text-[#253d32]" : "bg-[#e8f1e7] text-[#176b57]"}`}
                          >
                            {msg.content}
                          </div>
                        </div>
                      );
                    })
                  )}
                  {csChatLoading && csChatMessages.length > 0 && (
                    <div className="text-center text-gray-600 text-xs py-2">
                      {ko ? "불러오는 중..." : "Loading..."}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── CS 고수 상세 팝업 모달 ── */}
      {proDetailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-[#f4f6ef] border border-[#e2e8df] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            {/* 헤더 */}
            <div className="p-5 border-b border-[#e2e8df] flex justify-between items-center">
              <h2 className="text-lg font-bold text-[#203b31]">
                {ko ? "👤 고수 상세" : "👤 Pro Details"}
              </h2>
              <button
                onClick={() => {
                  setProDetailModal(null);
                  setProDetailData(null);
                }}
                className="text-[#607166] hover:text-[#203b31] text-xl"
              >
                ✕
              </button>
            </div>

            {/* 탭 네비게이션 */}
            {!proDetailLoading && proDetailData && (
              <div className="flex gap-0 bg-[#f4f6ef] border-b border-[#e2e8df]">
                {(["info", "ledger", "quotes", "reviews"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() =>
                      handleProDetailTabChange(t, proDetailModal.proId)
                    }
                    className={`flex-1 py-2.5 text-xs font-semibold border-b-2 transition ${proDetailTab === t ? "border-[#6aaa8f] text-[#203b31] bg-white" : "border-transparent text-gray-500 hover:text-[#607166]"}`}
                  >
                    {
                      {
                        info: ko ? "기본 정보" : "Info",
                        ledger: ko ? "캐시 내역" : "Credit History",
                        quotes: ko ? "견적" : "Quotes",
                        reviews: ko ? "리뷰" : "Reviews",
                      }[t]
                    }
                  </button>
                ))}
              </div>
            )}

            {proDetailLoading ? (
              <div className="p-10 text-center text-[#607166]">{ko ? "불러오는 중..." : "Loading..."}</div>
            ) : proDetailData ? (
              <div className="overflow-y-auto max-h-[65vh]">
                {/* ── 기본정보 탭 ── */}
                {proDetailTab === "info" && (
                  <div className="p-5 space-y-4">
                    {/* 프로필 헤더 */}
                    <div className="flex items-center gap-4 bg-white p-4 rounded-xl border border-[#e2e8df]">
                      <div className="w-14 h-14 rounded-full bg-[#eef2e9] overflow-hidden flex items-center justify-center flex-shrink-0">
                        {proDetailData.avatar_url ? (
                          <img
                            src={proDetailData.avatar_url}
                            alt={ko ? "프로필" : "Profile"}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-2xl text-[#607166]">👤</span>
                        )}
                      </div>
                      <div>
                        <p className="text-[#203b31] font-bold text-lg">
                          {proDetailData.nickname || proDetailData.name || "-"}
                        </p>
                        <p className="text-[#607166] text-xs mt-0.5">
                          {ko ? "고수" : "PRO"} · {proDetailData.status || "ACTIVE"}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-yellow-700 text-xs">
                            ⭐{" "}
                            {Number(proDetailData.average_rating || 0).toFixed(
                              1,
                            )}
                          </span>
                          <span className="text-gray-500 text-xs">
                            ({ko ? "리뷰 " : ""}
                            {proDetailData.review_count || 0}
                            {ko ? "개" : " reviews"})
                          </span>
                        </div>
                      </div>
                      <div className="ml-auto text-right">
                        <p className="text-[#176b57] font-bold">
                          {fmtNum(proDetailData.current_cash || 0)}
                        </p>
                        {(proDetailData.bonus_cash || 0) > 0 && (
                          <p className="text-green-700 text-xs">
                            +🎁{fmtNum(proDetailData.bonus_cash)}
                          </p>
                        )}
                        <p className="text-gray-500 text-xs mt-1">
                          {ko ? "캐시 잔액" : "Credit Balance"}
                        </p>
                      </div>
                    </div>

                    {/* 연락처 정보 */}
                    <div className="bg-white p-4 rounded-xl border border-[#e2e8df] space-y-2">
                      <h3 className="text-xs font-bold text-[#607166] mb-3">
                        {ko ? "📞 연락처" : "📞 Contact"}
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-gray-500">{ko ? "이메일" : "Email"}</p>
                          <p className="text-sm text-[#203b31] font-mono">
                            {proDetailData.email || "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">{ko ? "전화번호" : "Phone"}</p>
                          <p className="text-sm text-[#203b31] font-mono">
                            {proDetailData.phone || "-"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 기본 정보 */}
                    <div className="bg-white p-4 rounded-xl border border-[#e2e8df]">
                      <h3 className="text-xs font-bold text-[#607166] mb-3">
                        {ko ? "📋 기본 정보" : "📋 Basic Info"}
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-gray-500">{ko ? "이름" : "Name"}</p>
                          <p className="text-sm text-[#203b31]">
                            {proDetailData.name || "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">{ko ? "활동명" : "Nickname"}</p>
                          <p className="text-sm text-[#203b31]">
                            {proDetailData.nickname || "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">{ko ? "가입일" : "Joined"}</p>
                          <p className="text-sm text-[#203b31]">
                            {proDetailData.created_at
                              ? fmtDate(proDetailData.created_at)
                              : "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">{ko ? "인증 상태" : "Verification"}</p>
                          <p
                            className={`text-sm font-bold ${proDetailData.is_phone_verified ? "text-green-700" : "text-gray-500"}`}
                          >
                            {proDetailData.is_phone_verified
                              ? (ko ? "✅ 인증됨" : "✅ Verified")
                              : (ko ? "미인증" : "Unverified")}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">{ko ? "지역" : "Region"}</p>
                          <p className="text-sm text-[#203b31]">
                            {proDetailData.region || "-"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Facebook</p>
                          <p className="text-sm text-[#203b31] truncate">
                            {proDetailData.facebook_url || "-"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* 제공 서비스 */}
                    {proDetailData.services?.length > 0 && (
                      <div className="bg-white p-4 rounded-xl border border-[#e2e8df]">
                        <h3 className="text-xs font-bold text-[#607166] mb-3">
                          {ko ? "🛠 제공 서비스" : "🛠 Services Offered"}
                        </h3>
                        <div className="flex flex-wrap gap-2">
                          {proDetailData.services.map(
                            (s: string, i: number) => (
                              <span
                                key={i}
                                className="text-xs bg-[#e8f1e7] text-[#176b57] border border-[#153f35]/50 px-2 py-1 rounded-lg"
                              >
                                {s}
                              </span>
                            ),
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ── 캐시내역 탭 ── */}
                {proDetailTab === "ledger" && (
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-[#e2e8df]">
                      <span className="text-xs text-[#607166]">
                        {ko ? "캐시 잔액" : "Credit Balance"}
                      </span>
                      <span className="text-[#176b57] font-bold">
                        {fmtNum(proDetailData.current_cash || 0)}
                        {(proDetailData.bonus_cash || 0) > 0 && (
                          <span className="text-green-700 text-xs ml-2">
                            +🎁{fmtNum(proDetailData.bonus_cash)}
                          </span>
                        )}
                      </span>
                    </div>
                    {proDetailTabData.ledger == null ? (
                      <div className="py-8 text-center text-gray-500 text-sm">
                        {ko ? "불러오는 중..." : "Loading..."}
                      </div>
                    ) : (proDetailTabData.ledger || []).length === 0 ? (
                      <div className="py-8 text-center text-gray-600 text-sm">
                        {ko ? "캐시 내역이 없습니다." : "No credit history."}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {(proDetailTabData.ledger || []).map(
                          (row: any, i: number) => (
                            <div
                              key={i}
                              className="flex items-center justify-between bg-white px-3 py-2.5 rounded-lg border border-[#e2e8df]"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="text-xs text-[#203b31] font-medium">
                                  {txLabel(row.tx_type)}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                  {txDesc(row.tx_type, row.description)}
                                </p>
                                <p className="text-xs text-gray-600 mt-0.5">
                                  {fmtDate(row.created_at)}
                                </p>
                              </div>
                              <div className="text-right ml-3 flex-shrink-0">
                                <p
                                  className={`text-sm font-bold ${row.amount >= 0 ? "text-green-700" : "text-red-700"}`}
                                >
                                  {row.amount >= 0 ? "+" : ""}
                                  {fmtNum(Math.abs(row.amount))}
                                </p>
                                {row.balance_snapshot != null && (
                                  <p className="text-xs text-gray-500">
                                    {ko ? "잔액" : "Bal."} {fmtNum(row.balance_snapshot)}
                                  </p>
                                )}
                              </div>
                            </div>
                          ),
                        )}
                        {proDetailLedgerHasMore && (
                          <button
                            onClick={() =>
                              handleProDetailLedgerMore(proDetailModal!.proId)
                            }
                            disabled={proDetailTabLoading}
                            className="w-full py-2 text-xs text-[#607166] hover:text-[#203b31] bg-white hover:bg-[#eef2e9] border border-[#e2e8df] rounded-lg transition disabled:opacity-50"
                          >
                            {proDetailTabLoading
                              ? ko
                                ? "불러오는 중..."
                                : "Loading..."
                              : ko
                                ? "더 보기"
                                : "Load more"}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* ── 견적 탭 ── */}
                {proDetailTab === "quotes" && (
                  <div className="p-5 space-y-3">
                    {proDetailTabLoading ? (
                      <div className="py-8 text-center text-gray-500 text-sm">
                        {ko ? "불러오는 중..." : "Loading..."}
                      </div>
                    ) : (proDetailTabData.quotes || []).length === 0 ? (
                      <div className="py-8 text-center text-gray-600 text-sm">
                        {ko ? "보낸 견적이 없습니다." : "No quotes sent."}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {(proDetailTabData.quotes || []).map(
                          (q: any, i: number) => (
                            <div
                              key={i}
                              className="bg-white px-3 py-2.5 rounded-lg border border-[#e2e8df]"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span
                                  className={`text-xs px-1.5 py-0.5 rounded font-medium ${statusColor(q.status)}`}
                                >
                                  {statusLabel(q.status)}
                                </span>
                                <span className="text-[#176b57] font-bold text-sm">
                                  {fmtNum(q.price || 0)}
                                </span>
                              </div>
                              <p className="text-xs text-gray-500 truncate">
                                {q.description || "-"}
                              </p>
                              <p className="text-xs text-gray-600 mt-0.5">
                                {fmtDate(q.created_at)}
                              </p>
                            </div>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* ── 리뷰 탭 ── */}
                {proDetailTab === "reviews" && (
                  <div className="p-5 space-y-3">
                    <div className="flex items-center gap-2 bg-white p-3 rounded-xl border border-[#e2e8df]">
                      <span className="text-yellow-700 font-bold">
                        ⭐{" "}
                        {Number(proDetailData.average_rating || 0).toFixed(1)}
                      </span>
                      <span className="text-[#607166] text-xs">
                        ({ko ? "리뷰 " : ""}
                        {proDetailData.review_count || 0}
                        {ko ? "개" : " reviews"})
                      </span>
                    </div>
                    {proDetailTabLoading ? (
                      <div className="py-8 text-center text-gray-500 text-sm">
                        {ko ? "불러오는 중..." : "Loading..."}
                      </div>
                    ) : (proDetailTabData.reviews || []).length === 0 ? (
                      <div className="py-8 text-center text-gray-600 text-sm">
                        {ko ? "받은 리뷰가 없습니다." : "No reviews received."}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {(proDetailTabData.reviews || []).map(
                          (rv: any, i: number) => (
                            <div
                              key={i}
                              className="bg-white px-3 py-2.5 rounded-lg border border-[#e2e8df]"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-yellow-700 text-xs font-bold">
                                  {"⭐".repeat(Math.min(rv.rating || 0, 5))}{" "}
                                  {rv.rating}/5
                                </span>
                                <span className="text-xs text-gray-600">
                                  {fmtDate(rv.created_at)}
                                </span>
                              </div>
                              <p className="text-xs text-[#607166]">
                                {rv.comment || "-"}
                              </p>
                            </div>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="p-10 text-center text-gray-500">
                {ko ? "데이터를 불러올 수 없습니다." : "Unable to load data."}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── 커스텀 모달 (관리자 승급/회수 알림) ─── */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4 flex flex-col items-center gap-4">
            {modal.type === "success" && (
              <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center">
                <span className="text-green-700 text-3xl">✓</span>
              </div>
            )}
            {modal.type === "error" && (
              <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
                <span className="text-red-700 text-3xl">✕</span>
              </div>
            )}
            {modal.type === "confirm" && (
              <div className="w-16 h-16 rounded-full bg-orange-500/20 flex items-center justify-center">
                <span className="text-orange-700 text-3xl">⚠</span>
              </div>
            )}
            <h3 className="text-[#203b31] text-xl font-bold text-center">
              {modal.title}
            </h3>
            <p className="text-[#607166] text-sm text-center leading-relaxed whitespace-pre-line">
              {modal.message}
            </p>
            {modal.type === "confirm" ? (
              <div className="flex gap-3 w-full mt-2">
                <button
                  onClick={() => setModal(null)}
                  className="flex-1 py-3 rounded-xl bg-[#eef2e9] text-[#607166] font-medium hover:bg-[#e1e8dc] transition"
                >
                  {ko ? "취소" : "Cancel"}
                </button>
                <button
                  onClick={() => {
                    modal.onConfirm?.();
                    setModal(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-red-600 text-white font-bold hover:bg-red-500 transition"
                >
                  {ko ? "확인" : "Confirm"}
                </button>
              </div>
            ) : (
              <button
                onClick={() => setModal(null)}
                className="w-full py-3 rounded-xl bg-[#176b57] text-white font-bold hover:bg-[#21846b] transition mt-2"
              >
                {ko ? "확인" : "OK"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ─── 정지 사유 입력 모달 ─── */}
      {suspendReasonModal?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4 flex flex-col gap-4">
            <div
              className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${suspendReasonModal.currentStatus === "SUSPENDED" ? "bg-green-500/20" : "bg-red-500/20"}`}
            >
              <span className="text-3xl">
                {suspendReasonModal.currentStatus === "SUSPENDED" ? "✅" : "🚫"}
              </span>
            </div>
            <h3 className="text-[#203b31] text-xl font-bold text-center">
              {suspendReasonModal.currentStatus === "SUSPENDED"
                ? (ko ? "계정 정지 해제" : "Unsuspend Account")
                : (ko ? "계정 정지" : "Suspend Account")}
            </h3>
            <p className="text-[#607166] text-sm text-center">
              {suspendReasonModal.currentStatus === "SUSPENDED"
                ? (ko ? "정지 해제 사유를 입력하세요 (최소 5자, 감사 로그에 기록됩니다)" : "Enter the reason for unsuspension (min. 5 characters, recorded in audit log)")
                : (ko ? "정지 사유를 입력하세요 (최소 5자, 감사 로그에 기록됩니다)" : "Enter the reason for suspension (min. 5 characters, recorded in audit log)")}
            </p>
            <textarea
              className="w-full bg-white text-[#203b31] rounded-xl p-3 text-sm resize-none border border-[#e2e8df] focus:border-[#21846b] focus:outline-none"
              rows={3}
              placeholder={ko ? "예: 반복적인 노쇼, 허위 정보, 사기 의심" : "e.g., Repeated no-shows, false information, suspected fraud"}
              value={suspendReasonModal.reason}
              onChange={(e) =>
                setSuspendReasonModal((prev) =>
                  prev ? { ...prev, reason: e.target.value } : null,
                )
              }
            />
            <div className="flex gap-3">
              <button
                onClick={() => setSuspendReasonModal(null)}
                className="flex-1 py-3 rounded-xl bg-[#eef2e9] text-[#607166] font-medium hover:bg-[#e1e8dc] transition"
              >
                {ko ? "취소" : "Cancel"}
              </button>
              <button
                onClick={() => {
                  if (
                    !suspendReasonModal.reason.trim() ||
                    suspendReasonModal.reason.trim().length < 5
                  ) {
                    setModal({
                      type: "error",
                      title: (ko ? "입력 오류" : "Input Error"),
                      message:
                        ko
                          ? "5자 이상의 사유를 입력해 주세요."
                          : "Please enter a reason of at least 5 characters.",
                    });
                    return;
                  }
                  setSuspendReasonModal(null);
                  executeSuspendToggle(
                    suspendReasonModal.userId,
                    suspendReasonModal.currentStatus,
                    suspendReasonModal.isPro,
                    suspendReasonModal.reason.trim(),
                  );
                }}
                className="flex-1 py-3 rounded-xl bg-red-600 text-white font-bold hover:bg-red-500 transition"
              >
                {suspendReasonModal.currentStatus === "SUSPENDED"
                  ? (ko ? "정지 해제 확인" : "Confirm Unsuspend")
                  : (ko ? "정지 확인" : "Confirm Suspend")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── 비활성 자동 로그아웃 경고 모달 ─── */}
      {showTimeoutWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm mx-4 flex flex-col gap-4 text-center">
            <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto bg-yellow-500/20">
              <span className="text-3xl">⚠️</span>
            </div>
            <h3 className="text-[#203b31] text-xl font-bold">
              {ko ? "세션이 곧 만료됩니다" : "Session Expiring Soon"}
            </h3>
            <p className="text-[#607166] text-sm">
              {ko
                ? "활동이 없어 30초 후 자동으로 로그아웃됩니다."
                : "You will be automatically logged out in 30 seconds due to inactivity."}
            </p>
            <button
              onClick={() => setShowTimeoutWarning(false)}
              className="w-full py-3 rounded-xl bg-[#176b57] text-white font-bold hover:bg-[#21846b] transition"
            >
              {ko ? "로그인 유지" : "Stay Logged In"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen bg-white flex items-center justify-center text-[#203b31]">
          Loading...
        </div>
      }
    >
      <AdminDashboardPageContent />
    </React.Suspense>
  );
}
