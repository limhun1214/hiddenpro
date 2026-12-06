"use client";

import React, { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";

const fmtNum = (n: number) => n.toLocaleString();
const fmtDate = (d: string) =>
  new Date(d).toLocaleString("en-US", {
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });

export default function AdminReferralTab({
  locale = "en",
}: {
  locale?: string;
}) {
  // 관리자 화면의 adminLocale과 같은 값 — 언어 버튼을 누르면 새로고침 없이 바로 바뀐다
  const ko = locale === "ko";
  const tx = (koText: string, enText: string) => (ko ? koText : enText);
  const codeLabel = (code: string) =>
    ko
      ? ({
          COMPLETED: "완료",
          PENDING: "대기",
          CANCELLED: "취소됨",
          ACTIVE: "사용 가능",
          USED: "사용됨",
          EXPIRED: "만료",
          PRO: "고수",
          CUSTOMER: "고객",
        } as Record<string, string>)[code] || code
      : code;

  // Settings
  const [settings, setSettings] = useState<Record<string, number>>({
    referral_enabled: 1,
    referral_bonus_credits: 150,
    referral_coupon_amount: 200,
    coupon_expiry_days: 365,
    bonus_credit_expiry_days: 365,
  });
  const [settingsInputs, setSettingsInputs] = useState<Record<string, string>>(
    {},
  );
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // Stats
  const [stats, setStats] = useState({
    totalReferrals: 0,
    completed: 0,
    pending: 0,
    activeCoupons: 0,
    usedCoupons: 0,
    expiredCoupons: 0,
  });

  // Referral list
  const [rewards, setRewards] = useState<any[]>([]);
  const [rewardsLoading, setRewardsLoading] = useState(false);
  const [rewardFilter, setRewardFilter] = useState<
    "all" | "COMPLETED" | "PENDING"
  >("all");

  // Coupon list
  const [coupons, setCoupons] = useState<any[]>([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [couponFilter, setCouponFilter] = useState<
    "all" | "ACTIVE" | "USED" | "EXPIRED"
  >("all");

  // Banner management
  const [banners, setBanners] = useState<any[]>([]);
  const [bannersLoading, setBannersLoading] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);
  const [newBannerTitle, setNewBannerTitle] = useState("");
  const [newBannerType, setNewBannerType] = useState<
    "horizontal" | "vertical" | "square" | "custom"
  >("horizontal");
  const [newBannerPlatform, setNewBannerPlatform] = useState(
    "Facebook, Viber, Blog",
  );
  const bannerFileRef = React.useRef<HTMLInputElement>(null);

  // Sub-tab
  const [subTab, setSubTab] = useState<
    "overview" | "referrals" | "coupons" | "banners"
  >("overview");

  const loadSettings = useCallback(async () => {
    const { data } = await supabase
      .from("platform_settings")
      .select("key, value");
    if (data) {
      const referralKeys = [
        "referral_enabled",
        "referral_bonus_credits",
        "referral_coupon_amount",
        "coupon_expiry_days",
        "bonus_credit_expiry_days",
      ];
      const map: Record<string, number> = {};
      const inputs: Record<string, string> = {};
      data
        .filter((s) => referralKeys.includes(s.key))
        .forEach((s: any) => {
          map[s.key] = Number(s.value);
          inputs[s.key] = String(Number(s.value));
        });
      setSettings((prev) => ({ ...prev, ...map }));
      setSettingsInputs((prev) => ({ ...prev, ...inputs }));
    }
  }, []);

  const loadStats = useCallback(async () => {
    const { count: totalReferrals } = await supabase
      .from("referral_rewards")
      .select("*", { count: "exact", head: true });
    const { count: completed } = await supabase
      .from("referral_rewards")
      .select("*", { count: "exact", head: true })
      .eq("status", "COMPLETED");
    const { count: pending } = await supabase
      .from("referral_rewards")
      .select("*", { count: "exact", head: true })
      .eq("status", "PENDING");
    const { count: activeCoupons } = await supabase
      .from("coupons")
      .select("*", { count: "exact", head: true })
      .eq("status", "ACTIVE");
    const { count: usedCoupons } = await supabase
      .from("coupons")
      .select("*", { count: "exact", head: true })
      .eq("status", "USED");
    const { count: expiredCoupons } = await supabase
      .from("coupons")
      .select("*", { count: "exact", head: true })
      .eq("status", "EXPIRED");
    setStats({
      totalReferrals: totalReferrals || 0,
      completed: completed || 0,
      pending: pending || 0,
      activeCoupons: activeCoupons || 0,
      usedCoupons: usedCoupons || 0,
      expiredCoupons: expiredCoupons || 0,
    });
  }, []);

  const loadReferrals = useCallback(async () => {
    setRewardsLoading(true);
    let q = supabase
      .from("referral_rewards")
      .select(
        "*, referrer:referrer_id(email, role, name), referred:referred_id(email, role, name)",
      )
      .order("created_at", { ascending: false })
      .limit(100);
    if (rewardFilter !== "all") q = q.eq("status", rewardFilter);
    const { data } = await q;
    if (data) setRewards(data);
    setRewardsLoading(false);
  }, [rewardFilter]);

  const loadBanners = useCallback(async () => {
    setBannersLoading(true);
    const { data } = await supabase
      .from("referral_banners")
      .select("*")
      .order("sort_order", { ascending: true });
    if (data) setBanners(data);
    setBannersLoading(false);
  }, []);

  const loadCoupons = useCallback(async () => {
    setCouponsLoading(true);
    let q = supabase
      .from("coupons")
      .select("*, owner:owner_id(email, name), pro:used_by_pro_id(email, name)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (couponFilter !== "all") q = q.eq("status", couponFilter);
    const { data } = await q;
    if (data) setCoupons(data);
    setCouponsLoading(false);
  }, [couponFilter]);

  useEffect(() => {
    loadSettings();
    loadStats();
    loadBanners();
  }, []);
  useEffect(() => {
    if (subTab === "referrals") loadReferrals();
  }, [subTab, rewardFilter]);
  useEffect(() => {
    if (subTab === "coupons") loadCoupons();
  }, [subTab, couponFilter]);
  useEffect(() => {
    if (subTab === "banners") loadBanners();
  }, [subTab]);

  const handleSaveSetting = async (key: string, label: string) => {
    const val = Number(settingsInputs[key]);
    if (isNaN(val) || val < 0) {
      alert(tx("올바른 값을 입력하세요.", "Please enter a valid value."));
      return;
    }
    setSavingKey(key);
    const { error } = await supabase.rpc("update_platform_setting", {
      p_key: key,
      p_value: val,
    });
    if (error) {
      alert(tx("저장 실패: ", "Save failed: ") + error.message);
    } else {
      setSettings((prev) => ({ ...prev, [key]: val }));
      alert(
        tx(
          `${label} 값을 ${fmtNum(val)}(으)로 저장했습니다.`,
          `${label} saved as ${fmtNum(val)}.`,
        ),
      );
    }
    setSavingKey(null);
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !newBannerTitle.trim()) {
      alert(
        tx(
          "제목을 입력하고 이미지를 선택하세요.",
          "Please enter a title and select an image.",
        ),
      );
      return;
    }
    setBannerUploading(true);
    try {
      const fileExt = file.name.split(".").pop();
      const filePath = `referral_banners/${Date.now()}_${Math.random().toString(36).slice(2)}.${fileExt}`;
      const { error: upErr } = await supabase.storage
        .from("quote_images")
        .upload(filePath, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage
        .from("quote_images")
        .getPublicUrl(filePath);

      const img = new Image();
      img.onload = async () => {
        const { error: insertErr } = await supabase
          .from("referral_banners")
          .insert({
            title: newBannerTitle.trim(),
            image_url: urlData.publicUrl,
            banner_type: newBannerType,
            width: img.naturalWidth,
            height: img.naturalHeight,
            platform_hint: newBannerPlatform,
            is_active: true,
            sort_order: banners.length,
          });
        if (insertErr) {
          alert(tx("저장 실패: ", "Save failed: ") + insertErr.message);
        } else {
          setNewBannerTitle("");
          loadBanners();
        }
        setBannerUploading(false);
      };
      img.onerror = () => {
        alert(tx("이미지를 불러오지 못했습니다.", "Image load failed"));
        setBannerUploading(false);
      };
      img.src = urlData.publicUrl;
    } catch (err: any) {
      alert(tx("업로드 실패: ", "Upload failed: ") + err.message);
      setBannerUploading(false);
    }
    if (bannerFileRef.current) bannerFileRef.current.value = "";
  };

  const toggleBannerActive = async (id: number, currentActive: boolean) => {
    await supabase
      .from("referral_banners")
      .update({ is_active: !currentActive })
      .eq("id", id);
    loadBanners();
  };

  const toggleBannerDefault = async (id: number) => {
    await supabase
      .from("referral_banners")
      .update({ is_default: false })
      .neq("id", 0);
    await supabase
      .from("referral_banners")
      .update({ is_default: true })
      .eq("id", id);
    loadBanners();
  };

  const deleteBanner = async (id: number) => {
    if (!confirm(tx("이 배너를 삭제할까요?", "Delete this banner?"))) return;
    await supabase.from("referral_banners").delete().eq("id", id);
    loadBanners();
  };

  const settingsConfig = [
    {
      key: "referral_enabled",
      t: tx("추천 기능 켜기/끄기", "Referral System ON/OFF"),
      d: tx("1이면 켜기, 0이면 끄기", "Set to 1 to enable, 0 to disable"),
    },
    {
      key: "referral_bonus_credits",
      t: tx("추천 1건당 보너스 캐시", "Bonus Credits per Referral"),
      d: tx(
        "고수 추천이 성공하면 지급하는 캐시",
        "Credits given for successful pro referral",
      ),
    },
    {
      key: "referral_coupon_amount",
      t: tx("쿠폰 할인 금액", "Coupon Discount Amount"),
      d: tx("고객 쿠폰의 할인 금액", "Discount amount for customer coupons"),
    },
    {
      key: "coupon_expiry_days",
      t: tx("쿠폰 유효 기간(일)", "Coupon Expiry (Days)"),
      d: tx(
        "쿠폰이 만료되기까지의 일수 (새로 발급하는 쿠폰부터 적용)",
        "Days before coupon expires (new issues only)",
      ),
    },
    {
      key: "bonus_credit_expiry_days",
      t: tx("보너스 캐시 유효 기간(일)", "Bonus Credit Expiry (Days)"),
      d: tx(
        "보너스 캐시가 만료되기까지의 일수 (새로 지급하는 캐시부터 적용)",
        "Days before bonus credits expire (new issues only)",
      ),
    },
  ];

  const statusColor = (s: string) =>
    ({
      COMPLETED: "bg-green-50 text-green-700",
      PENDING: "bg-yellow-50 text-yellow-700",
      CANCELLED: "bg-[#eef2e9] text-[#607166]",
      ACTIVE: "bg-green-50 text-green-700",
      USED: "bg-[#e8f1e7] text-[#176b57]",
      EXPIRED: "bg-red-50 text-red-700",
    })[s] || "bg-[#eef2e9] text-[#607166]";

  return (
    <div>
      <h1 className="text-2xl font-black mb-6">
        🎁 {tx("추천 관리", "Referral Management")}
      </h1>

      {/* Sub-tabs */}
      <div className="flex gap-2 mb-6">
        {(["overview", "referrals", "coupons", "banners"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setSubTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${subTab === t ? "bg-[#176b57] text-white" : "bg-white text-[#607166] hover:bg-[#eef2e9]"}`}
          >
            {t === "overview"
              ? tx("📊 현황·설정", "📊 Overview & Settings")
              : t === "referrals"
                ? tx("👥 추천 내역", "👥 Referral History")
                : t === "coupons"
                  ? tx("🎟️ 쿠폰 관리", "🎟️ Coupon Management")
                  : tx("🖼️ 배너 관리", "🖼️ Banner Management")}
          </button>
        ))}
      </div>

      {/* ═══ OVERVIEW & SETTINGS ═══ */}
      {subTab === "overview" && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
            <div className="bg-white rounded-2xl p-5 border border-[#e2e8df]">
              <p className="text-[#607166] text-sm">
                {tx("전체 추천", "Total Referrals")}
              </p>
              <p className="text-2xl font-black text-[#203b31]">
                {fmtNum(stats.totalReferrals)}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-[#e2e8df]">
              <p className="text-[#607166] text-sm">
                {tx("보상 지급 완료", "Rewards Completed")}
              </p>
              <p className="text-2xl font-black text-green-700">
                {fmtNum(stats.completed)}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-[#e2e8df]">
              <p className="text-[#607166] text-sm">{tx("대기 중", "Pending")}</p>
              <p className="text-2xl font-black text-yellow-700">
                {fmtNum(stats.pending)}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-[#e2e8df]">
              <p className="text-[#607166] text-sm">
                {tx("사용 가능 쿠폰", "Active Coupons")}
              </p>
              <p className="text-2xl font-black text-[#176b57]">
                {fmtNum(stats.activeCoupons)}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-[#e2e8df]">
              <p className="text-[#607166] text-sm">
                {tx("사용된 쿠폰", "Used Coupons")}
              </p>
              <p className="text-2xl font-black text-purple-700">
                {fmtNum(stats.usedCoupons)}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-[#e2e8df]">
              <p className="text-[#607166] text-sm">
                {tx("만료된 쿠폰", "Expired Coupons")}
              </p>
              <p className="text-2xl font-black text-red-700">
                {fmtNum(stats.expiredCoupons)}
              </p>
            </div>
          </div>

          {/* Referral Settings */}
          <div className="bg-white rounded-xl border border-[#e2e8df] p-6 space-y-6">
            <h2 className="text-lg font-bold text-[#203b31] mb-2">
              ⚙️ {tx("추천 설정", "Referral Settings")}
            </h2>
            {settingsConfig.map((s, i) => (
              <div
                key={s.key}
                className={i > 0 ? "border-t border-[#e2e8df] pt-6" : ""}
              >
                <h3 className="text-base font-bold mb-1">{s.t}</h3>
                <p className="text-[#607166] text-sm mb-3">
                  {s.d} ({tx("현재:", "Current:")}{" "}
                  <span className="text-[#203b31] font-bold">
                    {fmtNum(settings[s.key] ?? 0)}
                  </span>
                  )
                </p>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    value={
                      settingsInputs[s.key] ?? String(settings[s.key] ?? 0)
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
                    onClick={() => handleSaveSetting(s.key, s.t)}
                    className="bg-[#176b57] hover:bg-[#124c40] text-white px-5 py-2 rounded-lg font-bold text-sm disabled:opacity-50"
                  >
                    {savingKey === s.key
                      ? tx("저장 중...", "Saving...")
                      : tx("저장", "Save")}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ═══ REFERRAL HISTORY ═══ */}
      {subTab === "referrals" && (
        <>
          <div className="flex gap-2 mb-4">
            {(["all", "COMPLETED", "PENDING"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setRewardFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${rewardFilter === f ? "bg-[#176b57] text-white" : "bg-white text-[#607166]"}`}
              >
                {f === "all" ? tx("전체", "All") : codeLabel(f)}
              </button>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase whitespace-nowrap">
                  <th className="p-3 text-left">{tx("추천인", "Referrer")}</th>
                  <th className="p-3 text-left">{tx("구분", "Role")}</th>
                  <th className="p-3 text-left">
                    {tx("초대받은 사람", "Referred")}
                  </th>
                  <th className="p-3 text-left">{tx("구분", "Role")}</th>
                  <th className="p-3 text-center">
                    {tx("지급 조건", "Trigger")}
                  </th>
                  <th className="p-3 text-center">{tx("상태", "Status")}</th>
                  <th className="p-3 text-right">
                    {tx("추천인 보상", "Referrer Reward")}
                  </th>
                  <th className="p-3 text-right">
                    {tx("초대받은 사람 보상", "Referred Reward")}
                  </th>
                  <th className="p-3 text-center">{tx("날짜", "Date")}</th>
                </tr>
              </thead>
              <tbody>
                {rewardsLoading ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-gray-500">
                      {tx("불러오는 중...", "Loading...")}
                    </td>
                  </tr>
                ) : rewards.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-gray-500">
                      {tx("추천 내역이 없습니다.", "No referral records.")}
                    </td>
                  </tr>
                ) : (
                  rewards.map((r) => (
                    <tr
                      key={r.id}
                      className="border-b border-[#e2e8df] hover:bg-[#eef2e9] whitespace-nowrap"
                    >
                      <td className="p-3 text-[#203b31] font-medium">
                        {r.referrer?.name ||
                          r.referrer?.email?.split("@")[0] ||
                          "—"}
                      </td>
                      <td className="p-3 text-[#607166] text-xs">
                        {codeLabel(r.referrer_role)}
                      </td>
                      <td className="p-3 text-[#176b57] font-medium">
                        {r.referred?.name ||
                          r.referred?.email?.split("@")[0] ||
                          "—"}
                      </td>
                      <td className="p-3 text-[#607166] text-xs">
                        {codeLabel(r.referred_role)}
                      </td>
                      <td className="p-3 text-center text-xs text-[#607166]">
                        {r.trigger_event === "FIRST_QUOTE_SENT"
                          ? tx("📋 첫 견적", "📋 1st Quote")
                          : tx("📝 첫 요청", "📝 1st Request")}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColor(r.status)}`}
                        >
                          {codeLabel(r.status)}
                        </span>
                      </td>
                      <td className="p-3 text-right text-sm font-bold">
                        {r.referrer_reward_type === "BONUS_CREDITS"
                          ? tx(
                              `+${r.referrer_reward_amount} 캐시`,
                              `+${r.referrer_reward_amount} Credits`,
                            )
                          : tx(
                              `쿠폰 ${r.referrer_reward_amount}`,
                              `Coupon ${r.referrer_reward_amount}`,
                            )}
                      </td>
                      <td className="p-3 text-right text-sm font-bold">
                        {r.referred_reward_type === "BONUS_CREDITS"
                          ? tx(
                              `+${r.referred_reward_amount} 캐시`,
                              `+${r.referred_reward_amount} Credits`,
                            )
                          : tx(
                              `쿠폰 ${r.referred_reward_amount}`,
                              `Coupon ${r.referred_reward_amount}`,
                            )}
                      </td>
                      <td className="p-3 text-center text-[#607166] text-xs">
                        {fmtDate(r.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ═══ COUPON MANAGEMENT ═══ */}
      {subTab === "coupons" && (
        <>
          <div className="flex gap-2 mb-4">
            {(["all", "ACTIVE", "USED", "EXPIRED"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setCouponFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${couponFilter === f ? "bg-[#176b57] text-white" : "bg-white text-[#607166]"}`}
              >
                {f === "all" ? tx("전체", "All") : codeLabel(f)}
              </button>
            ))}
          </div>
          <div className="bg-white rounded-xl border border-[#e2e8df] overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e2e8df] text-[#607166] text-xs uppercase whitespace-nowrap">
                  <th className="p-3 text-left">{tx("코드", "Code")}</th>
                  <th className="p-3 text-left">{tx("소유자", "Owner")}</th>
                  <th className="p-3 text-right">{tx("금액", "Amount")}</th>
                  <th className="p-3 text-center">{tx("상태", "Status")}</th>
                  <th className="p-3 text-left">
                    {tx("사용한 고수", "Redeemed By")}
                  </th>
                  <th className="p-3 text-center">
                    {tx("발급 경로", "Source")}
                  </th>
                  <th className="p-3 text-center">{tx("발급일", "Issued")}</th>
                  <th className="p-3 text-center">{tx("만료일", "Expires")}</th>
                  <th className="p-3 text-center">{tx("사용일", "Used At")}</th>
                </tr>
              </thead>
              <tbody>
                {couponsLoading ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-gray-500">
                      {tx("불러오는 중...", "Loading...")}
                    </td>
                  </tr>
                ) : coupons.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-gray-500">
                      {tx("쿠폰이 없습니다.", "No coupons.")}
                    </td>
                  </tr>
                ) : (
                  coupons.map((c) => (
                    <tr
                      key={c.coupon_id}
                      className="border-b border-[#e2e8df] hover:bg-[#eef2e9] whitespace-nowrap"
                    >
                      <td className="p-3 font-mono text-[#203b31] text-xs">
                        {c.coupon_code}
                      </td>
                      <td className="p-3 text-[#607166]">
                        {c.owner?.name || c.owner?.email?.split("@")[0] || "—"}
                      </td>
                      <td className="p-3 text-right font-bold text-[#176b57]">
                        {fmtNum(c.discount_amount)}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusColor(c.status)}`}
                        >
                          {codeLabel(c.status)}
                        </span>
                      </td>
                      <td className="p-3 text-[#607166]">
                        {c.pro?.name || c.pro?.email?.split("@")[0] || "—"}
                      </td>
                      <td className="p-3 text-center text-xs text-[#607166]">
                        {c.source}
                      </td>
                      <td className="p-3 text-center text-[#607166] text-xs">
                        {fmtDate(c.created_at)}
                      </td>
                      <td className="p-3 text-center text-[#607166] text-xs">
                        {new Date(c.expires_at).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-center text-[#607166] text-xs">
                        {c.used_at ? fmtDate(c.used_at) : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
      {/* ═══ BANNER MANAGEMENT ═══ */}
      {subTab === "banners" && (
        <>
          {/* Upload form */}
          <div className="bg-white rounded-xl border border-[#e2e8df] p-5 mb-6 space-y-4">
            <h3 className="text-sm font-bold text-[#203b31]">
              {tx("새 배너 올리기 (최대 4개)", "Upload New Banner (Max 4)")}
            </h3>
            {banners.length >= 4 ? (
              <p className="text-yellow-700 text-sm">
                {tx(
                  "배너는 최대 4개까지입니다. 새 배너를 올리려면 하나를 삭제하세요.",
                  "Maximum 4 banners reached. Delete one to upload a new banner.",
                )}
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-[#607166] font-bold block mb-1">
                      {tx("제목", "Title")}
                    </label>
                    <input
                      type="text"
                      value={newBannerTitle}
                      onChange={(e) => setNewBannerTitle(e.target.value)}
                      placeholder={tx("예: 페이스북 배너", "e.g. Facebook Banner")}
                      className="w-full bg-[#eef2e9] border border-[#e2e8df] rounded-lg px-3 py-2 text-[#203b31] text-sm focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#607166] font-bold block mb-1">
                      {tx("형태", "Type")}
                    </label>
                    <select
                      value={newBannerType}
                      onChange={(e) => setNewBannerType(e.target.value as any)}
                      className="w-full bg-[#eef2e9] border border-[#e2e8df] rounded-lg px-3 py-2 text-[#203b31] text-sm focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                    >
                      <option value="horizontal">
                        {tx("가로형", "Horizontal")} (1200×628)
                      </option>
                      <option value="vertical">
                        {tx("세로형", "Vertical")} (1080×1920)
                      </option>
                      <option value="square">
                        {tx("정사각형", "Square")} (1080×1080)
                      </option>
                      <option value="custom">{tx("직접 지정", "Custom")}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-[#607166] font-bold block mb-1">
                    {tx("추천 사용처", "Platform Hint")}
                  </label>
                  <input
                    type="text"
                    value={newBannerPlatform}
                    onChange={(e) => setNewBannerPlatform(e.target.value)}
                    placeholder={tx(
                      "예: Facebook, Viber, Blog",
                      "e.g. Facebook, Viber, Blog",
                    )}
                    className="w-full bg-[#eef2e9] border border-[#e2e8df] rounded-lg px-3 py-2 text-[#203b31] text-sm focus:outline-none focus:ring-2 focus:ring-[#21846b]"
                  />
                </div>
                <div className="flex items-center gap-3">
                  <input
                    ref={bannerFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleBannerUpload}
                    className="hidden"
                    id="banner-upload"
                  />
                  <label
                    htmlFor="banner-upload"
                    className={`px-5 py-2.5 rounded-lg font-bold text-sm cursor-pointer transition ${bannerUploading || !newBannerTitle.trim() ? "bg-[#eef2e9] text-gray-500 cursor-not-allowed" : "bg-[#176b57] hover:bg-[#124c40] text-white"}`}
                  >
                    {bannerUploading
                      ? tx("올리는 중...", "Uploading...")
                      : tx("📤 이미지 선택 후 올리기", "📤 Select Image & Upload")}
                  </label>
                </div>
              </>
            )}
          </div>

          {/* Banner list */}
          <div className="space-y-4">
            {bannersLoading ? (
              <p className="text-center text-gray-500 py-8">
                {tx("불러오는 중...", "Loading...")}
              </p>
            ) : banners.length === 0 ? (
              <p className="text-center text-gray-500 py-8">
                {tx("아직 올린 배너가 없습니다.", "No banners uploaded yet.")}
              </p>
            ) : (
              banners.map((b) => (
                <div
                  key={b.id}
                  className={`bg-white rounded-xl border ${b.is_default ? "border-yellow-500" : "border-[#e2e8df]"} overflow-hidden`}
                >
                  <div className="p-3 bg-[#f4f6ef]">
                    <img
                      src={b.image_url}
                      alt={b.title}
                      className="w-full max-h-[200px] object-contain rounded-lg"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-[#203b31]">
                        {b.title}{" "}
                        {b.is_default && (
                          <span className="text-yellow-700 text-xs ml-1">
                            ⭐ {tx("기본 공유 이미지(OG)", "DEFAULT OG")}
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#607166]">
                        📐 {b.width}×{b.height} · 📱 {b.platform_hint} ·{" "}
                        {b.banner_type}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleBannerDefault(b.id)}
                        className={`text-xs px-2 py-1 rounded font-bold ${b.is_default ? "bg-yellow-600 text-white" : "bg-[#eef2e9] text-[#607166] hover:bg-[#e1e8dc]"}`}
                      >
                        {b.is_default
                          ? tx("⭐ 기본", "⭐ Default")
                          : tx("기본으로 지정", "Set Default")}
                      </button>
                      <button
                        onClick={() => toggleBannerActive(b.id, b.is_active)}
                        className={`text-xs px-2 py-1 rounded font-bold ${b.is_active ? "bg-green-600 text-white" : "bg-[#eef2e9] text-[#607166]"}`}
                      >
                        {b.is_active
                          ? tx("노출 중", "Active")
                          : tx("숨김", "Hidden")}
                      </button>
                      <button
                        onClick={() => deleteBanner(b.id)}
                        className="text-xs px-2 py-1 rounded font-bold bg-red-600 text-white hover:bg-red-500"
                      >
                        {tx("삭제", "Delete")}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
