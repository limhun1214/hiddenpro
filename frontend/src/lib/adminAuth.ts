// src/lib/adminAuth.ts
import { createBrowserClient } from "@supabase/ssr";

export type AdminRole = "ADMIN" | "ADMIN_OPERATION" | "ADMIN_VIEWER";

export async function getAdminRoleAsync(): Promise<AdminRole | null> {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  // 관리자 여부는 내 users 행(RLS 로 본인 행만 읽기 가능)으로 판단한다.
  // user_metadata 는 사용자가 직접 고칠 수 있어 신뢰하지 않는다.
  const { data: row } = await supabase
    .from("users")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  const role = String(row?.role ?? "").toUpperCase();
  if (["ADMIN", "ADMIN_OPERATION", "ADMIN_VIEWER"].includes(role)) {
    return role as AdminRole;
  }
  return null;
}

// 마스킹 유틸 함수 — ADMIN_VIEWER 등급일 때만 개인정보 마스킹 적용
export function maskPrivateInfo(value: string, role: AdminRole): string {
  if (role !== "ADMIN_VIEWER") return value;
  if (!value) return value;
  if (value.includes("@")) {
    // 이메일 마스킹: ab***@gmail.com
    const [local, domain] = value.split("@");
    return local.slice(0, 2) + "***@" + domain;
  }
  // 전화번호 마스킹: 010-****-1234
  if (value.match(/^[0-9+\-\s]{8,}$/)) {
    return value.slice(0, 3) + "-****-" + value.slice(-4);
  }
  return value;
}
