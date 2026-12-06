"use client";
export const runtime = "edge";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import { useTranslations } from "next-intl";
import AppIcon from "@/components/common/AppIcon";
import { fetchQuoteSendStatus, type QuoteSendStatus } from "@/lib/quoteBilling";
import { REFERRAL_PROGRAM_ENABLED } from "@/lib/features";
import QuoteQuotaBanner from "@/components/pro/QuoteQuotaBanner";

export default function ProWalletPage() {
  const t = useTranslations();
  const router = useRouter();
  const [balance, setBalance] = useState<number | null>(null);
  const [bonusBalance, setBonusBalance] = useState<number>(0);
  const [ledger, setLedger] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<"ALL" | "CHARGE" | "USAGE">(
    "ALL",
  );
  const [loading, setLoading] = useState(true);
  const [isChargeModalOpen, setIsChargeModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ id: string } | null>(null);
  const { showToast } = useToast();
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutBankName, setPayoutBankName] = useState("");
  const [payoutAccountNumber, setPayoutAccountNumber] = useState("");
  const [payoutAccountHolder, setPayoutAccountHolder] = useState("");
  const [isPayoutLoading, setIsPayoutLoading] = useState(false);
  const [payoutHistory, setPayoutHistory] = useState<any[]>([]);
  const [infoModal, setInfoModal] = useState<{
    title: string;
    message: string;
    icon: string;
  } | null>(null);
  const [chargeAmountPending, setChargeAmountPending] = useState<number | null>(
    null,
  );
  // 무료 운영 여부·결제(충전) 노출 여부·오늘 남은 견적 (서버 설정 기준)
  const [quoteStatus, setQuoteStatus] = useState<QuoteSendStatus | null>(null);
  const paymentEnabled = quoteStatus?.paymentEnabled === true;

  useEffect(() => {
    const fetchWalletData = async () => {
      const { data: authData } = await supabase.auth.getUser();
      const sessionUser = authData?.user;

      if (!sessionUser) {
        setErrorMsg(t("wallet.loginRequired"));
        setLoading(false);
        return;
      }
      setCurrentUser({ id: sessionUser.id });

      const { data: profileData, error: profileError } = await supabase
        .from("pro_profiles")
        .select("current_cash, bonus_cash")
        .eq("pro_id", sessionUser.id)
        .single();

      if (profileError) {
        console.error("지갑 데이터 패칭 에러: ", profileError);
        setErrorMsg(profileError.message);
      } else if (profileData) {
        setBalance(profileData.current_cash);
        setBonusBalance(profileData.bonus_cash || 0);
      }

      const { data: ledgerData, error: ledgerError } = await supabase
        .from("cash_ledger")
        .select("*")
        .eq("pro_id", sessionUser.id)
        .order("created_at", { ascending: false });

      if (ledgerError) {
        console.error("원장 데이터 패칭 에러:", ledgerError);
      } else if (ledgerData) {
        setLedger(ledgerData);
      }

      const { data: payoutData } = await supabase
        .from("payout_requests")
        .select("*")
        .eq("pro_id", sessionUser.id)
        .order("requested_at", { ascending: false })
        .limit(10);
      if (payoutData) setPayoutHistory(payoutData);

      try {
        setQuoteStatus(await fetchQuoteSendStatus());
      } catch (e: unknown) {
        console.error("견적 상태 조회 에러:", e);
      }

      setLoading(false);
    };
    fetchWalletData();

    const handleWalletUpdate = () => fetchWalletData();
    window.addEventListener("wallet-updated", handleWalletUpdate);
    return () =>
      window.removeEventListener("wallet-updated", handleWalletUpdate);
  }, []);

  const handleChargeMock = async (amount: number) => {
    if (!currentUser?.id || balance === null) return;
    setChargeAmountPending(amount);
    setInfoModal({
      icon: "💳",
      title: t("wallet.chargePaymentTitle"),
      message: t("wallet.chargePaymentMsg"),
    });
  };

  const handleChargeMockConfirm = async () => {
    const amount = chargeAmountPending;
    if (!amount || !currentUser?.id || balance === null) {
      setInfoModal(null);
      return;
    }
    setInfoModal(null);
    setChargeAmountPending(null);

    const { data: newBalance, error } = await supabase.rpc("charge_pro_cash", {
      p_pro_id: currentUser.id,
      p_amount: amount,
    });

    if (error) {
      setInfoModal({
        icon: "❌",
        title: t("wallet.chargeFailTitle"),
        message: error.message,
      });
      return;
    }

    setIsChargeModalOpen(false);
    setBalance(newBalance);
    window.dispatchEvent(new Event("wallet-updated"));
    setInfoModal({
      icon: "✅",
      title: t("wallet.chargeSuccessTitle"),
      message: t("wallet.chargeSuccessMsg").replace(
        "{amount}",
        amount.toLocaleString(),
      ),
    });
  };

  const handlePayoutRequest = async () => {
    if (!currentUser?.id) return;
    const amt = parseInt(payoutAmount.replace(/,/g, ""));
    if (!amt || amt <= 0) {
      showToast(t("wallet.payoutAmountError"), "error");
      return;
    }
    if (!payoutBankName.trim()) {
      showToast(t("wallet.payoutBankError"), "error");
      return;
    }
    if (!payoutAccountNumber.trim()) {
      showToast(t("wallet.payoutAccountError"), "error");
      return;
    }
    if (!payoutAccountHolder.trim()) {
      showToast(t("wallet.payoutHolderError"), "error");
      return;
    }
    if (balance !== null && amt > balance) {
      showToast(t("wallet.payoutBalanceError"), "error");
      return;
    }

    setIsPayoutLoading(true);
    try {
      const { data, error } = await supabase.rpc("request_payout", {
        p_pro_id: currentUser.id,
        p_amount: amt,
        p_bank_name: payoutBankName.trim(),
        p_account_number: payoutAccountNumber.trim(),
        p_account_holder: payoutAccountHolder.trim(),
      });
      if (error) throw error;

      if (data?.status === "HELD") {
        showToast(
          t("wallet.payoutHeld") +
            data.hold_reason +
            t("wallet.payoutHeldSuffix"),
          "error",
        );
      } else {
        showToast(t("wallet.payoutSuccess"), "success");
      }
      setIsPayoutModalOpen(false);
      setPayoutAmount("");
      setPayoutBankName("");
      setPayoutAccountNumber("");
      setPayoutAccountHolder("");

      const { data: payoutData } = await supabase
        .from("payout_requests")
        .select("*")
        .eq("pro_id", currentUser.id)
        .order("requested_at", { ascending: false })
        .limit(10);
      if (payoutData) setPayoutHistory(payoutData);
    } catch (e: any) {
      showToast(t("wallet.payoutError") + e.message, "error");
    } finally {
      setIsPayoutLoading(false);
    }
  };

  const getTxMeta = (
    item: any,
  ): { label: string; icon: string; iconColor: string } => {
    const type = item.tx_type;
    if (type === "CHARGE")
      return {
        label: t("wallet.txCharge"),
        icon: "payments",
        iconColor: "text-[#176b57]",
      };
    if (type === "DEDUCT_QUOTE")
      return {
        label: t("wallet.txDeductQuote"),
        icon: "shopping_bag",
        iconColor: "text-gray-500",
      };
    if (type === "REFUND")
      return {
        label: t("wallet.txRefund"),
        icon: "undo",
        iconColor: "text-[#176b57]",
      };
    if (type === "BONUS") {
      const label = item.description?.includes("Coupon")
        ? t("wallet.txCouponRedeemed")
        : item.description?.includes("Referral")
          ? t("wallet.txReferralBonus")
          : t("wallet.txBonus");
      return { label, icon: "add_circle", iconColor: "text-[#176b57]" };
    }
    if (type === "BONUS_REFUND")
      return {
        label: t("wallet.txBonusRefund"),
        icon: "undo",
        iconColor: "text-[#176b57]",
      };
    if (type === "ADMIN_CHARGE")
      return {
        label: t("wallet.txAdminCharge"),
        icon: "admin_panel_settings",
        iconColor: "text-[#176b57]",
      };
    if (type === "ADMIN_REFUND")
      return {
        label: t("wallet.txAdminRefund"),
        icon: "undo",
        iconColor: "text-[#176b57]",
      };
    if (type === "DEDUCT_BONUS_QUOTE")
      return {
        label: t("wallet.txDeductBonusQuote"),
        icon: "shopping_bag",
        iconColor: "text-gray-500",
      };
    if (type === "ADMIN_BONUS_CHARGE")
      return {
        label: t("wallet.txAdminBonusCharge"),
        icon: "admin_panel_settings",
        iconColor: "text-[#176b57]",
      };
    if (type === "ADMIN_BONUS_REFUND")
      return {
        label: t("wallet.txAdminBonusRefund"),
        icon: "undo",
        iconColor: "text-[#176b57]",
      };
    if (type === "SIGNUP_BONUS")
      return {
        label: t("wallet.txSignupBonus"),
        icon: "card_giftcard",
        iconColor: "text-[#176b57]",
      };
    return { label: type, icon: "receipt", iconColor: "text-gray-500" };
  };

  const filteredLedger = ledger.filter((item) => {
    if (filterType === "ALL") return true;
    if (filterType === "CHARGE") return item.amount > 0;
    if (filterType === "USAGE") return item.amount < 0;
    return true;
  });

  const totalIn = ledger
    .filter((i) => i.amount > 0)
    .reduce((s, i) => s + Number(i.amount), 0);
  const totalOut = ledger
    .filter((i) => i.amount < 0)
    .reduce((s, i) => s + Math.abs(Number(i.amount)), 0);

  return (
    <div className="min-h-full bg-[#f7f8f2] text-[#142522] pb-24 font-body">
      <main className="px-4 space-y-5 pt-5 max-w-3xl mx-auto w-full sm:px-8 lg:pt-8">
        {/* ── Balance Hero ── */}
        <section className="ds-card flex flex-col items-center text-center space-y-3 px-5 py-7">
          <h1 className="text-[15px] font-semibold text-[#56665f]">
            {t("wallet.title")}
          </h1>
          <h2 className="font-headline text-[40px] font-extrabold leading-none tracking-[-0.02em] text-[#176b57]">
            {loading
              ? "..."
              : balance !== null
                ? (balance + bonusBalance).toLocaleString()
                : "0"}{" "}
            <span className="text-[22px] font-bold text-[#142522]">
              {t("wallet.cashUnit")}
            </span>
          </h2>

          {!loading && bonusBalance > 0 && (
            <div className="flex flex-wrap justify-center gap-2 text-[13px]">
              <span className="rounded-full border border-[#dde3da] bg-[#f7f8f2] px-3 py-1.5 font-semibold text-[#2f3f3a]">
                {t("wallet.realBalance")} {(balance || 0).toLocaleString()}
              </span>
              <span className="flex items-center gap-1 rounded-full border border-[#cfe3d7] bg-[#f1f8f3] px-3 py-1.5 font-semibold text-[#176b57]">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-3.5 h-3.5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M20 7h-1.382a3 3 0 0 0 .382-1.5C19 3.57 17.43 2 15.5 2c-1.03 0-1.96.42-2.64 1.1L12 4l-.86-.9A3.49 3.49 0 0 0 8.5 2C6.57 2 5 3.57 5 5.5 5 6.04 5.14 6.55 5.382 7H4c-1.1 0-2 .9-2 2v2c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zm-8 0h-2.59C8.83 7 8 6.17 8 5.5 8 4.67 8.67 4 9.5 4c.4 0 .78.16 1.06.44L12 6l-.06.06-.94.94zm4.5 0H14l-.94-.94L13 6l1.44-1.56C14.72 4.16 15.1 4 15.5 4c.83 0 1.5.67 1.5 1.5C17 6.17 16.17 7 15.5 7zM4 13v7c0 1.1.9 2 2 2h5v-9H4zm9 9h5c1.1 0 2-.9 2-2v-7h-7v9z" />
                </svg>
                {t("wallet.bonusBalance")} {bonusBalance.toLocaleString()}
              </span>
            </div>
          )}

          {/* 결제 오픈 전: 무료 안내 / 결제 오픈 후: 충전 버튼 */}
          {!loading && quoteStatus?.freeMode && (
            <p className="max-w-sm text-[13px] leading-relaxed text-[#56665f] break-keep">
              {t("quoteBilling.creditsLaterNote")}
            </p>
          )}
          {paymentEnabled && (
            <div className="pt-2 w-full flex justify-center">
              <button
                onClick={() => setIsChargeModalOpen(true)}
                className="ds-btn ds-btn--primary ds-btn--block max-w-[320px] !min-h-[52px]"
              >
                <svg
                  aria-hidden="true"
                  className="h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                >
                  <path d="M12 5v14M5 12h14" />
                </svg>
                {t("wallet.chargeBtn")}
              </button>
            </div>
          )}
        </section>

        {/* ── 견적 발송 안내 (무료 여부·오늘 남은 견적) ── */}
        {!loading && quoteStatus && <QuoteQuotaBanner status={quoteStatus} />}

        {/* ── Error ── */}
        {errorMsg && (
          <div
            role="alert"
            className="rounded-[12px] border border-[#f1c4bf] bg-[#fdf1f0] p-3 text-[15px] font-semibold text-[#b42318]"
          >
            {errorMsg}
          </div>
        )}

        {/* ── Credit Summary (Bento Grid) ── */}
        {!loading && (
          <section className="grid grid-cols-2 gap-3">
            <div className="ds-card p-4">
              <div className="w-10 h-10 rounded-full bg-[#e8f3ed] flex items-center justify-center mb-3">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[#176b57] text-[20px]"
                >
                  arrow_downward
                </span>
              </div>
              <p className="text-[13px] font-semibold text-[#56665f] mb-1">
                {t("wallet.totalCharged")}
              </p>
              <p className="font-extrabold text-xl text-[#176b57]">
                +{totalIn.toLocaleString()}
              </p>
            </div>
            <div className="ds-card p-4">
              <div className="w-10 h-10 rounded-full bg-[#fdf1f0] flex items-center justify-center mb-3">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[#b42318] text-[20px]"
                >
                  arrow_upward
                </span>
              </div>
              <p className="text-[13px] font-semibold text-[#56665f] mb-1">
                {t("wallet.totalUsed")}
              </p>
              <p className="font-extrabold text-xl text-[#142522]">
                -{totalOut.toLocaleString()}
              </p>
            </div>
          </section>
        )}

        {/* ── Referral Banner (Bento Style) — 추천인 프로그램 폐기로 비노출 ── */}
        {REFERRAL_PROGRAM_ENABLED && (
          <section className="relative overflow-hidden rounded-xl bg-[#cbe1d5]/30 p-6 cursor-pointer">
            <div className="absolute top-1/2 right-3 -translate-y-1/2 opacity-20 pointer-events-none">
              {/* card_giftcard: 리본 달린 직사각형 선물 카드 */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="140"
                height="140"
                viewBox="0 0 24 24"
              >
                {/* 카드 본체 */}
                <rect
                  x="1"
                  y="8"
                  width="22"
                  height="13"
                  rx="1.5"
                  fill="#176b57"
                />
                {/* 가로 리본 줄무늬 */}
                <rect
                  x="1"
                  y="12"
                  width="22"
                  height="3"
                  fill="white"
                  fillOpacity="0.3"
                />
                {/* 리본 왼쪽 루프 */}
                <path d="M12 8 Q9 2 5 5 Q3 8 7 9 Z" fill="#176b57" />
                {/* 리본 오른쪽 루프 */}
                <path d="M12 8 Q15 2 19 5 Q21 8 17 9 Z" fill="#176b57" />
                {/* 리본 매듭 */}
                <ellipse cx="12" cy="8" rx="1.8" ry="1.5" fill="#176b57" />
              </svg>
            </div>
            <div className="relative z-10 space-y-4">
              <div className="space-y-1">
                <h3 className="font-headline font-bold text-xl leading-tight text-[#22352c]">
                  {t("referral.inviteBanner")}
                </h3>
                <p className="text-[#526058] text-sm max-w-[240px]">
                  Share the Sapphire experience with your network and grow your
                  ledger.
                </p>
              </div>
              <button
                onClick={() => router.push("/referral")}
                className="px-6 py-3 bg-[#436757] hover:bg-[#315342] text-white font-bold text-sm rounded-xl transition-colors"
              >
                Send Invite
              </button>
            </div>
          </section>
        )}

        {/* ── Credit History ── */}
        <section className="space-y-3">
          <div className="flex flex-col gap-3">
            <h3 className="text-[17px] font-bold text-[#142522]">
              {t("wallet.ledgerTitle")}
            </h3>
            <div className="flex gap-2 overflow-x-auto">
              {(["ALL", "CHARGE", "USAGE"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setFilterType(type)}
                  aria-pressed={filterType === type}
                  className="ds-chip shrink-0"
                >
                  {type === "ALL"
                    ? t("wallet.filterAll")
                    : type === "CHARGE"
                      ? t("wallet.filterCharge")
                      : t("wallet.filterUsage")}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p
              role="status"
              className="text-center text-[15px] text-[#56665f] py-6"
            >
              {t("wallet.loading")}
            </p>
          ) : ledger.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-[20px] border border-[#dde3da]">
              <p className="text-[15px] text-[#56665f]">
                {t("wallet.noLedger")}
              </p>
            </div>
          ) : filteredLedger.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-[20px] border border-[#dde3da]">
              <p className="text-[15px] text-[#56665f]">
                {t("wallet.noFiltered")}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-[20px] border border-[#dde3da] bg-white">
              {filteredLedger.map((item) => {
                const isPositive = item.amount > 0;
                const operator = isPositive ? "+" : "";
                const amountColor = isPositive
                  ? "text-[#176b57]"
                  : "text-[#b42318]";
                const {
                  label: txLabel,
                  icon: txIcon,
                  iconColor,
                } = getTxMeta(item);

                return (
                  <div
                    key={item.transaction_id}
                    className="flex items-center justify-between gap-3 border-b border-[#eef1ec] px-4 py-3.5 last:border-b-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-[#e8f3ed] flex items-center justify-center shrink-0">
                        <span
                          aria-hidden="true"
                          className={`material-symbols-outlined text-[22px] ${iconColor === "text-gray-500" ? "text-[#56665f]" : "text-[#176b57]"}`}
                        >
                          {txIcon}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[15px] font-bold text-[#142522]">
                          {txLabel}
                        </p>
                        <p className="text-[13px] text-[#56665f]">
                          {new Date(item.created_at).toLocaleDateString(
                            "en-US",
                            { year: "numeric", month: "short", day: "numeric" },
                          )}{" "}
                          {new Date(item.created_at).toLocaleTimeString(
                            "en-US",
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          )}
                        </p>
                        {item.description && (
                          <p className="mt-0.5 line-clamp-2 text-[13px] text-[#56665f]">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-base font-bold ${amountColor}`}>
                        {operator}
                        {Math.abs(item.amount).toLocaleString()}
                      </p>
                      <p className="mt-0.5 text-[13px] text-[#56665f]">
                        {t("wallet.balanceLabel")}
                        {item.balance_snapshot?.toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ── Payout History ── */}
        {payoutHistory.length > 0 && (
          <section className="space-y-3 pt-2">
            <h3 className="text-[17px] font-bold text-[#142522]">
              {t("wallet.payoutHistoryTitle")}
            </h3>
            <div className="space-y-2">
              {payoutHistory.map((p) => (
                <div
                  key={p.id}
                  className="ds-card p-4 flex justify-between items-center gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] text-[#56665f]">
                      {new Date(p.requested_at).toLocaleDateString()}
                    </p>
                    <p className="truncate text-[15px] font-bold text-[#142522]">
                      {p.bank_name} {p.account_number}
                    </p>
                    <p className="text-[13px] text-[#56665f]">
                      {p.account_holder}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="mb-1 text-base font-bold text-[#176b57]">
                      {p.amount.toLocaleString()} {t("wallet.cashUnit")}
                    </p>
                    <span
                      className={`ds-badge ${
                        p.status === "APPROVED"
                          ? "ds-badge--green"
                          : p.status === "REJECTED"
                            ? "ds-badge--danger"
                            : p.status === "HELD"
                              ? "!bg-[#fff8e8] !text-[#8a5a12]"
                              : ""
                      }`}
                    >
                      {p.status === "APPROVED"
                        ? t("wallet.statusApproved")
                        : p.status === "REJECTED"
                          ? t("wallet.statusRejected")
                          : p.status === "HELD"
                            ? t("wallet.statusHeld")
                            : t("wallet.statusPending")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* ── Charge Modal ── */}
      {isChargeModalOpen && paymentEnabled && (
        <div className="ds-sheet-backdrop">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-charge-title"
            className="ds-sheet flex flex-col gap-3"
          >
            <h2
              id="wallet-charge-title"
              className="mb-1 text-center text-lg font-bold text-[#142522]"
            >
              {t("wallet.chargeModalTitle")}
            </h2>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => handleChargeMock(100)}
                className="ds-option justify-center !text-[17px] !font-bold !text-[#176b57]"
              >
                100 Credits
              </button>
              <button
                onClick={() => handleChargeMock(300)}
                className="ds-option justify-center !text-[17px] !font-bold !text-[#176b57]"
              >
                300 Credits
              </button>
              <button
                onClick={() => handleChargeMock(500)}
                className="ds-btn ds-btn--primary ds-btn--block !min-h-[56px] !text-[17px]"
              >
                500 Credits
                <span className="ds-badge ds-badge--lime ml-1">BEST</span>
              </button>
            </div>
            <button
              onClick={() => setIsChargeModalOpen(false)}
              className="ds-btn ds-btn--ghost ds-btn--block mt-1"
            >
              {t("wallet.chargeClose")}
            </button>
          </div>
        </div>
      )}

      {/* ── Payout Modal ── */}
      {isPayoutModalOpen && (
        <div className="ds-sheet-backdrop">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-payout-title"
            className="ds-sheet flex flex-col gap-4"
          >
            <h2
              id="wallet-payout-title"
              className="text-center text-lg font-bold text-[#142522]"
            >
              {t("wallet.payoutModalTitle")}
            </h2>
            <p className="-mt-2 text-center text-[13px] text-[#56665f]">
              {t("wallet.payoutAvailable")}
              <span className="font-bold text-[#176b57]">
                {(balance || 0).toLocaleString()} {t("wallet.cashUnit")}
              </span>
            </p>
            <div className="flex flex-col gap-3">
              <input
                type="number"
                value={payoutAmount}
                onChange={(e) => setPayoutAmount(e.target.value)}
                placeholder={t("wallet.payoutAmountPlaceholder")}
                inputMode="decimal"
                className="ds-input placeholder:text-[#8a958f]"
              />
              <input
                type="text"
                value={payoutBankName}
                onChange={(e) => setPayoutBankName(e.target.value)}
                placeholder={t("wallet.payoutBankPlaceholder")}
                className="ds-input placeholder:text-[#8a958f]"
              />
              <input
                type="text"
                value={payoutAccountNumber}
                onChange={(e) => setPayoutAccountNumber(e.target.value)}
                placeholder={t("wallet.payoutAccountPlaceholder")}
                className="ds-input placeholder:text-[#8a958f]"
              />
              <input
                type="text"
                value={payoutAccountHolder}
                onChange={(e) => setPayoutAccountHolder(e.target.value)}
                placeholder={t("wallet.payoutHolderPlaceholder")}
                className="ds-input placeholder:text-[#8a958f]"
              />
              <p className="rounded-[12px] border border-[#f0d9a8] bg-[#fff8e8] p-3 text-[13px] leading-relaxed text-[#8a5a12]">
                {t("wallet.payoutWarning")}
              </p>
            </div>
            <button
              onClick={handlePayoutRequest}
              disabled={isPayoutLoading}
              className="ds-btn ds-btn--primary ds-btn--block !min-h-[52px]"
            >
              {isPayoutLoading
                ? t("wallet.payoutSubmitting")
                : t("wallet.payoutSubmitBtn")}
            </button>
            <button
              onClick={() => setIsPayoutModalOpen(false)}
              className="ds-btn ds-btn--ghost ds-btn--block -mt-2"
            >
              {t("wallet.payoutClose")}
            </button>
          </div>
        </div>
      )}

      {/* ── Info Modal ── */}
      {infoModal && (
        <div className="ds-sheet-backdrop !z-[110]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-info-title"
            className="ds-sheet !p-0 sm:max-w-xs"
          >
            <div className="flex flex-col items-center px-6 pt-8 pb-5 gap-3">
              <div
                className={`mb-1 flex h-16 w-16 items-center justify-center rounded-full ${
                  infoModal.icon === "❌"
                    ? "bg-[#fdf1f0] text-[#b42318]"
                    : "bg-[#e8f3ed] text-[#176b57]"
                }`}
              >
                {infoModal.icon === "💳" ? (
                  <AppIcon name="wallet" size={30} />
                ) : (
                  <svg
                    aria-hidden="true"
                    className="h-8 w-8"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {infoModal.icon === "❌" ? (
                      <path d="M7 7l10 10M17 7L7 17" />
                    ) : (
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    )}
                  </svg>
                )}
              </div>
              <h3
                id="wallet-info-title"
                className="text-lg font-bold text-[#142522]"
              >
                {infoModal.title}
              </h3>
              <p className="text-[15px] text-[#56665f] text-center whitespace-pre-line leading-relaxed">
                {infoModal.message}
              </p>
            </div>
            <div className="px-6 pb-6 flex flex-col gap-2 max-sm:pb-[calc(24px+env(safe-area-inset-bottom))]">
              {chargeAmountPending ? (
                <>
                  <button
                    onClick={handleChargeMockConfirm}
                    className="ds-btn ds-btn--primary ds-btn--block"
                  >
                    {t("wallet.chargeConfirmBtn")}
                  </button>
                  <button
                    onClick={() => {
                      setInfoModal(null);
                      setChargeAmountPending(null);
                    }}
                    className="ds-btn ds-btn--ghost ds-btn--block"
                  >
                    {t("wallet.chargeCancelBtn")}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setInfoModal(null)}
                  className="ds-btn ds-btn--primary ds-btn--block"
                >
                  {t("wallet.infoConfirmBtn")}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
