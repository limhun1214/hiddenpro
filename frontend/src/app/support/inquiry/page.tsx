"use client";
export const runtime = "edge";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { optimizeImage } from "@/utils/imageOptimizer";
import { useToast } from "@/components/ui/Toast";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";

function InquiryContent() {
  const t = useTranslations();
  const router = useRouter();
  const { showToast } = useToast();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<"WRITE" | "HISTORY">(
    searchParams.get("tab") === "history" ? "HISTORY" : "WRITE",
  );
  const [user, setUser] = useState<any>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Form states
  const [category, setCategory] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 이미지 첨부 states
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // History states
  const [inquiries, setInquiries] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // 이 페이지에서만 스크롤바 숨기기
  useEffect(() => {
    const style = document.createElement("style");
    style.id = "inquiry-hide-scrollbar";
    style.textContent =
      "html { scrollbar-width: none; } html::-webkit-scrollbar { display: none; }";
    document.head.appendChild(style);
    return () => {
      document.getElementById("inquiry-hide-scrollbar")?.remove();
    };
  }, []);

  useEffect(() => {
    const checkUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        router.push("/");
        return;
      }
      setUser(session.user);
      setUserId(session.user.id);
    };
    checkUser();
  }, [router]);

  useEffect(() => {
    if (activeTab === "HISTORY" && userId) {
      fetchHistory();
    }
  }, [activeTab, userId]);

  const fetchHistory = async () => {
    setLoadingHistory(true);
    const { data, error } = await supabase
      .from("inquiries")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      showToast(t("inquiry.loadFailed"), "error");
    } else if (data) {
      setInquiries(data);
    }
    setLoadingHistory(false);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const remaining = 5 - imageFiles.length;
    if (remaining <= 0) {
      showToast(t("inquiry.maxImages"), "error");
      return;
    }

    const selected = files.slice(0, remaining);
    const newFiles = [...imageFiles, ...selected];
    setImageFiles(newFiles);

    selected.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImagePreviews((prev) => [...prev, ev.target?.result as string]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleRemoveImage = (index: number) => {
    setImageFiles((prev) => prev.filter((_, i) => i !== index));
    setImagePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadImages = async (files: File[]): Promise<string[]> => {
    const urls: string[] = [];
    for (const file of files) {
      const optimizedFile = await optimizeImage(file, 1920, 1080, 0.8);
      const fileName = `inquiry_${Date.now()}_${Math.random().toString(36).slice(2)}.webp`;
      const { error: upErr } = await supabase.storage
        .from("quote_images")
        .upload(`inquiries/${fileName}`, optimizedFile);
      if (upErr)
        throw new Error(t("inquiry.imageUploadFailed") + upErr.message);
      const {
        data: { publicUrl },
      } = supabase.storage
        .from("quote_images")
        .getPublicUrl(`inquiries/${fileName}`);
      urls.push(publicUrl);
    }
    return urls;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category || !title.trim() || !content.trim()) {
      showToast(t("inquiry.fillAll"), "error");
      return;
    }

    setIsSubmitting(true);

    const { data: proProfile } = await supabase
      .from("pro_profiles")
      .select("pro_id")
      .eq("pro_id", userId)
      .maybeSingle();

    const userType = proProfile ? "PRO" : "CUSTOMER";

    let imageUrls: string[] = [];
    if (imageFiles.length > 0) {
      try {
        imageUrls = await uploadImages(imageFiles);
      } catch (err: any) {
        showToast(err.message, "error");
        setIsSubmitting(false);
        return;
      }
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const { count: todayCount } = await supabase
      .from("inquiries")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", todayStart.toISOString());

    if ((todayCount ?? 0) >= 10) {
      showToast(t("inquiry.dailyLimit"), "error");
      setIsSubmitting(false);
      return;
    }

    const { error } = await supabase.from("inquiries").insert({
      user_id: userId,
      user_type: userType,
      category,
      title,
      content: transactionId.trim()
        ? `[Transaction ID: ${transactionId.trim()}]\n\n${content}`
        : content,
      status: "pending",
      image_urls: imageUrls,
    });

    setIsSubmitting(false);

    if (error) {
      showToast(t("inquiry.submitError") + error.message, "error");
    } else {
      showToast(t("inquiry.submitSuccess"), "success");
      setCategory("");
      setTitle("");
      setContent("");
      setTransactionId("");
      setImageFiles([]);
      setImagePreviews([]);
      setActiveTab("HISTORY");
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    switch (status) {
      case "pending":
        return (
          <span className="ds-badge !bg-[#fff8e8] !text-[#8a5a12]">
            {t("inquiry.statusPending")}
          </span>
        );
      case "in_progress":
        return (
          <span className="ds-badge">{t("inquiry.statusInProgress")}</span>
        );
      case "resolved":
        return (
          <span className="ds-badge ds-badge--green">
            {t("inquiry.statusResolved")}
          </span>
        );
      default:
        return null;
    }
  };

  if (!user)
    return (
      <div className="min-h-[60vh] bg-[#f7f8f2] flex items-center justify-center">
        <div
          role="status"
          aria-label={t("common.loading")}
          className="animate-spin rounded-full h-8 w-8 border-2 border-[#dde3da] border-t-[#176b57]"
        ></div>
      </div>
    );

  return (
    <div className="min-h-full bg-[#f7f8f2] text-[#142522] flex flex-col pb-24 font-body">
      {/* 내부 헤더 */}
      <header className="w-full">
        <div className="max-w-2xl mx-auto px-2 h-14 flex items-center justify-between sm:px-6">
          <button
            onClick={() => router.back()}
            aria-label={t("common.back")}
            className="ds-icon-btn !text-[#142522]"
          >
            <span aria-hidden="true" className="material-symbols-outlined">
              arrow_back
            </span>
          </button>
          <h1 className="text-[17px] font-bold text-[#142522]">
            {t("inquiry.pageTitle")}
          </h1>
          <div aria-hidden="true" className="w-11"></div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 pt-2 sm:px-8">
        {/* 탭 바 */}
        <nav className="ds-segment mb-6">
          <button
            onClick={() => setActiveTab("WRITE")}
            aria-pressed={activeTab === "WRITE"}
          >
            {t("inquiry.tabWrite")}
          </button>
          <button
            onClick={() => setActiveTab("HISTORY")}
            aria-pressed={activeTab === "HISTORY"}
          >
            {t("inquiry.tabHistory")}
          </button>
        </nav>

        {/* ── WRITE 탭 ── */}
        {activeTab === "WRITE" && (
          <>
            {/* 히어로 브랜딩 */}
            <section className="mb-6 flex flex-col items-start gap-6">
              <div className="flex items-center gap-4 w-full">
                <div className="flex-1">
                  <span className="text-[13px] font-bold text-[#176b57] mb-1 block">
                    Service Excellence
                  </span>
                  <h2 className="text-[22px] font-bold text-[#142522] leading-snug sm:text-[26px]">
                    How can we elevate your experience?
                  </h2>
                </div>
                <div className="flex-shrink-0">
                  <div className="w-[72px] h-[72px] rounded-[18px] bg-white border border-[#dde3da] flex items-center justify-center">
                    <svg
                      viewBox="0 0 96 96"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      aria-hidden="true"
                      className="w-16 h-16"
                    >
                      {/* 배경 원형 */}
                      <circle cx="48" cy="48" r="40" fill="#edf0e8" />
                      {/* 얼굴 */}
                      <circle cx="48" cy="44" r="18" fill="#fde8d8" />
                      {/* 헤드셋 밴드 */}
                      <path
                        d="M30 42 Q30 26 48 26 Q66 26 66 42"
                        stroke="#124c40"
                        strokeWidth="3.5"
                        fill="none"
                        strokeLinecap="round"
                      />
                      {/* 헤드셋 왼쪽 이어컵 */}
                      <rect
                        x="27"
                        y="40"
                        width="7"
                        height="10"
                        rx="3.5"
                        fill="#124c40"
                      />
                      {/* 헤드셋 오른쪽 이어컵 */}
                      <rect
                        x="62"
                        y="40"
                        width="7"
                        height="10"
                        rx="3.5"
                        fill="#124c40"
                      />
                      {/* 눈 */}
                      <circle cx="42" cy="43" r="2.5" fill="#2d3133" />
                      <circle cx="54" cy="43" r="2.5" fill="#2d3133" />
                      {/* 눈 하이라이트 */}
                      <circle cx="43" cy="42" r="1" fill="white" />
                      <circle cx="55" cy="42" r="1" fill="white" />
                      {/* 미소 */}
                      <path
                        d="M42 50 Q48 55 54 50"
                        stroke="#2d3133"
                        strokeWidth="2"
                        fill="none"
                        strokeLinecap="round"
                      />
                      {/* 마이크 암 */}
                      <path
                        d="M34 49 Q32 52 34 54"
                        stroke="#124c40"
                        strokeWidth="2.5"
                        fill="none"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </section>

            {/* 문의 폼 */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 카테고리 */}
              <div className="group">
                <label className="text-[15px] font-semibold text-[#142522] mb-2 block px-1">
                  {t("inquiry.categoryLabel")}{" "}
                  <span className="text-[#b42318]">*</span>
                </label>
                <div className="relative">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="ds-input appearance-none !pr-11 cursor-pointer"
                    required
                  >
                    <option value="" disabled>
                      {t("inquiry.categoryPlaceholder")}
                    </option>
                    <option value="ACCOUNT">
                      {t("inquiry.categoryAccount")}
                    </option>
                    <option value="PAYMENT">
                      {t("inquiry.categoryPayment")}
                    </option>
                    <option value="MATCHING">
                      {t("inquiry.categoryMatching")}
                    </option>
                    <option value="REPORT">
                      {t("inquiry.categoryReport")}
                    </option>
                    <option value="OTHER">{t("inquiry.categoryOther")}</option>
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#56665f]">
                    <span
                      aria-hidden="true"
                      className="material-symbols-outlined"
                    >
                      expand_more
                    </span>
                  </div>
                </div>
              </div>

              {/* 거래 ID (결제 카테고리만) */}
              {category === "PAYMENT" && (
                <div className="group">
                  <label className="text-[15px] font-semibold text-[#142522] mb-2 block px-1">
                    {t("inquiry.transactionIdLabel")}
                  </label>
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder={t("inquiry.transactionIdPlaceholder")}
                    className="ds-input placeholder:text-[#8a958f]"
                    maxLength={100}
                  />
                  <p className="text-[13px] text-[#56665f] mt-1.5 px-1">
                    {t("inquiry.transactionIdHint")}
                  </p>
                </div>
              )}

              {/* 제목 */}
              <div className="group">
                <label className="text-[15px] font-semibold text-[#142522] mb-2 block px-1">
                  {t("inquiry.titleLabel")}{" "}
                  <span className="text-[#b42318]">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t("inquiry.titlePlaceholder")}
                  className="ds-input placeholder:text-[#8a958f]"
                  required
                  maxLength={100}
                />
              </div>

              {/* 내용 */}
              <div className="group">
                <label className="text-[15px] font-semibold text-[#142522] mb-2 block px-1">
                  {t("inquiry.contentLabel")}{" "}
                  <span className="text-[#b42318]">*</span>
                </label>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={t("inquiry.contentPlaceholder")}
                  className="ds-input resize-none !min-h-[150px] placeholder:text-[#8a958f]"
                  required
                  minLength={10}
                />
              </div>

              {/* 사진 첨부 */}
              <div>
                <label className="text-[15px] font-semibold text-[#142522] mb-2 block px-1">
                  {t("inquiry.photoLabel")} ({t("inquiry.photoOptional")})
                </label>

                <div className="grid grid-cols-4 gap-3">
                  {/* 미리보기 이미지 */}
                  {imagePreviews.map((src, idx) => (
                    <div
                      key={idx}
                      className="aspect-square rounded-xl overflow-hidden relative group"
                    >
                      <img
                        src={src}
                        alt={`Attachment ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute right-0 top-0">
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          aria-label={`Remove attachment ${idx + 1}`}
                          className="flex h-11 w-11 items-center justify-center"
                        >
                          <span
                            aria-hidden="true"
                            className="material-symbols-outlined flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-[18px] text-white"
                          >
                            delete
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}

                  {/* 추가 버튼 슬롯 */}
                  {imageFiles.length < 5 && (
                    <>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleImageSelect}
                        className="hidden"
                        id="inquiry-image-input"
                      />
                      <label
                        htmlFor="inquiry-image-input"
                        className="aspect-square rounded-xl bg-white border-2 border-dashed border-[#c9d2c8] flex flex-col items-center justify-center group hover:bg-[#f7f8f2] cursor-pointer transition-all"
                      >
                        <span
                          aria-hidden="true"
                          className="material-symbols-outlined text-[#56665f] group-hover:text-[#176b57] transition-colors text-xl"
                        >
                          add_a_photo
                        </span>
                        <span className="text-[13px] mt-0.5 font-semibold text-[#56665f] group-hover:text-[#176b57] transition-colors">
                          Add
                        </span>
                      </label>
                    </>
                  )}
                </div>
              </div>

              {/* 제출 버튼 */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="ds-btn ds-btn--primary ds-btn--block !min-h-[52px]"
                >
                  {isSubmitting ? t("inquiry.submitting") : t("inquiry.submit")}
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined"
                  >
                    send
                  </span>
                </button>
                <p className="text-center text-[13px] text-[#56665f] mt-4 px-4 leading-relaxed">
                  {t("inquiry.formDesc")}
                </p>
              </div>
            </form>
          </>
        )}

        {/* ── HISTORY 탭 ── */}
        {activeTab === "HISTORY" && (
          <div className="pb-4">
            {loadingHistory ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <div className="w-8 h-8 border-2 border-[#dde3da] border-t-[#176b57] rounded-full animate-spin"></div>
                <p role="status" className="text-[#56665f] text-[15px]">
                  {t("inquiry.loadingHistory")}
                </p>
              </div>
            ) : inquiries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <div className="w-16 h-16 rounded-full bg-[#eef1ec] flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="material-symbols-outlined text-[#8a958f] text-3xl"
                  >
                    inbox
                  </span>
                </div>
                <p className="text-[#56665f] font-medium text-[15px]">
                  {t("inquiry.noInquiries")}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {inquiries.map((iq) => {
                  const isExpanded = expandedId === iq.id;
                  const catMap: Record<string, string> = {
                    ACCOUNT: t("inquiry.catAccount"),
                    PAYMENT: t("inquiry.catPayment"),
                    MATCHING: t("inquiry.catMatching"),
                    REPORT: t("inquiry.catReport"),
                    OTHER: t("inquiry.catOther"),
                  };
                  const catLabel = catMap[iq.category] || iq.category;
                  const imgs: string[] = Array.isArray(iq.image_urls)
                    ? iq.image_urls
                    : [];

                  return (
                    <div key={iq.id} className="ds-card overflow-hidden">
                      <div
                        onClick={() => setExpandedId(isExpanded ? null : iq.id)}
                        role="button"
                        tabIndex={0}
                        aria-expanded={isExpanded}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setExpandedId(isExpanded ? null : iq.id);
                          }
                        }}
                        className="p-4 cursor-pointer flex flex-col gap-2 hover:bg-[#f7f8f2] transition"
                      >
                        <div className="flex justify-between items-center w-full">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="ds-badge">{catLabel}</span>
                            <span className="text-[13px] text-[#56665f]">
                              {new Date(iq.created_at).toLocaleDateString()}
                            </span>
                            {imgs.length > 0 && (
                              <span className="text-[13px] text-[#56665f] flex items-center gap-0.5">
                                <span
                                  aria-hidden="true"
                                  className="material-symbols-outlined text-[15px]"
                                >
                                  attach_file
                                </span>
                                {imgs.length}
                              </span>
                            )}
                          </div>
                          <StatusBadge status={iq.status} />
                        </div>
                        <div className="flex justify-between items-center w-full">
                          <h3 className="font-bold text-[#142522] line-clamp-1 flex-1 pr-3 text-base">
                            {iq.title}
                          </h3>
                          <span
                            aria-hidden="true"
                            className="material-symbols-outlined text-[#56665f] text-[22px] transition-transform duration-200"
                            style={{
                              transform: isExpanded ? "rotate(180deg)" : "none",
                            }}
                          >
                            expand_more
                          </span>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="bg-[#f7f8f2] px-4 pb-4 pt-3 border-t border-[#eef1ec] space-y-4">
                          <div>
                            <span className="text-[13px] font-semibold text-[#56665f] mb-1.5 block">
                              {t("inquiry.myQuestion")}
                            </span>
                            <p className="text-[#2f3f3a] text-[15px] whitespace-pre-wrap leading-relaxed">
                              {iq.content}
                            </p>

                            {imgs.length > 0 && (
                              <div className="flex flex-wrap gap-2 mt-3">
                                {imgs
                                  .filter((u: string) => /^https:\/\//i.test(u))
                                  .map((url: string, idx: number) => (
                                    <a
                                      key={idx}
                                      href={url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                    >
                                      <img
                                        src={url}
                                        alt={`Attachment ${idx + 1}`}
                                        className="w-20 h-20 object-cover rounded-xl border border-[#d8dfd7] hover:opacity-80 transition"
                                      />
                                    </a>
                                  ))}
                              </div>
                            )}
                          </div>

                          {iq.status === "resolved" && iq.admin_reply && (
                            <div className="bg-[#f1f8f3] border border-[#cfe3d7] rounded-[14px] p-4">
                              <div className="flex items-center gap-2 mb-2">
                                <span
                                  aria-hidden="true"
                                  className="material-symbols-outlined text-[#176b57] text-lg"
                                  style={{ fontVariationSettings: "'FILL' 1" }}
                                >
                                  support_agent
                                </span>
                                <span className="text-[13px] font-bold text-[#176b57]">
                                  {t("inquiry.adminReply")}
                                </span>
                              </div>
                              <div
                                className="text-[#142522] text-[15px] whitespace-pre-wrap leading-relaxed border-t border-[#cfe3d7] pt-2"
                                dangerouslySetInnerHTML={{
                                  __html: iq.admin_reply,
                                }}
                              />
                              {Array.isArray(iq.admin_reply_images) &&
                                iq.admin_reply_images.length > 0 && (
                                  <div className="flex flex-wrap gap-2 mt-3">
                                    {iq.admin_reply_images
                                      .filter((u: string) =>
                                        /^https:\/\//i.test(u),
                                      )
                                      .map((url: string, idx: number) => (
                                        <a
                                          key={idx}
                                          href={url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                        >
                                          <img
                                            src={url}
                                            alt={`Reply Attachment ${idx + 1}`}
                                            className="w-20 h-20 object-cover rounded-xl border border-[#176b57]/20 hover:opacity-80 transition"
                                          />
                                        </a>
                                      ))}
                                  </div>
                                )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function InquiryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] bg-[#f7f8f2] flex items-center justify-center">
          <div
            role="status"
            aria-label="Loading"
            className="animate-spin rounded-full h-8 w-8 border-2 border-[#dde3da] border-t-[#176b57]"
          ></div>
        </div>
      }
    >
      <InquiryContent />
    </Suspense>
  );
}
