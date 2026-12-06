import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 정적 파일 즉시 우회
  if (pathname.startsWith("/_next") || pathname.includes(".")) {
    return NextResponse.next();
  }

  const isProfileRoute = pathname.startsWith("/profile");
  const isAdminRoute = pathname.startsWith("/admin");
  const isChatRoute = pathname.startsWith("/chat");
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const isProProfileRoute =
    pathname.startsWith("/pro/") &&
    uuidRegex.test(pathname.split("/")[2] || "");
  const isProRoute = pathname.startsWith("/pro/") && !isProProfileRoute;
  const isCustomerRoute = pathname.startsWith("/customer");
  const isProtectedRoute =
    isProfileRoute ||
    isAdminRoute ||
    isChatRoute ||
    isProRoute ||
    isCustomerRoute;

  if (!isProtectedRoute) {
    return NextResponse.next();
  }

  const response = NextResponse.next({ request: { headers: request.headers } });

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              request.cookies.set(name, value);
              response.cookies.set(name, value, options);
            });
          },
        },
      },
    );

    // getSession()은 네트워크 요청 없이 쿠키에서 JWT를 로컬 파싱만 수행 (O(1))
    const {
      data: { session },
    } = await supabase.auth.getSession();

    console.log(
      "[MW_DEBUG]",
      pathname,
      "session:",
      !!session,
      "role:",
      session?.user?.app_metadata?.role ||
        session?.user?.user_metadata?.role ||
        "NO_ROLE",
    );

    if (!session) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/";
      loginUrl.searchParams.set("login", "true");
      return NextResponse.redirect(loginUrl);
    }

    const user = session.user;
    // app_metadata 는 서버(DB)만 바꿀 수 있어 신뢰한다. user_metadata 는 사용자가 고칠 수 있다.
    const appRole = user?.app_metadata?.role
      ? String(user.app_metadata.role).toUpperCase()
      : null;
    // 화면 안내(PRO/CUSTOMER 이동)용 역할: app_metadata 우선, 없으면 user_metadata (보안 판단에는 쓰지 않음)
    const role = String(
      appRole || user?.user_metadata?.role || "CUSTOMER",
    ).toUpperCase();
    const status = String(
      user?.app_metadata?.status || user?.user_metadata?.status || "ACTIVE",
    ).toUpperCase();

    if (status === "SUSPENDED") {
      const suspUrl = request.nextUrl.clone();
      suspUrl.pathname = "/";
      suspUrl.searchParams.set("suspended", "true");
      return NextResponse.redirect(suspUrl);
    }

    if (status === "DELETED") {
      await supabase.auth.signOut();
      return NextResponse.redirect(new URL("/?withdrawn=true", request.url));
    }

    if (
      isAdminRoute &&
      !(
        appRole !== null &&
        ["ADMIN", "ADMIN_OPERATION", "ADMIN_VIEWER"].includes(appRole)
      )
    ) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    if (isProRoute && role !== "PRO" && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", request.url));
    }

    if (role === "CUSTOMER" && (isProRoute || isAdminRoute)) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    return response;
  } catch (e) {
    console.error("Middleware Crash:", e);
    return response;
  }
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|api/public|auth/callback|auth/complete|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
