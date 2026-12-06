// 지역 값 화면 표시용 도우미
// DB에는 "전체, 전체" / "Metro Manila, Makati" 같은 원본이 그대로 저장된다.
// 고객·고수 화면은 영어가 기본이므로 "전체"만 화면 언어의 문구로 바꾸고,
// 같은 말이 연달아 나오면 한 번만 보여 준다. (DB 값과 비교 로직은 건드리지 않는다)
export const REGION_ALL_VALUE = "전체";

export function formatRegionLabel(
  region: string | null | undefined,
  allLabel: string,
): string {
  if (!region) return "";
  const parts = region
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => (part === REGION_ALL_VALUE ? allLabel : part));
  return parts.filter((part, i) => i === 0 || part !== parts[i - 1]).join(", ");
}
