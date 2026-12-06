import { SERVICE_CATALOG } from "@/lib/serviceCatalog";

/**
 * 한글 카테고리 이름(categories.name / depth2 / depth1) -> 영어 이름.
 * 정적 카탈로그(serviceCatalog.ts)로 만들어 네트워크 호출이 없다.
 * 요청서의 service_type / dynamic_answers 값은 한글로 저장되므로 영어 화면에서 이 함수로 바꾼다.
 */
const KO_TO_EN: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const g of SERVICE_CATALOG) {
    if (g.depth1 && g.depth1En) map[g.depth1] = g.depth1En;
    for (const s of g.services) {
      if (s.depth2 && s.depth2En && !map[s.depth2]) map[s.depth2] = s.depth2En;
      if (s.name && s.nameEn) map[s.name] = s.nameEn;
    }
  }
  return map;
})();

export function localizeServiceName(
  value: string | null | undefined,
  locale: string,
): string {
  if (!value) return "";
  if (locale !== "en") return value;
  return KO_TO_EN[value.trim()] ?? value;
}
