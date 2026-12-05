import { supabase } from "@/lib/supabase";

/**
 * 견적 발송 과금·한도 공통 모듈
 *
 * 비용·하루 한도·무료 여부는 모두 DB(platform_settings)가 결정하고
 * `get_quote_send_status` RPC 한 번으로 내려받는다. 화면은 이 값을 표시만 한다.
 * (실제 차감·한도 검사는 `send_quote_and_deduct_cash` RPC가 서버에서 수행)
 */

export interface QuoteSendStatus {
  freeMode: boolean;
  paymentEnabled: boolean;
  /** 요청서 지정 시 견적 1건 비용, 미지정 시 null */
  cost: number | null;
  /** 0 = 무제한 */
  dailyLimit: number;
  sentToday: number;
  /** 무제한이면 null */
  remainingToday: number | null;
  resetsAt: string;
  maxQuotesPerRequest: number;
  cash: number;
  bonusCash: number;
  balance: number;
}

export type QuoteErrorCode =
  | "NOT_AUTHENTICATED"
  | "NOT_OWNER"
  | "INVALID_PRICE"
  | "SUSPENDED"
  | "PRO_NOT_FOUND"
  | "ALREADY_SENT"
  | "DAILY_LIMIT"
  | "REQUEST_NOT_FOUND"
  | "REQUEST_CLOSED"
  | "REQUEST_EXPIRED"
  | "SLOTS_FULL"
  | "INSUFFICIENT_BALANCE"
  | "UNKNOWN";

const KNOWN_CODES: readonly QuoteErrorCode[] = [
  "NOT_AUTHENTICATED",
  "NOT_OWNER",
  "INVALID_PRICE",
  "SUSPENDED",
  "PRO_NOT_FOUND",
  "ALREADY_SENT",
  "DAILY_LIMIT",
  "REQUEST_NOT_FOUND",
  "REQUEST_CLOSED",
  "REQUEST_EXPIRED",
  "SLOTS_FULL",
  "INSUFFICIENT_BALANCE",
];

/** 오류 코드 → 번역 키 (messages/*.json 의 quoteBilling.errors.*) */
export const QUOTE_ERROR_MESSAGE_KEY: Record<QuoteErrorCode, string> = {
  NOT_AUTHENTICATED: "quoteBilling.errors.notAuthenticated",
  NOT_OWNER: "quoteBilling.errors.notOwner",
  INVALID_PRICE: "quoteBilling.errors.invalidPrice",
  SUSPENDED: "quoteBilling.errors.suspended",
  PRO_NOT_FOUND: "quoteBilling.errors.proNotFound",
  ALREADY_SENT: "quoteBilling.errors.alreadySent",
  DAILY_LIMIT: "quoteBilling.errors.dailyLimit",
  REQUEST_NOT_FOUND: "quoteBilling.errors.requestNotFound",
  REQUEST_CLOSED: "quoteBilling.errors.requestClosed",
  REQUEST_EXPIRED: "quoteBilling.errors.requestExpired",
  SLOTS_FULL: "quoteBilling.errors.slotsFull",
  INSUFFICIENT_BALANCE: "quoteBilling.errors.insufficientBalance",
  UNKNOWN: "quoteBilling.errors.unknown",
};

function toNumber(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** RPC 응답(JSONB)을 검증해 타입이 보장된 객체로 변환 */
export function parseQuoteSendStatus(raw: unknown): QuoteSendStatus {
  if (!raw || typeof raw !== "object") {
    throw new Error("Invalid quote status response");
  }
  const r = raw as Record<string, unknown>;
  const dailyLimit = Math.max(0, Math.trunc(toNumber(r.daily_limit, 0)));
  const sentToday = Math.max(0, Math.trunc(toNumber(r.sent_today, 0)));
  const cash = toNumber(r.cash, 0);
  const bonusCash = toNumber(r.bonus_cash, 0);

  return {
    freeMode: r.free_mode === true,
    paymentEnabled: r.payment_enabled === true,
    cost: r.cost === null || r.cost === undefined ? null : toNumber(r.cost, 0),
    dailyLimit,
    sentToday,
    remainingToday:
      dailyLimit === 0 ? null : Math.max(0, dailyLimit - sentToday),
    resetsAt: typeof r.resets_at === "string" ? r.resets_at : "",
    maxQuotesPerRequest: Math.max(
      1,
      Math.trunc(toNumber(r.max_quotes_per_request, 5)),
    ),
    cash,
    bonusCash,
    balance: cash + bonusCash,
  };
}

export async function fetchQuoteSendStatus(
  requestId?: string,
): Promise<QuoteSendStatus> {
  const { data, error } = await supabase.rpc("get_quote_send_status", {
    p_request_id: requestId ?? null,
  });
  if (error) throw new Error(error.message);
  return parseQuoteSendStatus(data);
}

/** DB 오류 메시지의 `[CODE]` 접두어를 읽어 코드로 변환 */
export function parseQuoteErrorCode(
  message: string | undefined,
): QuoteErrorCode {
  if (!message) return "UNKNOWN";
  const match = message.match(/\[([A-Z_]+)\]/);
  if (match && (KNOWN_CODES as readonly string[]).includes(match[1])) {
    return match[1] as QuoteErrorCode;
  }
  if (message.includes("chk_price_max")) return "INVALID_PRICE";
  return "UNKNOWN";
}

/** 하루 한도에 도달했는지 */
export function isDailyLimitReached(status: QuoteSendStatus | null): boolean {
  return (
    !!status && status.remainingToday !== null && status.remainingToday <= 0
  );
}

/** 초기화 시각을 필리핀 시간 기준 "12:00 AM" 형태로 표시 */
export function formatResetTime(resetsAt: string, locale: string): string {
  const date = new Date(resetsAt);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-PH", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Manila",
  }).format(date);
}
