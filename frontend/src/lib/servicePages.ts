/**
 * 서비스 소개 페이지(/services/[slug]) 본문 — 서버 컴포넌트 전용 한/영 데이터
 *
 * 긴 본문을 messages/*.json에 넣으면 NextIntlClientProvider가 모든 화면의 브라우저로
 * 함께 보내므로, 본문은 이 모듈에 두고 서버에서만 읽는다(2026-12-06 디렉터 승인).
 * 버튼·제목 같은 공통 라벨은 messages의 `servicePages` 네임스페이스를 쓴다.
 *
 * 규칙
 * - 가격·평점·고수 수 같은 숫자를 지어내지 않는다.
 * - `nameEn`은 categories.name_en과 정확히 같아야 한다.
 *   `node scripts/generate_seo_catalog.mjs`가 활성 서비스인지 검사하고 sitemap을 만든다.
 * - 각 항목은 `slug` 바로 다음 줄에 `nameEn`을 둔다(생성 스크립트가 이 순서로 읽음).
 */
import {
  SERVICE_CATALOG,
  type CatalogGroup,
  type CatalogService,
} from "@/lib/serviceCatalog";

export type Lang = "en" | "ko";

export interface Localized {
  en: string;
  ko: string;
}

export interface LocalizedList {
  en: string[];
  ko: string[];
}

export interface ServiceFaq {
  q: Localized;
  a: Localized;
}

export interface ServicePage {
  slug: string;
  /** categories.name_en */
  nameEn: string;
  title: Localized;
  metaTitle: Localized;
  metaDescription: Localized;
  intro: Localized;
  included: LocalizedList;
  priceFactors: LocalizedList;
  tips: LocalizedList;
  faqs: ServiceFaq[];
}

export function toLang(locale: string): Lang {
  return locale === "ko" ? "ko" : "en";
}

export const SERVICE_PAGES: ServicePage[] = [
  {
    slug: "aircon-cleaning",
    nameEn: "Split / Wall-mounted AC Deep Cleaning",
    title: { en: "Aircon Cleaning", ko: "에어컨 청소" },
    metaTitle: {
      en: "Aircon Cleaning in the Philippines",
      ko: "에어컨 청소 견적 비교",
    },
    metaDescription: {
      en: "Compare free quotes from local pros for split-type or wall-mounted aircon cleaning, from general cleaning to chemical wash. Post one request on HiddenPro.",
      ko: "벽걸이·스플릿형 에어컨 청소를 동네 전문가에게 맡기세요. 일반 세척부터 약품 세척까지 무료로 견적을 비교할 수 있습니다.",
    },
    intro: {
      en: "Regular cleaning keeps your aircon cooling well, cuts power use and removes the dust and mold that build up in the coils. Tell us your unit type and how many units you have, and local pros will send quotes you can compare.",
      ko: "에어컨을 주기적으로 청소하면 냉방이 잘 되고 전기도 덜 들며, 코일에 쌓인 먼지와 곰팡이를 없앨 수 있습니다. 기종과 대수를 알려 주시면 동네 전문가들이 비교할 수 있는 견적을 보내 드립니다.",
    },
    included: {
      en: [
        "Cleaning the filters, front cover and blower wheel",
        "Washing the indoor coil with water or a cleaning solution (chemical wash)",
        "Cleaning the outdoor unit's coil and fan",
        "Checking and clearing the drain line to stop water leaks",
        "A quick check of cooling performance after cleaning",
      ],
      ko: [
        "필터·전면 커버·송풍 팬 청소",
        "실내기 코일 물 세척 또는 세정액 세척(약품 세척)",
        "실외기 코일과 팬 청소",
        "배수관 점검과 막힘 제거로 물 샘 방지",
        "청소 후 냉방 상태 간단 점검",
      ],
    },
    priceFactors: {
      en: [
        "Unit type and size (horsepower)",
        "General cleaning or a full chemical wash or pull-out cleaning",
        "Number of units in one visit",
        "Where the outdoor unit is installed and how easy it is to reach",
      ],
      ko: [
        "기종과 용량(마력)",
        "일반 세척인지, 약품 세척이나 분해 세척인지",
        "한 번에 청소할 대수",
        "실외기 설치 위치와 작업 난이도",
      ],
    },
    tips: {
      en: [
        "Ask whether the price covers both the indoor and the outdoor unit.",
        "Check which cleaning method they use and whether they bring their own equipment.",
        "Ask what happens if they find a gas leak or a part that needs replacing.",
        "Read reviews from customers who booked the same service.",
      ],
      ko: [
        "실내기와 실외기가 모두 포함된 가격인지 물어보세요.",
        "어떤 방법으로 세척하는지, 장비를 직접 가져오는지 확인하세요.",
        "가스 누설이나 부품 교체가 필요하면 어떻게 하는지 물어보세요.",
        "같은 서비스를 맡긴 고객의 리뷰를 확인하세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "How often should I have my aircon cleaned?",
          ko: "에어컨은 얼마나 자주 청소해야 하나요?",
        },
        a: {
          en: "Many households clean their units every 3 to 6 months, and more often if the unit runs all day or the area is dusty. A pro can suggest a schedule after seeing your unit.",
          ko: "보통 3~6개월마다 청소하고, 하루 종일 켜 두거나 먼지가 많은 곳이면 더 자주 합니다. 전문가가 기기를 보고 알맞은 주기를 알려 드릴 수 있어요.",
        },
      },
      {
        q: {
          en: "What is the difference between general cleaning and a chemical wash?",
          ko: "일반 세척과 약품 세척은 어떻게 다른가요?",
        },
        a: {
          en: "General cleaning removes dust from the filters, cover and coils. A chemical wash uses a cleaning solution to remove heavy dirt and mold inside the coil, and usually takes longer.",
          ko: "일반 세척은 필터·커버·코일의 먼지를 없애는 작업이고, 약품 세척은 세정액으로 코일 안의 심한 때와 곰팡이까지 없애는 작업이라 시간이 더 걸립니다.",
        },
      },
    ],
  },
  {
    slug: "aircon-repair",
    nameEn: "AC Repair & Refrigerant Recharge",
    title: {
      en: "Aircon Repair and Freon Recharge",
      ko: "에어컨 수리·냉매 충전",
    },
    metaTitle: {
      en: "Aircon Repair and Freon Recharge",
      ko: "에어컨 수리·냉매 충전 견적 비교",
    },
    metaDescription: {
      en: "Aircon not cooling, leaking or making noise? Compare free quotes from local technicians for aircon repair and freon (refrigerant) recharge on HiddenPro.",
      ko: "에어컨이 시원하지 않거나 물이 새거나 소리가 나나요? 에어컨 수리와 냉매 충전 견적을 동네 기술자에게 무료로 비교해 보세요.",
    },
    intro: {
      en: "When an aircon stops cooling, the cause can be a refrigerant leak, a faulty capacitor, a dirty coil or a control problem. A technician finds the cause first, then explains the repair. Describe the symptoms and your unit, and compare quotes from local technicians.",
      ko: "에어컨이 시원하지 않은 원인은 냉매 누설, 부품(커패시터) 고장, 코일 오염, 제어 장치 문제 등 다양합니다. 기술자가 먼저 원인을 찾은 뒤 수리 방법을 설명합니다. 증상과 기종을 알려 주시고 동네 기술자의 견적을 비교해 보세요.",
    },
    included: {
      en: [
        "Checking why the unit is not cooling, leaking water or making noise",
        "Leak testing before adding refrigerant",
        "Refrigerant (freon) recharge suited to your unit",
        "Replacing parts such as capacitors, fan motors or thermostats",
        "Testing the unit after the repair",
      ],
      ko: [
        "냉방 불량·물 샘·소음 원인 점검",
        "냉매 보충 전 누설 검사",
        "기기에 맞는 냉매 충전",
        "커패시터·팬 모터·온도 조절기 등 부품 교체",
        "수리 후 작동 시험",
      ],
    },
    priceFactors: {
      en: [
        "What is causing the problem and which parts are needed",
        "Type and amount of refrigerant your unit uses",
        "Unit type, size and brand",
        "Whether the unit has to be pulled out or taken to a shop",
      ],
      ko: [
        "고장 원인과 필요한 부품",
        "기기가 쓰는 냉매 종류와 양",
        "기종·용량·브랜드",
        "기기를 떼어 내거나 매장으로 가져가야 하는지",
      ],
    },
    tips: {
      en: [
        "Ask if there is a fee for checking the unit and whether it is deducted from the repair.",
        "If you need a recharge, ask them to find and fix the leak first, or the gas will run out again.",
        "Ask for a warranty on the repair and on new parts.",
        "Include the brand, model and symptoms in your request for a more accurate quote.",
      ],
      ko: [
        "점검비가 있는지, 수리를 맡기면 빠지는지 물어보세요.",
        "냉매 충전이 필요하면 누설부터 찾아 고쳐 달라고 하세요. 그렇지 않으면 다시 빠집니다.",
        "수리와 새 부품에 대한 보증을 확인하세요.",
        "요청서에 브랜드·모델·증상을 적으면 견적이 더 정확해집니다.",
      ],
    },
    faqs: [
      {
        q: {
          en: "Why does my aircon run but not cool?",
          ko: "에어컨이 돌아가는데 시원하지 않은 이유는 뭔가요?",
        },
        a: {
          en: "Common causes are a dirty filter or coil, low refrigerant from a leak, or a failing capacitor or compressor. Cleaning fixes some cases, but a technician needs to check the unit to be sure.",
          ko: "필터나 코일 오염, 누설로 인한 냉매 부족, 커패시터나 압축기 고장이 흔한 원인입니다. 청소로 해결되는 경우도 있지만, 정확한 원인은 기술자가 직접 확인해야 합니다.",
        },
      },
      {
        q: {
          en: "Is it worth repairing an old aircon?",
          ko: "오래된 에어컨도 고칠 만한가요?",
        },
        a: {
          en: "It depends on the part that failed and the unit's age. Ask the technician to compare the repair cost with replacing the unit before you decide.",
          ko: "고장 난 부품과 사용 연수에 따라 다릅니다. 결정하기 전에 수리비와 교체 비용을 비교해 달라고 기술자에게 물어보세요.",
        },
      },
    ],
  },
  {
    slug: "house-cleaning",
    nameEn: "Regular / Residential Cleaning",
    title: { en: "House Cleaning", ko: "가정 청소" },
    metaTitle: {
      en: "House and Condo Cleaning in the Philippines",
      ko: "가정·콘도 청소 견적 비교",
    },
    metaDescription: {
      en: "Book house or condo cleaning with local cleaners. Compare free quotes for regular or deep cleaning and choose the cleaner that fits your schedule on HiddenPro.",
      ko: "집이나 콘도 청소를 동네 청소 전문가에게 맡기세요. 정기 청소와 대청소 견적을 무료로 비교하고 일정에 맞는 분을 고를 수 있습니다.",
    },
    intro: {
      en: "Whether you need a one-time general cleaning or a regular schedule, tell us the size of your home and what needs attention. Cleaners in your area send quotes, and you can ask questions in chat before you book.",
      ko: "한 번만 대청소가 필요하든 정기적으로 맡기고 싶든, 집 크기와 신경 써야 할 곳을 알려 주세요. 근처 청소 전문가가 견적을 보내고, 정하기 전에 채팅으로 물어볼 수 있습니다.",
    },
    included: {
      en: [
        "Sweeping, mopping and vacuuming floors",
        "Dusting and wiping furniture, shelves and surfaces",
        "Cleaning the kitchen, including counters, sink and stove top",
        "Cleaning bathrooms: toilet, sink, shower and tiles",
        "Taking out the trash and tidying rooms",
      ],
      ko: [
        "바닥 쓸기·닦기·청소기",
        "가구·선반·표면 먼지 닦기",
        "주방 조리대·싱크대·가스레인지 위 청소",
        "화장실 변기·세면대·샤워 공간·타일 청소",
        "쓰레기 배출과 방 정리",
      ],
    },
    priceFactors: {
      en: [
        "Size of your home and the number of rooms and bathrooms",
        "Regular cleaning or a one-time deep clean",
        "Number of cleaners and hours needed",
        "Whether cleaning supplies and equipment are included",
      ],
      ko: [
        "집 크기, 방·화장실 수",
        "정기 청소인지 1회 대청소인지",
        "필요한 인원과 시간",
        "청소 도구·세제 포함 여부",
      ],
    },
    tips: {
      en: [
        "Agree on a checklist of rooms and tasks before the day.",
        "Ask whether they bring their own supplies or use yours.",
        "For condos, check if your building needs a gate pass or visitor registration.",
        "Choose cleaners with reviews from customers they were matched with.",
      ],
      ko: [
        "청소할 공간과 작업 목록을 미리 정하세요.",
        "도구·세제를 가져오는지, 집에 있는 것을 쓰는지 물어보세요.",
        "콘도라면 출입증이나 방문자 등록이 필요한지 확인하세요.",
        "실제로 매칭된 고객의 리뷰가 있는 분을 고르세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "How long does a house cleaning take?",
          ko: "집 청소는 얼마나 걸리나요?",
        },
        a: {
          en: "A small condo unit can take a few hours, while a larger house or a deep clean can take most of the day or need more than one cleaner. Share your home size to get an accurate estimate.",
          ko: "작은 콘도는 몇 시간이면 되지만, 큰 집이나 대청소는 하루 가까이 걸리거나 여러 명이 필요할 수 있습니다. 집 크기를 알려 주시면 정확히 안내받을 수 있어요.",
        },
      },
      {
        q: {
          en: "Do I need to be at home during the cleaning?",
          ko: "청소하는 동안 집에 있어야 하나요?",
        },
        a: {
          en: "It is up to you. Many customers stay home for the first visit, then agree with the cleaner on how to give access for later visits.",
          ko: "정하기 나름입니다. 처음에는 집에 있고, 다음 방문부터 출입 방법을 청소 전문가와 정하는 고객이 많습니다.",
        },
      },
    ],
  },
  {
    slug: "move-in-cleaning",
    nameEn: "Move-in Deep Cleaning",
    title: { en: "Move-in Deep Cleaning", ko: "입주 대청소" },
    metaTitle: {
      en: "Move-in and Post-construction Cleaning",
      ko: "입주·공사 후 청소 견적 비교",
    },
    metaDescription: {
      en: "Moving into a new condo or house? Compare free quotes for move-in and post-construction deep cleaning from local pros on HiddenPro.",
      ko: "새 콘도나 집에 들어가시나요? 입주 청소와 공사 후 대청소 견적을 동네 전문가에게 무료로 비교해 보세요.",
    },
    intro: {
      en: "Before you move in, an empty unit is the easiest to clean thoroughly. Pros remove construction dust, grime left by previous occupants and stains in the kitchen and bathrooms, so your new home is ready on day one.",
      ko: "짐이 들어오기 전 빈 집일 때가 구석구석 청소하기 가장 좋습니다. 공사 먼지, 이전 거주자의 묵은 때, 주방과 화장실 얼룩을 없애 첫날부터 바로 지낼 수 있게 해 드립니다.",
    },
    included: {
      en: [
        "Removing dust and cement residue after construction or renovation",
        "Cleaning inside cabinets, closets and drawers",
        "Deep cleaning the kitchen and bathrooms, including tiles and grout",
        "Cleaning windows, window tracks, doors and switches",
        "Wiping walls, baseboards and floors",
      ],
      ko: [
        "공사·리모델링 후 먼지와 시멘트 가루 제거",
        "수납장·옷장·서랍 안 청소",
        "주방·화장실 타일과 줄눈까지 대청소",
        "창문·창틀 레일·문·스위치 청소",
        "벽·걸레받이·바닥 닦기",
      ],
    },
    priceFactors: {
      en: [
        "Floor area and number of rooms",
        "How dirty the unit is, for example right after construction",
        "Extra tasks such as outside windows or appliance cleaning",
        "Number of cleaners and equipment needed",
      ],
      ko: [
        "면적과 방 수",
        "공사 직후처럼 오염된 정도",
        "바깥 유리창·가전 청소 같은 추가 작업",
        "필요한 인원과 장비",
      ],
    },
    tips: {
      en: [
        "Book the cleaning before your furniture arrives.",
        "Check with your building admin about allowed work hours and gate passes.",
        "Ask whether the quote includes inside cabinets and windows.",
        "Walk through the unit with the pro before they leave.",
      ],
      ko: [
        "가구가 들어오기 전으로 예약하세요.",
        "관리사무소에 작업 가능 시간과 출입증을 확인하세요.",
        "수납장 안과 창문이 견적에 포함되는지 물어보세요.",
        "작업이 끝나면 전문가와 함께 둘러보며 확인하세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "When should I schedule move-in cleaning?",
          ko: "입주 청소는 언제 하는 게 좋나요?",
        },
        a: {
          en: "Ideally after any renovation is finished and before furniture is delivered, so every surface can be reached.",
          ko: "공사가 모두 끝난 뒤, 가구가 들어오기 전이 가장 좋습니다. 그래야 모든 곳을 청소할 수 있어요.",
        },
      },
      {
        q: {
          en: "Is move-in cleaning different from regular cleaning?",
          ko: "입주 청소는 일반 청소와 다른가요?",
        },
        a: {
          en: "Yes. It covers places regular cleaning usually skips, such as inside cabinets, window tracks and construction dust, so it usually takes longer.",
          ko: "네. 수납장 안, 창틀 레일, 공사 먼지처럼 일반 청소에서 보통 빠지는 곳까지 하므로 시간이 더 걸립니다.",
        },
      },
    ],
  },
  {
    slug: "pest-control",
    nameEn: "General Pest Control",
    title: { en: "Pest Control", ko: "해충 방역" },
    metaTitle: {
      en: "Pest Control Services in the Philippines",
      ko: "해충 방역 견적 비교",
    },
    metaDescription: {
      en: "Get rid of cockroaches, ants, rats and other pests at home or in your business. Compare free quotes from local pest control pros on HiddenPro.",
      ko: "집이나 가게의 바퀴벌레·개미·쥐 같은 해충을 없애세요. 동네 방역 전문가의 견적을 무료로 비교할 수 있습니다.",
    },
    intro: {
      en: "Pests spread quickly in warm, humid weather. A pest control pro identifies the pest and where it comes from, treats the problem and tells you how to keep it from coming back.",
      ko: "덥고 습한 날씨에는 해충이 빨리 퍼집니다. 방역 전문가는 해충 종류와 들어오는 곳을 찾아 처리하고, 다시 생기지 않도록 관리 방법을 알려 줍니다.",
    },
    included: {
      en: [
        "Inspection to identify the pest and where it is coming from",
        "Treatment such as spraying, baiting or misting, depending on the pest",
        "Treating hiding spots like kitchens, drains and storage areas",
        "Advice on sealing entry points and keeping pests away",
        "Follow-up visits, if included in the quote",
      ],
      ko: [
        "해충 종류와 유입 경로 점검",
        "해충에 맞는 분무·먹이약(베이트)·연무 처리",
        "주방·배수구·창고 같은 은신처 처리",
        "유입 경로 막기와 예방 방법 안내",
        "견적에 포함된 경우 재방문 점검",
      ],
    },
    priceFactors: {
      en: [
        "Type of pest and how severe the problem is",
        "Size of the area to treat",
        "Treatment method and products used",
        "One-time treatment or a regular service plan",
      ],
      ko: [
        "해충 종류와 심각한 정도",
        "처리할 면적",
        "처리 방법과 약제",
        "1회 처리인지 정기 관리인지",
      ],
    },
    tips: {
      en: [
        "Ask which products they use and whether they are safe around children and pets.",
        "Ask how long you need to stay out of treated rooms.",
        "Check whether follow-up visits or re-treatment are included.",
        "For termites, choose a pro who does a proper inspection first.",
      ],
      ko: [
        "어떤 약제를 쓰는지, 아이와 반려동물에게 안전한지 물어보세요.",
        "처리한 방에 얼마 동안 들어가면 안 되는지 확인하세요.",
        "재방문이나 재처리가 포함되는지 확인하세요.",
        "흰개미는 먼저 제대로 점검해 주는 전문가를 고르세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "How long does pest control take to work?",
          ko: "방역 효과는 언제 나타나나요?",
        },
        a: {
          en: "Some treatments work within days, while baits for cockroaches or ants can take a week or more to reach the whole colony. Your pro will tell you what to expect.",
          ko: "며칠 만에 효과가 나는 처리도 있지만, 바퀴벌레·개미용 먹이약은 무리 전체에 퍼지기까지 일주일 이상 걸리기도 합니다. 전문가가 예상 기간을 알려 드립니다.",
        },
      },
      {
        q: {
          en: "Do I need to leave my home during treatment?",
          ko: "처리하는 동안 집을 비워야 하나요?",
        },
        a: {
          en: "It depends on the method. For spraying or misting you may need to stay out for a few hours. Ask the pro before the visit.",
          ko: "방법에 따라 다릅니다. 분무나 연무 처리는 몇 시간 자리를 비워야 할 수 있으니 방문 전에 전문가에게 물어보세요.",
        },
      },
    ],
  },
  {
    slug: "house-moving",
    nameEn: "Residential Moving",
    title: { en: "House Moving (Lipat-bahay)", ko: "가정 이사" },
    metaTitle: {
      en: "House Moving Services (Lipat-bahay)",
      ko: "가정 이사 견적 비교",
    },
    metaDescription: {
      en: "Moving to a new home? Compare free quotes from local movers for trucks, helpers and packing, and plan your lipat-bahay with HiddenPro.",
      ko: "이사하시나요? 트럭·인부·포장까지 동네 이삿짐 업체 견적을 무료로 비교하고 이사를 준비하세요.",
    },
    intro: {
      en: "A smooth move starts with the right truck and enough helpers. Tell us what you are moving, the pick-up and drop-off locations and your preferred date, and compare quotes from local movers.",
      ko: "순조로운 이사는 알맞은 트럭과 충분한 인원에서 시작합니다. 옮길 짐, 출발지와 도착지, 원하는 날짜를 알려 주시고 동네 이삿짐 업체의 견적을 비교해 보세요.",
    },
    included: {
      en: [
        "A truck or van sized to your load",
        "Helpers for loading and unloading",
        "Packing materials and wrapping for furniture, if requested",
        "Taking apart and reassembling furniture, if requested",
        "Transport from your old home to the new one",
      ],
      ko: [
        "짐 양에 맞는 트럭·밴",
        "싣고 내리는 인부",
        "요청 시 포장재와 가구 포장",
        "요청 시 가구 분해·조립",
        "이전 집에서 새 집까지 운송",
      ],
    },
    priceFactors: {
      en: [
        "Amount of items and the truck size needed",
        "Distance between the two locations",
        "Number of helpers and hours",
        "Floors, stairs, elevators and parking at both locations",
      ],
      ko: [
        "짐 양과 필요한 트럭 크기",
        "두 곳 사이 거리",
        "인부 수와 시간",
        "양쪽 건물의 층수·계단·엘리베이터·주차 여건",
      ],
    },
    tips: {
      en: [
        "List large items like the refrigerator, washing machine and beds in your request.",
        "For condos, book the move-in or move-out schedule and permit with the building admin early.",
        "Ask whether tolls, parking and extra helpers are included in the quote.",
        "Pack valuables and important documents yourself.",
      ],
      ko: [
        "냉장고·세탁기·침대 같은 큰 짐을 요청서에 적어 주세요.",
        "콘도라면 관리사무소에 이사 일정과 허가를 일찍 신청하세요.",
        "통행료·주차비·추가 인부가 견적에 포함되는지 물어보세요.",
        "귀중품과 중요한 서류는 직접 챙기세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "How early should I book movers?",
          ko: "이삿짐 업체는 언제 예약해야 하나요?",
        },
        a: {
          en: "Book as soon as you know your date, especially for weekends and the end of the month, when movers are busiest.",
          ko: "날짜가 정해지면 바로 예약하세요. 특히 주말과 월말이 가장 바쁜 때입니다.",
        },
      },
      {
        q: {
          en: "What truck size do I need?",
          ko: "트럭은 어떤 크기가 필요한가요?",
        },
        a: {
          en: "It depends on how many large items you have. Describe your furniture and appliances in the request and movers will suggest a truck size.",
          ko: "큰 짐이 얼마나 있느냐에 따라 다릅니다. 요청서에 가구와 가전을 적어 주시면 업체가 알맞은 크기를 알려 드립니다.",
        },
      },
    ],
  },
  {
    slug: "plumbing-repair",
    nameEn: "(Emergency) Plumbing & Pipe Repair",
    title: { en: "Plumbing and Pipe Repair", ko: "배관·수도 수리" },
    metaTitle: {
      en: "Plumbing and Pipe Repair Services",
      ko: "배관·수도 수리 견적 비교",
    },
    metaDescription: {
      en: "Leaking pipe, broken faucet or low water pressure? Compare free quotes from local plumbers, including urgent repairs, on HiddenPro.",
      ko: "배관이 새거나 수도꼭지가 고장 났거나 수압이 약한가요? 급한 수리까지 동네 배관 기술자 견적을 무료로 비교해 보세요.",
    },
    intro: {
      en: "A small leak can damage walls, floors and the unit below. A plumber finds where the water is coming from and repairs or replaces the faulty pipe or fixture. If water is still leaking, close the main valve while you wait.",
      ko: "작은 누수도 벽과 바닥, 아래층까지 피해를 줄 수 있습니다. 배관 기술자가 물이 새는 곳을 찾아 고장 난 배관이나 설비를 고치거나 교체합니다. 물이 계속 새면 기다리는 동안 메인 밸브를 잠가 두세요.",
    },
    included: {
      en: [
        "Finding and fixing leaks in pipes and fittings",
        "Repairing or replacing faucets, valves and shower heads",
        "Replacing damaged sections of pipe",
        "Fixing low water pressure caused by pipes or fittings",
        "Installing sinks and other fixtures",
      ],
      ko: [
        "배관·이음부 누수 찾기와 수리",
        "수도꼭지·밸브·샤워기 수리·교체",
        "손상된 배관 구간 교체",
        "배관·부속 문제로 약해진 수압 해결",
        "세면대 등 설비 설치",
      ],
    },
    priceFactors: {
      en: [
        "Where the leak is and whether walls or tiles must be opened",
        "Pipe material and replacement parts",
        "Urgency, such as same-day or night visits",
        "Size of the job and time needed",
      ],
      ko: [
        "누수 위치와 벽·타일을 뜯어야 하는지",
        "배관 재질과 교체 부품",
        "당일·야간 방문 같은 긴급도",
        "작업 규모와 시간",
      ],
    },
    tips: {
      en: [
        "Close the main water valve while you wait if water is still leaking.",
        "Ask whether the quote includes materials and restoring tiles or walls.",
        "For condos, inform your building admin before work starts.",
        "Ask for a warranty on the repair.",
      ],
      ko: [
        "물이 계속 새면 기다리는 동안 메인 밸브를 잠그세요.",
        "자재비와 타일·벽 복구가 견적에 포함되는지 물어보세요.",
        "콘도라면 작업 전에 관리사무소에 알리세요.",
        "수리 보증을 확인하세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "What should I do while waiting for a plumber?",
          ko: "기술자를 기다리는 동안 무엇을 해야 하나요?",
        },
        a: {
          en: "Turn off the main water valve or the valve for the affected fixture, move valuables away from the water and take photos to show the plumber.",
          ko: "메인 밸브나 해당 설비의 밸브를 잠그고, 귀중품을 물에서 치운 뒤 기술자에게 보여 줄 사진을 찍어 두세요.",
        },
      },
      {
        q: {
          en: "Can a plumber find a hidden leak?",
          ko: "보이지 않는 곳의 누수도 찾을 수 있나요?",
        },
        a: {
          en: "Many plumbers can trace leaks from signs like damp walls, a water meter that keeps running or stains. Some cases need tiles or walls opened, which affects the price.",
          ko: "젖은 벽, 계속 돌아가는 수도 계량기, 얼룩 같은 흔적으로 누수를 찾는 기술자가 많습니다. 타일이나 벽을 뜯어야 하는 경우에는 비용이 달라집니다.",
        },
      },
    ],
  },
  {
    slug: "drain-unclogging",
    nameEn: "Toilet / Drain Unclogging",
    title: { en: "Toilet and Drain Unclogging", ko: "변기·배수구 막힘" },
    metaTitle: {
      en: "Toilet and Drain Unclogging Services",
      ko: "변기·배수구 막힘 견적 비교",
    },
    metaDescription: {
      en: "Clogged toilet, sink or floor drain? Compare free quotes from local pros who clear blockages quickly, on HiddenPro.",
      ko: "변기·싱크대·바닥 배수구가 막혔나요? 막힘을 빨리 뚫어 주는 동네 전문가 견적을 무료로 비교해 보세요.",
    },
    intro: {
      en: "Grease, hair and objects build up in drains over time. A pro clears the blockage with the right tools and checks whether the pipe needs more work, so the problem does not come back next week.",
      ko: "기름, 머리카락, 이물질은 시간이 지나며 배수관에 쌓입니다. 전문가가 알맞은 장비로 막힘을 뚫고 배관에 추가 작업이 필요한지 확인해, 금방 다시 막히지 않게 해 드립니다.",
    },
    included: {
      en: [
        "Clearing clogged toilets",
        "Clearing kitchen and bathroom sink drains",
        "Clearing floor drains and shower drains",
        "Using tools such as a plunger or a drain snake (auger)",
        "Checking the pipe for damage or causes of repeated clogs",
      ],
      ko: [
        "막힌 변기 뚫기",
        "주방·욕실 세면대 배수구 뚫기",
        "바닥·샤워 배수구 뚫기",
        "뚫어뻥(플런저)·스프링 장비(오거) 사용",
        "배관 손상이나 반복 막힘 원인 점검",
      ],
    },
    priceFactors: {
      en: [
        "Which drain is clogged and how deep the blockage is",
        "Tools and equipment needed",
        "Whether pipes must be opened or replaced",
        "Urgency and time of the visit",
      ],
      ko: [
        "막힌 배수구와 막힌 곳의 깊이",
        "필요한 장비",
        "배관을 뜯거나 교체해야 하는지",
        "긴급도와 방문 시간",
      ],
    },
    tips: {
      en: [
        "Avoid pouring strong chemicals before the pro arrives. They can damage pipes and are unsafe to handle.",
        "Tell the pro what was flushed or poured down the drain.",
        "Ask what is included if the first method does not work.",
        "Ask how to keep the clog from coming back.",
      ],
      ko: [
        "전문가가 오기 전에 독한 약품을 붓지 마세요. 배관이 상하고 작업할 때도 위험합니다.",
        "무엇을 흘려보냈는지 전문가에게 알려 주세요.",
        "첫 방법이 통하지 않으면 어떤 작업이 포함되는지 물어보세요.",
        "다시 막히지 않게 하는 방법을 물어보세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "Why does my drain keep clogging?",
          ko: "배수구가 계속 막히는 이유는 뭔가요?",
        },
        a: {
          en: "Repeated clogs often mean buildup deeper in the pipe, a pipe without enough slope or a damaged pipe. A pro can check the line and suggest a lasting fix.",
          ko: "배관 깊은 곳에 쌓인 찌꺼기, 경사가 부족한 배관, 배관 손상이 원인인 경우가 많습니다. 전문가가 배관을 점검하고 근본적인 해결책을 알려 드립니다.",
        },
      },
      {
        q: {
          en: "Can a clogged toilet be fixed the same day?",
          ko: "막힌 변기를 당일에 고칠 수 있나요?",
        },
        a: {
          en: "Many pros can visit on the same day. Confirm the visit time with the pro in chat before you choose.",
          ko: "당일 방문이 가능한 전문가가 많습니다. 고르기 전에 채팅으로 방문 시간을 확인하세요.",
        },
      },
    ],
  },
  {
    slug: "electrical-wiring",
    nameEn: "Lighting / Wiring Work",
    title: {
      en: "Electrical Wiring and Lighting",
      ko: "전기 배선·조명 공사",
    },
    metaTitle: {
      en: "Electrician for Wiring and Lighting",
      ko: "전기 배선·조명 공사 견적 비교",
    },
    metaDescription: {
      en: "Install lights, add outlets or fix wiring safely. Compare free quotes from local electricians on HiddenPro.",
      ko: "조명 설치, 콘센트 추가, 배선 수리를 안전하게 맡기세요. 동네 전기 기술자 견적을 무료로 비교할 수 있습니다.",
    },
    intro: {
      en: "Electrical work is safest in experienced hands. An electrician can install new lights and outlets, replace old wiring and find out why a breaker keeps tripping. Describe what you need and compare quotes.",
      ko: "전기 작업은 경험 많은 기술자에게 맡겨야 안전합니다. 전기 기술자가 새 조명과 콘센트를 설치하고, 낡은 배선을 교체하고, 차단기가 자꾸 내려가는 원인을 찾아 드립니다.",
    },
    included: {
      en: [
        "Installing ceiling lights, pin lights and fixtures",
        "Adding or replacing outlets and switches",
        "Replacing old or damaged wiring",
        "Checking breakers that keep tripping and overloaded circuits",
        "Installing or upgrading breakers and panels",
      ],
      ko: [
        "천장등·매입등(핀라이트)·조명기구 설치",
        "콘센트·스위치 추가·교체",
        "낡거나 손상된 배선 교체",
        "자주 내려가는 차단기와 과부하 회로 점검",
        "차단기·분전반 설치·교체",
      ],
    },
    priceFactors: {
      en: [
        "Number of lights, outlets or circuits",
        "Exposed or concealed wiring, and whether ceilings or walls must be opened",
        "Materials such as wire, conduits and fixtures",
        "Whether a permit or a licensed electrician's sign-off is needed",
      ],
      ko: [
        "조명·콘센트·회로 수",
        "노출 배선인지 매입 배선인지, 천장·벽을 뜯어야 하는지",
        "전선·배관·조명기구 등 자재",
        "허가나 면허 기술자의 확인이 필요한지",
      ],
    },
    tips: {
      en: [
        "For new wiring or panel work, ask if the electrician is licensed, for example a Registered Master Electrician (RME).",
        "Ask whether materials are included or if you will buy them.",
        "For condos, check the building rules and work permits first.",
        "If you notice a burning smell or sparks, turn off power to the area and tell the pro.",
      ],
      ko: [
        "새 배선이나 분전반 작업은 면허 기술자(예: RME 등록 전기 기술자)인지 물어보세요.",
        "자재가 포함인지, 직접 사야 하는지 확인하세요.",
        "콘도라면 건물 규정과 작업 허가를 먼저 확인하세요.",
        "타는 냄새나 불꽃이 보이면 해당 구역 전원을 내리고 전문가에게 알리세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "Why does my breaker keep tripping?",
          ko: "차단기가 자꾸 내려가는 이유는 뭔가요?",
        },
        a: {
          en: "Common reasons are too many appliances on one circuit, a short circuit, or a faulty appliance or breaker. An electrician can test the circuit to find the cause.",
          ko: "한 회로에 가전을 너무 많이 쓰거나, 합선, 가전·차단기 고장이 흔한 원인입니다. 전기 기술자가 회로를 검사해 원인을 찾을 수 있습니다.",
        },
      },
      {
        q: {
          en: "Do I need a permit for electrical work?",
          ko: "전기 공사에 허가가 필요한가요?",
        },
        a: {
          en: "Small repairs usually do not, but major rewiring or a new service connection may need a permit from your local government or approval from your building. Ask your electrician.",
          ko: "간단한 수리는 보통 필요 없지만, 큰 배선 교체나 새 전기 인입은 지방 정부 허가나 건물 승인이 필요할 수 있습니다. 전기 기술자에게 확인하세요.",
        },
      },
    ],
  },
  {
    slug: "appliance-repair",
    nameEn: "Refrigerator / Washing Machine Repair",
    title: {
      en: "Refrigerator and Washing Machine Repair",
      ko: "냉장고·세탁기 수리",
    },
    metaTitle: {
      en: "Refrigerator and Washing Machine Repair",
      ko: "냉장고·세탁기 수리 견적 비교",
    },
    metaDescription: {
      en: "Refrigerator not cooling or washing machine not draining? Compare free quotes from local appliance technicians for home-service repair on HiddenPro.",
      ko: "냉장고가 시원하지 않거나 세탁기 물이 안 빠지나요? 출장 수리가 가능한 동네 가전 기술자 견적을 무료로 비교해 보세요.",
    },
    intro: {
      en: "Before you replace an appliance, a repair may be all it needs. A technician checks the problem at your home, explains the cause and gives you the cost of parts and labor.",
      ko: "가전을 바꾸기 전에 수리로 해결될 수도 있습니다. 기술자가 집에서 문제를 점검하고 원인을 설명한 뒤 부품비와 수리비를 알려 드립니다.",
    },
    included: {
      en: [
        "Home-service check to find the problem",
        "Refrigerators: cooling problems, leaks, noise and defrosting issues",
        "Washing machines: not spinning, not draining, leaks and error codes",
        "Replacing parts such as thermostats, pumps, belts and boards",
        "Testing the appliance after the repair",
      ],
      ko: [
        "출장 점검으로 원인 확인",
        "냉장고: 냉각 불량·물 샘·소음·성에 문제",
        "세탁기: 탈수·배수 불량·물 샘·에러 코드",
        "온도 조절기·펌프·벨트·기판 등 부품 교체",
        "수리 후 작동 시험",
      ],
    },
    priceFactors: {
      en: [
        "Brand, model and age of the appliance",
        "Which part failed and whether it is available",
        "Home-service repair or repair at the shop",
        "Checking fee and labor",
      ],
      ko: [
        "브랜드·모델·사용 연수",
        "고장 난 부품과 부품 수급 여부",
        "출장 수리인지 매장 수리인지",
        "점검비와 수리비",
      ],
    },
    tips: {
      en: [
        "Note the brand, model and any error code in your request.",
        "Ask whether the checking fee is waived if you go ahead with the repair.",
        "Ask whether the parts are original or compatible replacements.",
        "Ask for a warranty on parts and labor.",
      ],
      ko: [
        "브랜드·모델·에러 코드를 요청서에 적어 주세요.",
        "수리를 맡기면 점검비가 빠지는지 물어보세요.",
        "정품 부품인지 호환 부품인지 확인하세요.",
        "부품과 수리에 대한 보증을 확인하세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "Is it better to repair or replace my appliance?",
          ko: "고치는 게 나을까요, 바꾸는 게 나을까요?",
        },
        a: {
          en: "If the appliance is fairly new and the part is available, repair is often cheaper. For older units with expensive parts, ask the technician to compare both options.",
          ko: "비교적 새 제품이고 부품을 구할 수 있다면 수리가 대개 저렴합니다. 오래된 제품이고 부품이 비싸면 두 가지를 비교해 달라고 기술자에게 물어보세요.",
        },
      },
      {
        q: {
          en: "What if my appliance is still under warranty?",
          ko: "아직 보증 기간이면 어떻게 하나요?",
        },
        a: {
          en: "Contact the brand's service center first, because repairs by others may affect the warranty.",
          ko: "먼저 제조사 서비스센터에 연락하세요. 다른 곳에서 수리하면 보증에 영향을 줄 수 있습니다.",
        },
      },
    ],
  },
  {
    slug: "painting",
    nameEn: "Painting (Interior / Exterior)",
    title: { en: "House Painting", ko: "페인트 시공" },
    metaTitle: {
      en: "House Painting in the Philippines",
      ko: "페인트 시공 견적 비교",
    },
    metaDescription: {
      en: "Repaint your home, condo or shop inside or out. Compare free quotes from local painters, including prep work and materials, on HiddenPro.",
      ko: "집·콘도·가게 안팎을 새로 칠하세요. 바탕 작업과 자재까지 포함한 동네 도장 전문가 견적을 무료로 비교할 수 있습니다.",
    },
    intro: {
      en: "A good paint job depends on preparation as much as the paint itself. Painters repair cracks, prepare the surface and apply the right paint for indoor or outdoor walls. Share the area and its condition to compare quotes.",
      ko: "좋은 도장은 페인트만큼 바탕 작업이 중요합니다. 도장 전문가가 갈라진 곳을 보수하고 표면을 정리한 뒤, 실내·외벽에 맞는 페인트를 칠합니다. 면적과 상태를 알려 주시고 견적을 비교하세요.",
    },
    included: {
      en: [
        "Protecting floors and furniture",
        "Scraping old paint and patching cracks with putty or skim coat",
        "Applying primer where needed",
        "Applying finish coats on walls, ceilings, doors or gates",
        "Cleaning up after the work",
      ],
      ko: [
        "바닥과 가구 보양",
        "낡은 페인트 긁어내기와 퍼티·스킴코트로 갈라진 곳 보수",
        "필요한 곳 프라이머 도포",
        "벽·천장·문·대문 마감 도장",
        "작업 후 청소",
      ],
    },
    priceFactors: {
      en: [
        "Area to paint and the height of walls and ceilings",
        "Condition of the surface and how much repair it needs",
        "Paint type and brand, and who supplies it",
        "Number of coats, and scaffolding for exterior work",
      ],
      ko: [
        "칠할 면적과 벽·천장 높이",
        "표면 상태와 보수 정도",
        "페인트 종류·브랜드와 누가 준비하는지",
        "칠 횟수와 외벽 작업용 비계",
      ],
    },
    tips: {
      en: [
        "Ask whether the quote includes paint and materials or labor only.",
        "Agree on the paint brand, color codes and number of coats in writing.",
        "For exterior walls, ask about waterproof or elastomeric paint.",
        "Avoid exterior painting on rainy days and plan around the weather.",
      ],
      ko: [
        "페인트·자재 포함인지, 인건비만인지 물어보세요.",
        "페인트 브랜드, 색상 코드, 칠 횟수를 글로 정해 두세요.",
        "외벽은 방수·탄성 페인트를 쓰는지 물어보세요.",
        "비 오는 날 외벽 작업은 피하고 날씨를 보고 일정을 잡으세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "How long does it take to paint a room?",
          ko: "방 하나 칠하는 데 얼마나 걸리나요?",
        },
        a: {
          en: "A single room can often be done in one to two days, including preparation and drying time between coats. Larger homes and exteriors take longer.",
          ko: "바탕 작업과 칠 사이 건조 시간을 포함해 보통 하루나 이틀이면 됩니다. 큰 집이나 외벽은 더 걸립니다.",
        },
      },
      {
        q: {
          en: "Should I buy the paint myself?",
          ko: "페인트는 직접 사야 하나요?",
        },
        a: {
          en: "You can, but many painters include materials in the quote. Compare both and agree on the exact brand and product.",
          ko: "직접 사도 되지만, 자재를 포함해 견적을 주는 전문가도 많습니다. 두 가지를 비교하고 정확한 브랜드와 제품을 정하세요.",
        },
      },
    ],
  },
  {
    slug: "condo-interior",
    nameEn: "Condo / Apartment Interior",
    title: {
      en: "Condo Interior Design and Fit-out",
      ko: "콘도·아파트 인테리어",
    },
    metaTitle: {
      en: "Condo Interior Design and Fit-out",
      ko: "콘도·아파트 인테리어 견적 비교",
    },
    metaDescription: {
      en: "Plan your condo or apartment interior, from design to fit-out. Compare free quotes from local interior designers and contractors on HiddenPro.",
      ko: "콘도·아파트 인테리어를 디자인부터 시공까지 계획하세요. 동네 인테리어 디자이너와 시공 업체 견적을 무료로 비교할 수 있습니다.",
    },
    intro: {
      en: "Turning a bare or older unit into a home involves design, building rules and many trades. Interior pros can handle design only, construction only or both. Share your unit size, the style you like and what you want to change.",
      ko: "빈 집이나 오래된 집을 내 집처럼 바꾸려면 디자인, 건물 규정, 여러 공정이 필요합니다. 인테리어 전문가는 디자인만, 시공만, 또는 둘 다 맡을 수 있습니다. 면적과 원하는 스타일, 바꾸고 싶은 곳을 알려 주세요.",
    },
    included: {
      en: [
        "Space planning and interior design",
        "Built-in cabinets, kitchens and wardrobes",
        "Flooring, ceilings, lighting and painting",
        "Coordinating permits and work schedules with the condo admin",
        "Project supervision until turnover",
      ],
      ko: [
        "공간 계획과 인테리어 디자인",
        "붙박이장·주방·옷장 제작",
        "바닥·천장·조명·도장",
        "관리사무소와 공사 허가·일정 조율",
        "완공까지 공사 감독",
      ],
    },
    priceFactors: {
      en: [
        "Unit size and the scope of work",
        "Design only, build only or design and build",
        "Materials and finishes",
        "Building rules such as allowed work hours and contractor requirements",
      ],
      ko: [
        "면적과 공사 범위",
        "디자인만·시공만·디자인과 시공 모두",
        "자재와 마감",
        "작업 가능 시간, 시공 업체 요건 같은 건물 규정",
      ],
    },
    tips: {
      en: [
        "Get your condo's fit-out guidelines before asking for quotes.",
        "Ask for an itemized quote and a timeline with milestones.",
        "Ask to see photos of finished projects.",
        "Agree on payments tied to progress instead of paying everything upfront.",
      ],
      ko: [
        "견적을 받기 전에 콘도의 인테리어 공사 규정을 받아 두세요.",
        "항목별 견적과 단계별 일정을 요청하세요.",
        "완공 사례 사진을 보여 달라고 하세요.",
        "선금으로 전액을 내지 말고 공정에 따라 나눠 내도록 정하세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "How long does a condo fit-out take?",
          ko: "콘도 인테리어는 얼마나 걸리나요?",
        },
        a: {
          en: "Small updates can take a few weeks, while a full fit-out can take a few months, depending on the scope, materials and the building's allowed work hours.",
          ko: "부분 공사는 몇 주, 전체 공사는 범위·자재·건물의 작업 가능 시간에 따라 몇 달이 걸릴 수 있습니다.",
        },
      },
      {
        q: {
          en: "Do I need approval from my condo admin?",
          ko: "관리사무소 승인이 필요한가요?",
        },
        a: {
          en: "Most buildings require you to submit plans and get a work permit before any construction. Your contractor can help prepare the documents.",
          ko: "대부분의 건물은 공사 전에 도면을 내고 작업 허가를 받아야 합니다. 시공 업체가 서류 준비를 도와줄 수 있습니다.",
        },
      },
    ],
  },
  {
    slug: "event-photo-video",
    nameEn: "Event Photo & Video Coverage",
    title: {
      en: "Event Photo and Video Coverage",
      ko: "행사 사진·영상 촬영",
    },
    metaTitle: {
      en: "Event Photographers and Videographers",
      ko: "행사 사진·영상 촬영 견적 비교",
    },
    metaDescription: {
      en: "Find photographers and videographers for debuts, weddings, birthdays and corporate events. Compare free quotes from local pros on HiddenPro.",
      ko: "데뷔(18세 성인식) 파티, 결혼식, 생일, 기업 행사 촬영 전문가를 찾으세요. 동네 사진·영상 전문가 견적을 무료로 비교할 수 있습니다.",
    },
    intro: {
      en: "Your event happens once, so the right coverage matters. Tell us the event type, date, venue and how many hours you need, and compare packages from local photographers and videographers.",
      ko: "행사는 한 번뿐이니 촬영이 중요합니다. 행사 종류, 날짜, 장소, 필요한 시간을 알려 주시고 동네 사진·영상 전문가의 패키지를 비교해 보세요.",
    },
    included: {
      en: [
        "Photo and/or video coverage for the agreed hours",
        "Edited photos delivered online",
        "A highlight video or same-day edit (SDE), if included",
        "Extra shooters for large events, if needed",
        "Prints or albums, if included in the package",
      ],
      ko: [
        "정한 시간 동안 사진·영상 촬영",
        "보정한 사진 온라인 전달",
        "포함 시 하이라이트 영상이나 당일 편집 영상(SDE)",
        "큰 행사는 필요 시 촬영자 추가",
        "패키지에 포함된 경우 인화·앨범",
      ],
    },
    priceFactors: {
      en: [
        "Hours of coverage and number of shooters",
        "Photo only, video only or both",
        "Deliverables such as a same-day edit, albums or prints",
        "Venue location and travel outside the pro's area",
      ],
      ko: [
        "촬영 시간과 촬영자 수",
        "사진만·영상만·둘 다",
        "당일 편집 영상·앨범·인화 같은 결과물",
        "장소와 전문가 활동 지역 밖 이동",
      ],
    },
    tips: {
      en: [
        "Ask for full sample galleries, not just highlights.",
        "Confirm how many edited photos you will receive and when.",
        "Share the event program so they know the key moments.",
        "Put the package details and delivery dates in writing.",
      ],
      ko: [
        "하이라이트만 말고 전체 샘플 갤러리를 보여 달라고 하세요.",
        "보정 사진 장수와 전달 시기를 확인하세요.",
        "주요 순서를 알 수 있게 행사 진행표를 공유하세요.",
        "패키지 내용과 전달 날짜를 글로 남기세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "How early should I book a photographer?",
          ko: "사진 작가는 언제 예약해야 하나요?",
        },
        a: {
          en: "Popular dates, especially in wedding and holiday seasons, fill up early. Book as soon as your date and venue are confirmed.",
          ko: "결혼 시즌과 연말 같은 인기 날짜는 일찍 찹니다. 날짜와 장소가 정해지면 바로 예약하세요.",
        },
      },
      {
        q: {
          en: "What is a same-day edit (SDE)?",
          ko: "당일 편집 영상(SDE)이 뭔가요?",
        },
        a: {
          en: "It is a short video edited during the event and shown before it ends, often at weddings and debuts. It usually costs extra and needs a larger team.",
          ko: "행사 도중 편집해 행사가 끝나기 전에 상영하는 짧은 영상으로, 결혼식과 데뷔 파티에서 많이 합니다. 보통 추가 비용과 더 많은 인원이 필요합니다.",
        },
      },
    ],
  },
  {
    slug: "party-catering",
    nameEn: "Party Buffet / Food Catering",
    title: { en: "Party Catering and Buffet", ko: "파티 케이터링·뷔페" },
    metaTitle: {
      en: "Party Catering and Buffet Services",
      ko: "파티 케이터링·뷔페 견적 비교",
    },
    metaDescription: {
      en: "Plan food for birthdays, debuts, weddings and office parties. Compare free catering and buffet quotes from local caterers on HiddenPro.",
      ko: "생일, 데뷔 파티, 결혼식, 회사 행사 음식을 준비하세요. 동네 케이터링 업체의 뷔페 견적을 무료로 비교할 수 있습니다.",
    },
    intro: {
      en: "Good food keeps guests happy. Tell us your event date, number of guests, venue and menu preferences, and caterers will send packages you can compare, from food delivery only to a full buffet setup with staff.",
      ko: "맛있는 음식은 손님을 즐겁게 합니다. 날짜, 손님 수, 장소, 원하는 메뉴를 알려 주시면 음식 배달만 하는 것부터 직원이 있는 뷔페 세팅까지 업체들이 비교할 수 있는 패키지를 보내 드립니다.",
    },
    included: {
      en: [
        "Menu planning based on your guests and budget",
        "Cooking and delivery to your venue",
        "Buffet setup with chafing dishes, tables and linens, if included",
        "Waiters or servers during the event, if included",
        "Clean-up after the event",
      ],
      ko: [
        "손님과 예산에 맞춘 메뉴 구성",
        "음식 조리와 행사장 배달",
        "포함 시 보온 용기·테이블·린넨 뷔페 세팅",
        "포함 시 행사 중 서빙 직원",
        "행사 후 정리",
      ],
    },
    priceFactors: {
      en: [
        "Number of guests (pax)",
        "Menu choices and number of dishes",
        "Food only, or full service with setup and staff",
        "Venue location and how long the event runs",
      ],
      ko: [
        "손님 수",
        "메뉴 선택과 요리 가짓수",
        "음식만인지, 세팅·직원이 포함된 풀서비스인지",
        "행사장 위치와 행사 시간",
      ],
    },
    tips: {
      en: [
        "Ask for a food tasting if you are planning a large event.",
        "Confirm the final guest count a few days before the event.",
        "Ask what is included: rice, drinks, dessert, utensils and setup.",
        "Tell the caterer about allergies and dietary needs.",
      ],
      ko: [
        "큰 행사라면 시식을 요청하세요.",
        "행사 며칠 전에 최종 인원을 확정하세요.",
        "밥·음료·디저트·식기·세팅이 포함되는지 확인하세요.",
        "알레르기와 식단 제한을 알려 주세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "How far ahead should I book a caterer?",
          ko: "케이터링은 얼마나 미리 예약해야 하나요?",
        },
        a: {
          en: "For big events like weddings and debuts, book weeks or months ahead. Smaller parties can often be arranged on shorter notice.",
          ko: "결혼식이나 데뷔 파티 같은 큰 행사는 몇 주에서 몇 달 전에 예약하세요. 작은 파티는 더 짧은 기간에도 준비되는 경우가 많습니다.",
        },
      },
      {
        q: {
          en: "Can I add lechon to my catering package?",
          ko: "케이터링에 레촌(통돼지 구이)을 추가할 수 있나요?",
        },
        a: {
          en: "Many caterers offer lechon as an add-on. You can also request it separately as a lechon delivery service.",
          ko: "많은 업체가 레촌을 추가 메뉴로 제공합니다. 레촌 배달 서비스로 따로 요청할 수도 있습니다.",
        },
      },
    ],
  },
  {
    slug: "bir-tax-bookkeeping",
    nameEn: "BIR Tax Filing & Bookkeeping",
    title: {
      en: "BIR Tax Filing and Bookkeeping",
      ko: "BIR 세무 신고·장부 관리",
    },
    metaTitle: {
      en: "BIR Tax Filing and Bookkeeping Services",
      ko: "BIR 세무 신고·장부 관리 견적 비교",
    },
    metaDescription: {
      en: "Stay on top of BIR registration, tax filing and bookkeeping. Compare free quotes from local accountants and bookkeepers for freelancers and small businesses.",
      ko: "BIR 등록, 세금 신고, 장부 관리를 놓치지 마세요. 프리랜서와 소상공인을 위한 회계·장부 전문가 견적을 무료로 비교할 수 있습니다.",
    },
    intro: {
      en: "Missing a BIR deadline can lead to penalties. A bookkeeper or accountant can register you, keep your books in order and file your returns on time. Tell us whether you are a freelancer, a sole proprietor or a corporation, and compare quotes.",
      ko: "BIR 신고 기한을 놓치면 가산세가 붙을 수 있습니다. 장부·회계 전문가가 등록부터 장부 정리, 기한 내 신고까지 도와 드립니다. 프리랜서·개인사업자·법인 중 어디에 해당하는지 알려 주시고 견적을 비교하세요.",
    },
    included: {
      en: [
        "BIR registration and updates to your registration details",
        "Registering and keeping books of accounts",
        "Preparing and filing monthly, quarterly and annual returns",
        "Recording sales and expenses from your receipts and invoices",
        "Advice on deadlines and the taxes that apply to you",
      ],
      ko: [
        "BIR 등록과 등록 정보 변경",
        "장부 등록과 기장",
        "월·분기·연간 신고서 작성과 제출",
        "영수증·인보이스 기준 매출·비용 기록",
        "신고 기한과 해당 세금 안내",
      ],
    },
    priceFactors: {
      en: [
        "Type of taxpayer: freelancer, sole proprietor or corporation",
        "Number of transactions each month",
        "One-time filing or a monthly retainer",
        "Catching up on past returns that were not filed",
      ],
      ko: [
        "납세자 유형(프리랜서·개인사업자·법인)",
        "월 거래 건수",
        "1회 신고인지 월 정기 계약인지",
        "밀린 미신고분 정리 여부",
      ],
    },
    tips: {
      en: [
        "Ask if the accountant is a licensed CPA, especially if you need audited financial statements.",
        "Agree on which returns and deadlines are covered each month.",
        "Keep your own copies of filed returns and payment confirmations.",
        "Ask how they keep your financial documents secure.",
      ],
      ko: [
        "특히 감사받은 재무제표가 필요하면 공인회계사(CPA)인지 확인하세요.",
        "매달 어떤 신고와 기한을 맡는지 정하세요.",
        "제출한 신고서와 납부 확인서는 직접 보관하세요.",
        "재무 자료를 어떻게 안전하게 관리하는지 물어보세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "Do freelancers need to register with the BIR?",
          ko: "프리랜서도 BIR에 등록해야 하나요?",
        },
        a: {
          en: "Yes. Self-employed individuals and professionals in the Philippines are generally required to register with the BIR and file returns. A bookkeeper can guide you through the forms that apply to you.",
          ko: "네. 필리핀에서는 자영업자와 전문직 프리랜서도 일반적으로 BIR에 등록하고 신고해야 합니다. 장부 전문가가 해당 서식을 안내해 드립니다.",
        },
      },
      {
        q: {
          en: "Can you help with late or missed filings?",
          ko: "늦거나 빠뜨린 신고도 도와줄 수 있나요?",
        },
        a: {
          en: "Many accountants handle catch-up filings. Penalties may apply, so it is best to start as soon as possible.",
          ko: "밀린 신고를 처리하는 전문가가 많습니다. 가산세가 붙을 수 있으니 되도록 빨리 시작하는 것이 좋습니다.",
        },
      },
    ],
  },
  {
    slug: "business-registration",
    nameEn: "SEC/DTI Business Registration",
    title: {
      en: "SEC and DTI Business Registration",
      ko: "SEC·DTI 사업자 등록",
    },
    metaTitle: {
      en: "SEC and DTI Business Registration Help",
      ko: "SEC·DTI 사업자 등록 견적 비교",
    },
    metaDescription: {
      en: "Start your business the right way. Compare free quotes from local pros who handle DTI or SEC registration, permits and BIR setup.",
      ko: "사업을 제대로 시작하세요. DTI·SEC 등록, 영업 허가, BIR 설정까지 처리해 주는 동네 전문가 견적을 무료로 비교할 수 있습니다.",
    },
    intro: {
      en: "Sole proprietors register a business name with the DTI, while partnerships and corporations register with the SEC. Then come the barangay clearance, the mayor's or business permit and BIR registration. A pro can handle the paperwork so you can focus on your business.",
      ko: "개인사업자는 DTI에 상호를 등록하고, 파트너십과 법인은 SEC에 등록합니다. 그다음 바랑가이 허가, 시장 허가(영업 허가), BIR 등록이 이어집니다. 전문가가 서류를 처리해 드리니 사업에만 집중하세요.",
    },
    included: {
      en: [
        "Business name search and DTI registration for sole proprietors",
        "SEC registration for partnerships and corporations",
        "Barangay clearance and the mayor's or business permit",
        "BIR registration and setting up receipts or invoices",
        "Guidance on the documents you need to prepare",
      ],
      ko: [
        "상호 조회와 개인사업자 DTI 등록",
        "파트너십·법인 SEC 등록",
        "바랑가이 허가와 시장 허가(영업 허가)",
        "BIR 등록과 영수증·인보이스 준비",
        "준비할 서류 안내",
      ],
    },
    priceFactors: {
      en: [
        "Business type: sole proprietorship, partnership or corporation",
        "Which steps you need, from registration only to full setup",
        "Where your business is located and local requirements",
        "Government fees, which are separate from the service fee",
      ],
      ko: [
        "사업 형태(개인사업자·파트너십·법인)",
        "등록만인지, 전체 준비까지인지",
        "사업장 위치와 지방 정부 요건",
        "서비스 수수료와 별도인 정부 수수료",
      ],
    },
    tips: {
      en: [
        "Ask for a list of the steps and documents included in the quote.",
        "Ask whether government fees are included or billed separately.",
        "Keep the originals of all certificates and receipts.",
        "Check the timeline, since processing times vary by office.",
      ],
      ko: [
        "견적에 포함된 단계와 서류 목록을 요청하세요.",
        "정부 수수료가 포함인지 별도인지 물어보세요.",
        "모든 증명서와 영수증 원본은 직접 보관하세요.",
        "기관마다 처리 기간이 다르니 일정을 확인하세요.",
      ],
    },
    faqs: [
      {
        q: {
          en: "Should I register with the DTI or the SEC?",
          ko: "DTI와 SEC 중 어디에 등록해야 하나요?",
        },
        a: {
          en: "Sole proprietors register a business name with the DTI. Partnerships, corporations and one person corporations register with the SEC.",
          ko: "개인사업자는 DTI에 상호를 등록하고, 파트너십·법인·1인 법인은 SEC에 등록합니다.",
        },
      },
      {
        q: {
          en: "Is DTI or SEC registration enough to start operating?",
          ko: "DTI나 SEC 등록만 하면 영업할 수 있나요?",
        },
        a: {
          en: "No. You usually also need a barangay clearance, a mayor's or business permit and BIR registration before you start operating.",
          ko: "아닙니다. 보통 바랑가이 허가, 시장 허가(영업 허가), BIR 등록까지 마쳐야 영업을 시작할 수 있습니다.",
        },
      },
    ],
  },
];

const PAGE_BY_SLUG = new Map(SERVICE_PAGES.map((page) => [page.slug, page]));
const PAGE_BY_NAME_EN = new Map(
  SERVICE_PAGES.map((page) => [page.nameEn, page]),
);

export function getServicePage(slug: string): ServicePage | undefined {
  return PAGE_BY_SLUG.get(slug);
}

export function getServicePageByNameEn(
  nameEn: string,
): ServicePage | undefined {
  return PAGE_BY_NAME_EN.get(nameEn);
}

export interface CatalogMatch {
  group: CatalogGroup;
  service: CatalogService;
}

export function findCatalogService(nameEn: string): CatalogMatch | undefined {
  for (const group of SERVICE_CATALOG) {
    const service = group.services.find((item) => item.nameEn === nameEn);
    if (service) return { group, service };
  }
  return undefined;
}

/**
 * 요청서 미리 채우기 링크 — DynamicRequestForm의 categoryId → depth2 → serviceType 자동 진행 규칙
 * 서비스가 목록에서 사라졌으면 요청서 첫 화면으로 보낸다.
 */
export function requestHref(match: CatalogMatch | undefined): string {
  if (!match) return "/request";
  const params = new URLSearchParams({
    categoryId: match.group.depth1,
    depth2: match.service.depth2,
    serviceType: match.service.name,
  });
  return `/request?${params.toString()}`;
}
