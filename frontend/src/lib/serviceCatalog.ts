/**
 * 자동 생성 파일 — 직접 고치지 말 것.
 * 생성: node scripts/generate_seo_catalog.mjs (2026-12-06, 활성 서비스 기준)
 * 서비스 전체 목록(/services)과 요청서 미리 채우기 링크에 쓴다.
 */

export interface CatalogService {
  /** categories.name — 요청서 serviceType 파라미터 */
  name: string;
  nameEn: string;
  /** categories.depth2 — 요청서 depth2 파라미터 */
  depth2: string;
  depth2En: string;
}

export interface CatalogGroup {
  /** categories.depth1 — 요청서 categoryId 파라미터 */
  depth1: string;
  depth1En: string;
  services: CatalogService[];
}

export const SERVICE_CATALOG_GENERATED_ON = "2026-12-06";

export const SERVICE_CATALOG: CatalogGroup[] = [
  {
    depth1: "이사/청소",
    depth1En: "Moving & Cleaning",
    services: [
      {
        name: "가정이사",
        nameEn: "Residential Moving",
        depth2: "이사 및 운송",
        depth2En: "Moving & Transport",
      },
      {
        name: "거주/정기 청소",
        nameEn: "Regular / Residential Cleaning",
        depth2: "집 청소",
        depth2En: "House Cleaning",
      },
      {
        name: "곰팡이/악취 제거",
        nameEn: "Mold / Odor Removal",
        depth2: "특수 청소 및 방역",
        depth2En: "Special Cleaning & Pest Control",
      },
      {
        name: "대형 폐기물 수거 및 처리",
        nameEn: "Bulk Waste Disposal",
        depth2: "폐기물 처리",
        depth2En: "Waste Disposal",
      },
      {
        name: "사무실/상업공간 이사",
        nameEn: "Office / Commercial Moving",
        depth2: "이사 및 운송",
        depth2En: "Moving & Transport",
      },
      {
        name: "상업용/시스템 에어컨 청소",
        nameEn: "Commercial / System AC Cleaning",
        depth2: "에어컨 청소",
        depth2En: "AC Cleaning",
      },
      {
        name: "소파/매트리스 딥클리닝",
        nameEn: "Sofa / Mattress Deep Cleaning",
        depth2: "집 청소",
        depth2En: "House Cleaning",
      },
      {
        name: "스플릿/벽걸이형 에어컨 딥클리닝",
        nameEn: "Split / Wall-mounted AC Deep Cleaning",
        depth2: "에어컨 청소",
        depth2En: "AC Cleaning",
      },
      {
        name: "요리 도우미",
        nameEn: "Cooking Helper",
        depth2: "가사/메이드",
        depth2En: "Housekeeping / Maid",
      },
      {
        name: "용달/화물 운송",
        nameEn: "Delivery / Freight Transport",
        depth2: "이사 및 운송",
        depth2En: "Moving & Transport",
      },
      {
        name: "육아/베이비시터",
        nameEn: "Childcare / Babysitter",
        depth2: "가사/메이드",
        depth2En: "Housekeeping / Maid",
      },
      {
        name: "이사/입주 딥클리닝",
        nameEn: "Move-in Deep Cleaning",
        depth2: "집 청소",
        depth2En: "House Cleaning",
      },
      {
        name: "일반 해충 방역",
        nameEn: "General Pest Control",
        depth2: "특수 청소 및 방역",
        depth2En: "Special Cleaning & Pest Control",
      },
      {
        name: "창문형 에어컨 딥클리닝",
        nameEn: "Window AC Deep Cleaning",
        depth2: "에어컨 청소",
        depth2En: "AC Cleaning",
      },
      {
        name: "콘도/수영장 유지보수 청소",
        nameEn: "Condo / Pool Maintenance Cleaning",
        depth2: "집 청소",
        depth2En: "House Cleaning",
      },
      {
        name: "파트타임 가사도우미",
        nameEn: "Part-time Housekeeper",
        depth2: "가사/메이드",
        depth2En: "Housekeeping / Maid",
      },
      {
        name: "흰개미 퇴치",
        nameEn: "Termite Control",
        depth2: "특수 청소 및 방역",
        depth2En: "Special Cleaning & Pest Control",
      },
    ],
  },
  {
    depth1: "설치/수리",
    depth1En: "Installation & Repair",
    services: [
      {
        name: "(긴급) 누수 및 수도관 수리",
        nameEn: "(Emergency) Plumbing & Pipe Repair",
        depth2: "수도/배관",
        depth2En: "Plumbing",
      },
      {
        name: "(긴급) 전기 누전/단락 수리",
        nameEn: "(Emergency) Electrical Short Circuit Repair",
        depth2: "전기",
        depth2En: "Electrical",
      },
      {
        name: "가구 조립 및 배치",
        nameEn: "Furniture Assembly & Arrangement",
        depth2: "문/창문 및 조립",
        depth2En: "Doors, Windows & Assembly",
      },
      {
        name: "냉장고/세탁기 수리",
        nameEn: "Refrigerator / Washing Machine Repair",
        depth2: "가전/기기 수리",
        depth2En: "Appliance Repair",
      },
      {
        name: "발전기 설치 및 수리",
        nameEn: "Generator Installation & Repair",
        depth2: "전기",
        depth2En: "Electrical",
      },
      {
        name: "방충망 맞춤 제작 및 시공",
        nameEn: "Window Screen Fabrication & Installation",
        depth2: "문/창문 및 조립",
        depth2En: "Doors, Windows & Assembly",
      },
      {
        name: "변기/하수구 막힘 뚫기",
        nameEn: "Toilet / Drain Unclogging",
        depth2: "수도/배관",
        depth2En: "Plumbing",
      },
      {
        name: "에어컨 고장 수리 및 프리온 충전",
        nameEn: "AC Repair & Refrigerant Recharge",
        depth2: "가전/기기 수리",
        depth2En: "Appliance Repair",
      },
      {
        name: "열쇠/도어락 수리 및 교체",
        nameEn: "Lock / Door Lock Repair & Replacement",
        depth2: "문/창문 및 조립",
        depth2En: "Doors, Windows & Assembly",
      },
      {
        name: "온수기 설치 및 수리",
        nameEn: "Water Heater Installation & Repair",
        depth2: "수도/배관",
        depth2En: "Plumbing",
      },
      {
        name: "워터펌프 및 압력탱크 수리",
        nameEn: "Water Pump & Pressure Tank Repair",
        depth2: "수도/배관",
        depth2En: "Plumbing",
      },
      {
        name: "전등/조명/배선 공사",
        nameEn: "Lighting / Wiring Work",
        depth2: "전기",
        depth2En: "Electrical",
      },
      {
        name: "태양광 패널 설치 및 유지보수",
        nameEn: "Solar Panel Installation & Maintenance",
        depth2: "전기",
        depth2En: "Electrical",
      },
      {
        name: "CCTV 및 보안기기 설치",
        nameEn: "CCTV & Security Device Installation",
        depth2: "가전/기기 수리",
        depth2En: "Appliance Repair",
      },
      {
        name: "LPG 가스 배달 및 라인 점검",
        nameEn: "LPG Gas Delivery & Line Inspection",
        depth2: "기타 수리",
        depth2En: "General Repair",
      },
      {
        name: "TV 설치 (벽걸이 등)",
        nameEn: "TV Installation (Wall Mount, etc.)",
        depth2: "가전/기기 수리",
        depth2En: "Appliance Repair",
      },
    ],
  },
  {
    depth1: "인테리어/시공",
    depth1En: "Interior & Construction",
    services: [
      {
        name: "가벽/석고보드 시공",
        nameEn: "Partition / Drywall Installation",
        depth2: "부분 시공",
        depth2En: "Partial Construction",
      },
      {
        name: "간판 제작 및 설치",
        nameEn: "Signage Fabrication & Installation",
        depth2: "야외 시공",
        depth2En: "Outdoor Construction",
      },
      {
        name: "데크 및 펜스 시공",
        nameEn: "Deck & Fence Installation",
        depth2: "야외 시공",
        depth2En: "Outdoor Construction",
      },
      {
        name: "목공 및 맞춤 가구 제작",
        nameEn: "Carpentry & Custom Furniture",
        depth2: "부분 시공",
        depth2En: "Partial Construction",
      },
      {
        name: "상업공간/매장 인테리어",
        nameEn: "Commercial Space / Store Interior",
        depth2: "종합 시공",
        depth2En: "Full Construction",
      },
      {
        name: "조경 및 정원 관리",
        nameEn: "Landscaping & Garden Maintenance",
        depth2: "야외 시공",
        depth2En: "Outdoor Construction",
      },
      {
        name: "주택 리모델링 및 증축",
        nameEn: "Home Renovation & Extension",
        depth2: "종합 시공",
        depth2En: "Full Construction",
      },
      {
        name: "지붕 공사 및 방수 시공",
        nameEn: "Roofing & Waterproofing",
        depth2: "부분 시공",
        depth2En: "Partial Construction",
      },
      {
        name: "콘도/아파트 인테리어",
        nameEn: "Condo / Apartment Interior",
        depth2: "종합 시공",
        depth2En: "Full Construction",
      },
      {
        name: "타일 및 바닥재 시공",
        nameEn: "Tile & Flooring Installation",
        depth2: "부분 시공",
        depth2En: "Partial Construction",
      },
      {
        name: "페인트 시공 (실내/외벽)",
        nameEn: "Painting (Interior / Exterior)",
        depth2: "부분 시공",
        depth2En: "Partial Construction",
      },
    ],
  },
  {
    depth1: "비즈니스/외주",
    depth1En: "Business & Outsourcing",
    services: [
      {
        name: "가상 비서",
        nameEn: "Virtual Assistant",
        depth2: "가상 비서 및 BPO",
        depth2En: "Virtual Assistant & BPO",
      },
      {
        name: "각종 인허가 대행",
        nameEn: "Permit & License Processing",
        depth2: "행정/세무 대행",
        depth2En: "Admin & Tax Services",
      },
      {
        name: "기타 다국어 통번역",
        nameEn: "Other Multilingual Translation",
        depth2: "번역/통역",
        depth2En: "Translation & Interpretation",
      },
      {
        name: "로고/그래픽 디자인",
        nameEn: "Logo / Graphic Design",
        depth2: "디자인/개발",
        depth2En: "Design & Development",
      },
      {
        name: "비사야어 통번역",
        nameEn: "Visayan Translation & Interpretation",
        depth2: "번역/통역",
        depth2En: "Translation & Interpretation",
      },
      {
        name: "비자/이민 서류 처리 대행",
        nameEn: "Visa / Immigration Document Processing",
        depth2: "행정/세무 대행",
        depth2En: "Admin & Tax Services",
      },
      {
        name: "영상 편집",
        nameEn: "Video Editing",
        depth2: "디자인/개발",
        depth2En: "Design & Development",
      },
      {
        name: "영어 통번역",
        nameEn: "English Translation & Interpretation",
        depth2: "번역/통역",
        depth2En: "Translation & Interpretation",
      },
      {
        name: "웹/앱 기획 및 개발",
        nameEn: "Web / App Planning & Development",
        depth2: "디자인/개발",
        depth2En: "Design & Development",
      },
      {
        name: "타갈로그어 통번역",
        nameEn: "Tagalog Translation & Interpretation",
        depth2: "번역/통역",
        depth2En: "Translation & Interpretation",
      },
      {
        name: "텔레마케팅/영업 대행",
        nameEn: "Telemarketing / Sales Agency",
        depth2: "가상 비서 및 BPO",
        depth2En: "Virtual Assistant & BPO",
      },
      {
        name: "BIR 세무 기장 및 세금 신고",
        nameEn: "BIR Tax Filing & Bookkeeping",
        depth2: "행정/세무 대행",
        depth2En: "Admin & Tax Services",
      },
      {
        name: "CS/콜센터 아웃소싱",
        nameEn: "CS / Call Center Outsourcing",
        depth2: "가상 비서 및 BPO",
        depth2En: "Virtual Assistant & BPO",
      },
      {
        name: "SEC/DTI 법인 및 사업자 등록 대행",
        nameEn: "SEC/DTI Business Registration",
        depth2: "행정/세무 대행",
        depth2En: "Admin & Tax Services",
      },
      {
        name: "SNS 마케팅 및 페이지 관리",
        nameEn: "SNS Marketing & Page Management",
        depth2: "디자인/개발",
        depth2En: "Design & Development",
      },
    ],
  },
  {
    depth1: "이벤트/파티",
    depth1En: "Events & Parties",
    services: [
      {
        name: "기업 행사/코퍼레이트 파티",
        nameEn: "Corporate Event / Party",
        depth2: "행사 기획",
        depth2En: "Event Planning",
      },
      {
        name: "데뷰 기획 및 스타일링",
        nameEn: "Debut Planning & Styling",
        depth2: "행사 기획",
        depth2En: "Event Planning",
      },
      {
        name: "라이브 밴드/DJ/가수 섭외",
        nameEn: "Live Band / DJ / Singer Booking",
        depth2: "촬영 및 섭외",
        depth2En: "Photography & Booking",
      },
      {
        name: "맞춤 디자인 케이크 제작",
        nameEn: "Custom Cake Design",
        depth2: "음식 및 케이터링",
        depth2En: "Food & Catering",
      },
      {
        name: "비디오케 및 사운드 시스템 대여",
        nameEn: "Videoke & Sound System Rental",
        depth2: "대여/렌탈",
        depth2En: "Rentals",
      },
      {
        name: "생일/기념일 파티 기획",
        nameEn: "Birthday / Anniversary Party Planning",
        depth2: "행사 기획",
        depth2En: "Event Planning",
      },
      {
        name: "세례식 기획",
        nameEn: "Christening Planning",
        depth2: "행사 기획",
        depth2En: "Event Planning",
      },
      {
        name: "스냅 사진 및 영상 촬영",
        nameEn: "Event Photo & Video Coverage",
        depth2: "촬영 및 섭외",
        depth2En: "Photography & Booking",
      },
      {
        name: "웨딩 플래닝",
        nameEn: "Wedding Planning",
        depth2: "행사 기획",
        depth2En: "Event Planning",
      },
      {
        name: "텐트/테이블/의자 대여",
        nameEn: "Tent / Table / Chair Rental",
        depth2: "대여/렌탈",
        depth2En: "Rentals",
      },
      {
        name: "통돼지구이 배달 및 케이터링",
        nameEn: "Lechon Delivery & Catering",
        depth2: "음식 및 케이터링",
        depth2En: "Food & Catering",
      },
      {
        name: "파티 뷔페/음식 케이터링",
        nameEn: "Party Buffet / Food Catering",
        depth2: "음식 및 케이터링",
        depth2En: "Food & Catering",
      },
      {
        name: "파티 소품/포토부스 대여",
        nameEn: "Party Props / Photobooth Rental",
        depth2: "대여/렌탈",
        depth2En: "Rentals",
      },
      {
        name: "푸드 카트 렌탈",
        nameEn: "Food Cart Rental",
        depth2: "음식 및 케이터링",
        depth2En: "Food & Catering",
      },
      {
        name: "행사 진행자 섭외",
        nameEn: "Event MC Booking",
        depth2: "촬영 및 섭외",
        depth2En: "Photography & Booking",
      },
      {
        name: "헤어 및 메이크업",
        nameEn: "Hair & Makeup",
        depth2: "촬영 및 섭외",
        depth2En: "Photography & Booking",
      },
    ],
  },
  {
    depth1: "레슨/튜터링",
    depth1En: "Lessons & Tutoring",
    services: [
      {
        name: "가상 비서 실무 교육",
        nameEn: "Virtual Assistant Training",
        depth2: "취업/직무 준비",
        depth2En: "Career Preparation",
      },
      {
        name: "기초 타갈로그어/비사야어 레슨",
        nameEn: "Basic Tagalog/Bisaya Lessons",
        depth2: "어학 레슨",
        depth2En: "Language Lessons",
      },
      {
        name: "댄스/줌바 레슨",
        nameEn: "Dance / Zumba Lessons",
        depth2: "예체능/취미",
        depth2En: "Arts & Hobbies",
      },
      {
        name: "비즈니스 영어 튜터링",
        nameEn: "Business English Tutoring",
        depth2: "어학 레슨",
        depth2En: "Language Lessons",
      },
      {
        name: "수영 레슨",
        nameEn: "Swimming Lessons",
        depth2: "예체능/취미",
        depth2En: "Arts & Hobbies",
      },
      {
        name: "외국인 대상 영어 회화",
        nameEn: "English Conversation for Foreigners",
        depth2: "어학 레슨",
        depth2En: "Language Lessons",
      },
      {
        name: "요리/베이킹 레슨",
        nameEn: "Cooking / Baking Lessons",
        depth2: "예체능/취미",
        depth2En: "Arts & Hobbies",
      },
      {
        name: "프로그래밍/코딩 레슨",
        nameEn: "Programming / Coding Lessons",
        depth2: "취업/직무 준비",
        depth2En: "Career Preparation",
      },
      {
        name: "피아노/기타/보컬 레슨",
        nameEn: "Piano / Guitar / Vocal Lessons",
        depth2: "예체능/취미",
        depth2En: "Arts & Hobbies",
      },
      {
        name: "BPO/콜센터 취업 준비",
        nameEn: "BPO / Call Center Job Prep",
        depth2: "취업/직무 준비",
        depth2En: "Career Preparation",
      },
      {
        name: "IELTS / OET / TOEFL 준비",
        nameEn: "IELTS / OET / TOEFL Prep",
        depth2: "시험 준비",
        depth2En: "Exam Preparation",
      },
      {
        name: "PRC 보드 시험 준비",
        nameEn: "PRC Board Exam Prep",
        depth2: "시험 준비",
        depth2En: "Exam Preparation",
      },
    ],
  },
];
