// 앱 상단바·하단 탭 전용 아이콘.
// 같은 24px 격자, 1.75 선 두께, 둥근 끝으로 직접 그렸다.
// 기본은 선 모양이고, 현재 화면(active)이면 같은 모양을 채워서 보여 준다.
// 글꼴 아이콘이 아니라 SVG라서 아이콘 글꼴을 받기 전에도 바로 보인다.

export type AppIconName =
  | "home"
  | "request"
  | "quotes"
  | "chat"
  | "profile"
  | "requests"
  | "bell"
  | "wallet";

type Props = {
  name: AppIconName;
  active?: boolean;
  size?: number;
  className?: string;
};

// 채운 모양 안쪽 선은 바탕(흰색) 색으로 그려 구멍처럼 보이게 한다.
const INNER_ON_FILL = "#fff";

export default function AppIcon({
  name,
  active = false,
  size = 24,
  className,
}: Props) {
  const fill = active ? "currentColor" : "none";
  const inner = active ? INNER_ON_FILL : "currentColor";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {name === "home" && (
        <path
          fill={fill}
          d="M3.75 10.4 12 3.9l8.25 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-4.75a1.25 1.25 0 0 0-1.25-1.25h-3.5A1.25 1.25 0 0 0 9 15.75v4.75H5.25a1.5 1.5 0 0 1-1.5-1.5z"
        />
      )}

      {name === "request" && (
        <>
          <rect
            fill={fill}
            x="3.75"
            y="3.75"
            width="16.5"
            height="16.5"
            rx="5"
          />
          <path stroke={inner} d="M12 8.25v7.5M8.25 12h7.5" />
        </>
      )}

      {name === "quotes" && (
        <>
          <path
            fill={fill}
            d="M7 3.75h6.4c.4 0 .78.16 1.06.44l4.35 4.35c.28.28.44.66.44 1.06V19a1.75 1.75 0 0 1-1.75 1.75H7A1.75 1.75 0 0 1 5.25 19V5.5A1.75 1.75 0 0 1 7 3.75z"
          />
          <path stroke={inner} d="M8.75 12.75h6.5M8.75 16.25h4" />
        </>
      )}

      {name === "chat" && (
        <path
          fill={fill}
          d="M12 4.25c4.56 0 8.25 3.05 8.25 6.95S16.56 18.15 12 18.15c-.86 0-1.69-.1-2.47-.3L5.2 19.9l1.12-3.45C4.86 15.2 3.75 13.3 3.75 11.2 3.75 7.3 7.44 4.25 12 4.25z"
        />
      )}

      {name === "profile" && (
        <>
          <circle fill={fill} cx="12" cy="8.25" r="3.75" />
          <path
            fill={fill}
            d="M4.75 19.6c.7-3.4 3.66-5.6 7.25-5.6s6.55 2.2 7.25 5.6a.8.8 0 0 1-.79.9H5.54a.8.8 0 0 1-.79-.9z"
          />
        </>
      )}

      {name === "requests" && (
        <>
          <path
            fill={fill}
            d="M3.75 13.25 6.1 6.1A2 2 0 0 1 8 4.75h8a2 2 0 0 1 1.9 1.35l2.35 7.15v5.25a1.75 1.75 0 0 1-1.75 1.75h-13a1.75 1.75 0 0 1-1.75-1.75z"
          />
          {/* 채운 모양에서는 선이 가장자리를 파먹지 않게 안쪽에서 끝낸다. */}
          <path
            stroke={inner}
            d={
              active
                ? "M6.1 13.25h1.75L9 15.5h6l1.15-2.25h1.75"
                : "M3.75 13.25h4.1L9 15.5h6l1.15-2.25h4.1"
            }
          />
        </>
      )}

      {name === "bell" && (
        <>
          <path
            fill={fill}
            d="M12 3.75a5.75 5.75 0 0 0-5.75 5.75v3.6l-1.6 2.95a.75.75 0 0 0 .66 1.1h13.38a.75.75 0 0 0 .66-1.1l-1.6-2.95V9.5A5.75 5.75 0 0 0 12 3.75z"
          />
          <path d="M9.75 19.75a2.4 2.4 0 0 0 4.5 0" />
        </>
      )}

      {name === "wallet" && (
        <>
          <path d="M6.75 6.25 15.6 3.9a1.5 1.5 0 0 1 1.9 1.45v.9" />
          <rect
            fill={fill}
            x="3.75"
            y="6.25"
            width="16.5"
            height="13.5"
            rx="3"
          />
          {active ? (
            <circle
              fill={INNER_ON_FILL}
              stroke="none"
              cx="16.5"
              cy="13"
              r="1.4"
            />
          ) : (
            <path d="M20.25 11h-3.5a2 2 0 0 0 0 4h3.5" />
          )}
        </>
      )}
    </svg>
  );
}
