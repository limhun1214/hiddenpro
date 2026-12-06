-- 20261206_docs_content_fix.sql 되돌리기: 실행 직전 원문으로 복구
BEGIN;

-- support_pages 1 (company)
UPDATE support_pages SET is_active = true
WHERE id = 1 AND slug = 'company';

-- support_pages 3 (guide)
UPDATE support_pages SET content = $doc$ 고객(Customer) 이용 가이드                                                          
                                                                                        ---                                                                                 
  1. 가입 & 온보딩                                                                                                                                                          
  1. 앱 첫 화면에서 Google 또는 Apple 계정으로 소셜 로그인합니다.                       2. 로그인 후 역할 선택 화면에서 "고객" 을 선택합니다.                               
  3. 이름·연락처 등 기본 프로필을 입력하면 메인 홈으로 진입합니다.
  4. 추천인 코드가 있다면 가입 직후 추천 코드 입력 화면에서 등록하면 보너스 크레딧을
  받을 수 있습니다.

  ---
  2. 견적 요청 만들기

  1. 하단 탭 또는 홈의 "견적 요청" 버튼을 탭합니다 (/request).
  2. 서비스 카테고리를 선택합니다 (예: 청소, 인테리어, 법률 상담 등).
  3. 채팅 형식의 동적 질문 폼에 답변합니다.
    - 질문은 카테고리에 따라 다르게 표시됩니다.
    - 날짜·장소·상세 요구사항을 순서대로 입력합니다.
  4. 최종 확인 후 "요청 제출" 을 누르면 요청이 등록됩니다.
  5. 요청은 48시간 동안 유효하며, 그 안에 전문가가 견적을 보냅니다.
    - 5개 이상의 견적이 들어오면 추가 견적은 자동으로 차단됩니다.

  ---
  3. 견적 수신 & 비교

  1. 전문가가 견적을 보내면 알림(push/인앱) 이 옵니다.
  2. /quotes/received 또는 홈에서 받은 견적 목록을 확인합니다.
  3. 각 견적에는 다음이 포함됩니다:
    - 전문가 프로필 (평점, 리뷰 수, 소개)
    - 제안 금액 및 설명
    - 예상 작업 일정
  4. 여러 견적을 비교하여 원하는 전문가를 선택합니다.

  ---
  4. 채팅 & 매칭 확정

  1. 마음에 드는 견적의 "채팅하기" 버튼을 누르면 1:1 채팅방이 열립니다
  (/chat/[room_id]).
  2. 채팅으로 세부 사항을 조율합니다 (일정, 금액, 범위 등).
  3. 협의가 완료되면 "매칭 확정" 버튼을 눌러 계약을 확정합니다.
    - 이 시점에 요청 상태가 OPEN → MATCHED로 전환됩니다.
    - 다른 전문가의 견적은 자동으로 마감됩니다.
  4. 작업이 끝나면 채팅방에서 "완료 처리" 를 합니다.

  ---
  5. 리뷰 작성

  1. 매칭 완료 후 해당 전문가에게 리뷰를 남길 수 있습니다 (/customer/my-reviews).     
  2. 별점(1~5)과 텍스트 후기를 입력합니다.
  3. 리뷰는 전문가 프로필에 공개되며, 같은 전문가에게는 한 번만 작성할 수 있습니다.   
  4. 작성한 리뷰는 수정·삭제가 제한됩니다 (허위 리뷰 방지).

  ---
  6. 크레딧 & 결제

  - 고객은 기본적으로 무료로 견적 요청을 할 수 있습니다.
  - 크레딧은 두 종류입니다:
    - 보너스 크레딧: 추천 프로그램·이벤트로 지급, 결제 시 우선 차감
    - 일반 크레딧: 직접 구매 또는 충전
  - 크레딧 잔액 및 내역은 /profile 또는 지갑 메뉴에서 확인할 수 있습니다.

  ---
  7. 추천 프로그램

  1. /referral 메뉴에서 내 추천 코드를 확인합니다.
  2. 친구에게 코드를 공유합니다.
  3. 친구가 가입·첫 활동을 완료하면 양쪽 모두 보너스 크레딧을 받습니다.
  4. 추천 구조는 4가지 방향을 지원합니다:
    - 고객 → 고객
    - 고객 → 전문가
    - 전문가 → 고객
    - 전문가 → 전문가
  5. 보너스 크레딧의 유효기간은 지급일로부터 1년입니다.

  ---
  8. 알림

  - 다음 상황에서 알림이 발송됩니다:
    - 새 견적 도착
    - 채팅 메시지 수신
    - 매칭 확정/완료
    - 크레딧 지급
    - 요청 만료 임박 (48시간 이내)
  - 알림 설정은 /notifications 또는 프로필 설정에서 조정할 수 있습니다.

  ---
  9. 프로필 & 계정 관리

  - /profile 에서 다음을 관리합니다:
    - 이름·연락처·프로필 사진
    - 크레딧 잔액 및 내역
    - 내 요청 이력
    - 언어 설정 (한국어 / English)
    - 로그아웃 및 계정 탈퇴

  ---
  10. 고객 지원

  - 문의사항은 /support/inquiry 에서 접수합니다.
  - 자주 묻는 질문(FAQ)은 /support 카테고리별로 확인할 수 있습니다.
  - 서비스 이용약관·개인정보처리방침은 /legal/terms, /legal/privacy 에서 확인합니다.  
  - 사업자 정보는 /support/business-info 에서 확인합니다.

  ---
  요약: 고객 이용 흐름

  가입 → 견적 요청 작성 → 견적 수신(최대 5개) → 채팅으로 협의
  → 매칭 확정 → 서비스 완료 → 리뷰 작성$doc$,
  content_en = $doc$ Customer Guide
  ---
  1. Sign Up & Onboarding
  1. On the app's first screen, sign in with your Google or Apple account.
  2. After signing in, select "Customer" on the role selection screen.
  3. Enter your basic profile details, such as your name and contact number, and you will enter the main home screen.
  4. If you have a referral code, you can enter it on the referral code screen right after signing up to receive Bonus Credits.

  ---
  2. Creating a Quote Request

  1. Tap the "Request a Quote" button on the bottom tab or on the home screen (/request).
  2. Select a service category (e.g., cleaning, interior design, legal consultation).
  3. Answer the dynamic question form, which works like a chat.
    - The questions shown differ depending on the category.
    - Enter the date, location, and detailed requirements in order.
  4. After a final review, tap "Submit Request" to post your request.
  5. Your request is valid for 48 hours, and Pros will send quotes within that time.
    - Once 5 or more quotes have been received, additional quotes are automatically blocked.

  ---
  3. Receiving & Comparing Quotes

  1. When a Pro sends a quote, you will get a notification (push/in-app).
  2. Check the list of received quotes at /quotes/received or on the home screen.
  3. Each quote includes the following:
    - The Pro's profile (rating, number of reviews, introduction)
    - The proposed price and description
    - The estimated work schedule
  4. Compare several quotes and choose the Pro you want.

  ---
  4. Chat & Confirming a Match

  1. Tap the "Chat" button on a quote you like to open a one-on-one chat room
  (/chat/[room_id]).
  2. Work out the details in the chat (schedule, price, scope, etc.).
  3. Once you have reached an agreement, tap the "Confirm Match" button to confirm the contract.
    - At this point, the request status changes from OPEN to MATCHED.
    - Quotes from other Pros are automatically closed.
  4. When the work is finished, select "Mark as Completed" in the chat room.

  ---
  5. Writing a Review

  1. After the match is completed, you can leave a review for that Pro (/customer/my-reviews).
  2. Enter a star rating (1-5) and a written review.
  3. Your review is shown publicly on the Pro's profile, and you can write only one review for the same Pro.
  4. Editing and deleting a submitted review is restricted (to prevent fake reviews).

  ---
  6. Credits & Payment

  - Customers can request quotes for free by default.
  - There are two kinds of Credits:
    - Bonus Credits: Granted through the referral program and events; deducted first when paying
    - Regular Credits: Purchased or topped up directly
  - You can check your Credits balance and history at /profile or in the Wallet menu.

  ---
  7. Referral Program

  1. Find your referral code in the /referral menu.
  2. Share the code with your friends.
  3. When your friend signs up and completes their first activity, both of you receive Bonus Credits.
  4. The referral structure supports 4 directions:
    - Customer → Customer
    - Customer → Pro
    - Pro → Customer
    - Pro → Pro
  5. Bonus Credits are valid for 1 year from the date they are granted.

  ---
  8. Notifications

  - Notifications are sent in the following situations:
    - A new quote arrives
    - A chat message is received
    - A match is confirmed/completed
    - Credits are granted
    - Your request is about to expire (within 48 hours)
  - You can adjust notification settings at /notifications or in your profile settings.

  ---
  9. Profile & Account Management

  - Manage the following at /profile:
    - Name, contact number, and profile photo
    - Credits balance and history
    - My request history
    - Language setting (한국어 / English)
    - Log out and delete account

  ---
  10. Customer Support

  - Submit inquiries at /support/inquiry.
  - Frequently asked questions (FAQ) are available by category at /support.
  - Check the Terms of Service and Privacy Policy at /legal/terms and /legal/privacy.
  - Check the business information at /support/business-info.

  ---
  Summary: Customer Flow

  Sign up → Write a quote request → Receive quotes (up to 5) → Discuss in chat
  → Confirm the match → Service completed → Write a review$doc$
WHERE id = 3 AND slug = 'guide';

-- support_pages 6 (guide)
UPDATE support_pages SET content = $doc$# HiddenPro 전문가(Pro) 사용 가이드

> 최종 업데이트: 2026-04-01  
> 대상: 서비스 제공자(Pro) 역할로 가입한 모든 사용자

---

## 목차

1. [가입 & 프로필 설정](#1-가입--프로필-설정)
2. [크레딧(Credits) 시스템 이해](#2-크레딧credits-시스템-이해)
3. [의뢰 탐색하기](#3-의뢰-탐색하기)
4. [견적 제출하기](#4-견적-제출하기)
5. [채팅 & 매칭 확정](#5-채팅--매칭-확정)
6. [리뷰 관리](#6-리뷰-관리)
7. [지갑(Wallet) 관리](#7-지갑wallet-관리)
8. [추천 프로그램](#8-추천-프로그램)
9. [신뢰 인증 뱃지](#9-신뢰-인증-뱃지)
10. [고객지원 이용](#10-고객지원-이용)
11. [주요 정책 & 규칙](#11-주요-정책--규칙)
12. [자주 묻는 질문 (FAQ)](#12-자주-묻는-질문-faq)

---

## 1. 가입 & 프로필 설정

### 1.1 가입 방법

1. HiddenPro 메인 페이지 접속
2. 회원가입 모달에서 **"Pro(전문가)"** 역할 선택
3. Google 또는 Facebook으로 소셜 로그인
4. 가입 완료 후 프로필 설정 진행

> **주의**: 가입 시 역할(고객/전문가)은 이후 변경이 불가합니다. 반드시 올바른 역할을 선택하세요.

---

### 1.2 프로필 설정 (`/profile`)

프로필은 고객이 나를 신뢰할 수 있는 첫 인상입니다. 아래 항목을 빠짐없이 입력하세요.

| 항목 | 설명 | 비고 |
|---|---|---|
| 프로필 사진 | 최대 5MB, webp 자동 변환 | 변경 후 쿨타임 적용 |
| 표시 이름 | 고객에게 노출되는 이름 | 필수 |
| 소개글 | 경력·전문 분야 어필 | 50~500자 |
| 서비스 카테고리 | 제공 가능한 서비스 다중 선택 | 필수 |
| 서비스 지역 | 활동 가능 지역 선택 | 필수 |

> **팁**: 소개글에 경력 연수, 대표 시공 사례, 자격증 등을 구체적으로 작성할수록 낙찰률이 높아집니다.

---

## 2. 크레딧(Credits) 시스템 이해

### 2.1 크레딧이란?

크레딧은 HiddenPro 플랫폼 내부 가상 토큰입니다.  
**견적을 발송할 때 크레딧이 차감**되며, 법정 화폐(₱)로 직접 결제하지 않습니다.

### 2.2 크레딧 종류

| 종류 | 설명 | 차감 순서 |
|---|---|---|
| **Bonus Credits** | 추천 보상, 관리자 지급 등으로 획득 | **먼저** 차감됨 |
| **Real Credits** | 직접 구매한 크레딧 | Bonus 소진 후 차감 |

> **예시**: Bonus 30 + Real 70 보유 중 40 크레딧 견적 발송 시  
> → Bonus 30 전액 + Real 10 차감 (원장에 2건으로 기록)

### 2.3 크레딧 획득 방법

- **직접 구매**: 지갑 → 충전 (GCash / 카드 / 계좌이체)
- **추천 보상**: 다른 전문가 또는 고객을 추천하면 150 크레딧 지급
- **환불**: 미낙찰 견적 자동 환불 (48시간 만료 또는 타 전문가 낙찰 시)
- **관리자 지급**: 이벤트, 불편 보상 등

### 2.4 크레딧 차감 시점

```
[견적 제출] 버튼 클릭 → 즉시 차감 (에스크로 없음)
```

낙찰 여부와 관계없이 **견적 발송 즉시 차감**됩니다.  
단, 아래 경우에는 **자동 환불**됩니다.

| 환불되는 경우 | 환불 안 되는 경우 |
|---|---|
| 고객 48시간 무응답 (만료) | 낙찰 후 전문가 본인이 취소 |
| 다른 전문가가 낙찰됨 | 낙찰 후 고객이 취소 (정책별 상이) |
| 고객이 요청서 취소 | — |

---

## 3. 의뢰 탐색하기

### 3.1 새로운 의뢰 목록 (`/pro/requests`)

메인 메뉴 → **"새로운 요청"** 탭에서 현재 견적 대기 중인 의뢰를 확인합니다.

**표시 정보:**
- 서비스 카테고리 및 세부 내용
- 고객 평점 및 리뷰 수
- 게시 경과 시간
- **FOMO 타이머**: 마감까지 남은 시간 (최대 48시간)
- **경쟁 현황**: "N명이 이미 입찰 중" (경쟁 강도 파악)

### 3.2 의뢰 필터링

| 필터 | 옵션 |
|---|---|
| 카테고리 | 내가 선택한 서비스 분야 기준 자동 노출 |
| 지역 | 내 서비스 지역 기준 자동 노출 |
| 상태 | OPEN(대기 중)만 표시 |

> **팁**: 게시 직후 빠르게 견적을 보낼수록 노출 우선순위가 높아집니다.

### 3.3 탭 구분

| 탭 | 표시 조건 |
|---|---|
| **새로운 요청** | 내가 아직 견적을 보내지 않은 OPEN 상태 의뢰 |
| **보낸 견적 > 진행 중** | 견적 발송 완료 후 대기 중, 낙찰 후 |
| **보낸 견적 > 보관함** | 탈락, 만료, 취소된 견적 (7일 후 자동 숨김) |

---

## 4. 견적 제출하기

### 4.1 견적 작성 화면 (`/pro/requests/[id]`)

의뢰 목록에서 카드를 클릭하면 상세 화면으로 이동합니다.

**입력 항목:**

| 항목 | 설명 | 조건 |
|---|---|---|
| 견적 금액 | 크레딧 단위로 입력 | 0 초과 필수 |
| 제안 내용 | 작업 방법, 예상 일정, 차별점 | 50자 이상 필수 |
| 포트폴리오 이미지 | 이전 작업물 사진 | 최대 3장 |
| 품질 보증 | 보증 내용 입력 (선택) | 선택 사항 |

### 4.2 견적 제출 절차

```
1. 의뢰 상세 내용 확인
2. 견적 금액 및 제안 내용 작성
3. 포트폴리오 이미지 업로드 (선택)
4. 하단 플로팅 버튼 "[N크레딧으로 견적 보내기]" 클릭
5. 크레딧 즉시 차감 + 고객에게 알림 발송
```

### 4.3 견적 제출 제한 규칙

- **1개 의뢰 최대 5개** 견적까지만 수락 (5명 이후 신규 발송 차단)
- 크레딧 잔액 부족 시 제출 불가 → 충전 페이지로 이동
- 이미 내가 견적을 보낸 의뢰에 중복 발송 불가

> **전략 팁**: 견적 금액보다 **제안 내용의 구체성**이 낙찰에 더 큰 영향을 미칩니다.  
> 작업 기간, 사용 재료, 애프터서비스 정책 등을 명확히 작성하세요.

---

## 5. 채팅 & 매칭 확정

### 5.1 견적 수락 후 흐름

```
고객이 내 견적 수락
    ↓
채팅방 자동 생성 (status: OPEN)
    ↓
알림 수신: "견적이 수락되었습니다"
    ↓
/chat → 해당 채팅방 입장
```

### 5.2 채팅방 기능

| 기능 | 설명 |
|---|---|
| 실시간 메시지 | 고객과 1:1 직접 소통 |
| 이미지 전송 | 시공 현장 사진, 견적서, 영수증 등 공유 |
| 고객 신뢰 정보 | 고객 평점, 리뷰 수 확인 가능 |
| 신고 기능 | 부적절한 요청 또는 사기 의심 시 신고 |

### 5.3 매칭 확정 (`[매칭 확정하기]`)

서비스 제공이 완료되면 채팅방 내 **[매칭 확정하기]** 버튼을 눌러 완료 처리합니다.

```
[매칭 확정하기] 클릭
    ↓
채팅방 status: MATCHED
    ↓
고객에게 알림 발송
    ↓
고객이 리뷰를 작성할 수 있는 상태로 전환
```

> **중요**: 매칭 확정은 **서비스 완료 후** 눌러야 합니다.  
> 확정 전에는 리뷰를 받을 수 없으며, 확정 후 30일이 지나면 자동으로 보관함으로 이동됩니다.

### 5.4 채팅방 상태 흐름

```
OPEN (견적 수락됨) → MATCHED (서비스 완료 확정) → CLOSED (리뷰 완료 or 30일 경과)
```

---

## 6. 리뷰 관리

### 6.1 리뷰 시스템 특징

- **1-way 리뷰**: 고객만 전문가에게 리뷰를 작성합니다 (전문가→고객 리뷰 없음)
- **1회 제한**: 동일 고객의 중복 리뷰 불가 (UNIQUE 제약)
- **수정 불가**: 제출된 리뷰는 고객도 수정할 수 없습니다
- **실시간 반영**: 리뷰 작성 즉시 내 평균 별점과 리뷰 수가 업데이트됩니다

### 6.2 리뷰 대시보드 (`/pro/reviews`)

- 평균 별점 (1~5점)
- 전체 리뷰 수
- 개별 리뷰 목록 (최신순)
- 각 리뷰의 원본 견적 내용 확인 가능

### 6.3 리뷰 숨김 요청

부적절하다고 판단되는 리뷰는 **숨김 요청**을 할 수 있습니다.

```
해당 리뷰 → [숨김 요청] → 관리자 검토 → 승인 시 공개 목록에서 제거
```

> 숨김 처리는 관리자의 승인이 필요하며, 단순 별점 불만족만으로는 처리되지 않습니다.

---

## 7. 지갑(Wallet) 관리

### 7.1 잔액 확인 (`/pro/wallet`)

| 항목 | 설명 |
|---|---|
| **Real Credits** | 직접 구매한 잔액 |
| **Bonus Credits** | 추천·보상으로 받은 잔액 |
| **Total Available** | Real + Bonus 합산 |

### 7.2 크레딧 충전

1. 지갑 → **[충전]** 버튼
2. 패키지 선택

| 패키지 | 금액 | 비고 |
|---|---|---|
| 100 Credits | 기본가 | — |
| 300 Credits | 할인가 | X% 절약 |
| 500 Credits | 최적가 | 가장 유리 |

3. 결제 수단 선택: **GCash / PayMaya / 신용카드 / 계좌이체**
4. 결제 완료 후 실시간 크레딧 반영
5. 영수증 이메일 자동 발송

### 7.3 거래 내역 조회

모든 거래는 **INSERT-ONLY 원장**에 기록되어 수정·삭제가 불가능합니다.

| 거래 유형 | 색상 | 설명 |
|---|---|---|
| CHARGE | 초록 | 직접 구매 |
| BONUS | 초록 | 추천·이벤트 보상 |
| REFUND | 초록 | 미낙찰 자동 환불 |
| DEDUCT_QUOTE | 빨강 | 견적 발송 차감 |
| ADMIN_DEBIT | 빨강 | 정책 위반 차감 |

### 7.4 출금(Payout) 신청

적립된 크레딧은 은행 계좌로 출금할 수 있습니다.

**출금 조건:**
- 최소 출금 금액: 1,000 Credits 이상
- 은행 계좌 등록 필수
- 전화 인증 완료 필수
- 진행 중인 분쟁 없음

**출금 절차:**
```
[출금 신청] → 금액 입력 → 은행 계좌 선택 → 신청 완료
    ↓
PENDING (신청 접수)
    ↓
APPROVED (관리자 승인)
    ↓
PAID (계좌 입금 완료, 영업일 1~3일 소요)
```

---

## 8. 추천 프로그램

### 8.1 내 추천 코드 (`/referral`)

프로필 → 추천 허브에서 나만의 고유 추천 코드를 확인하세요.  
지인이 내 코드로 가입하면 **양쪽 모두 보상**을 받습니다.

### 8.2 추천 보상 매트릭스

| 추천 방향 | 내 보상 | 상대 보상 |
|---|---|---|
| **전문가 → 전문가** | 150 Credits | 150 Credits |
| **전문가 → 고객** | 150 Credits + 쿠폰 | 쿠폰 |
| **고객 → 전문가** | 쿠폰 | 150 Credits + 쿠폰 |
| **고객 → 고객** | 쿠폰 | 쿠폰 |

> **전문가→전문가** 추천이 가장 높은 보상을 제공합니다.

### 8.3 쿠폰 사용 방법

1. 지갑 또는 추천 허브 → **[쿠폰 코드 입력]**
2. 코드 입력 후 **[적용]** 클릭
3. 유효한 쿠폰이면 Bonus Credits로 즉시 반영

**쿠폰 유효성 조건:**
- 만료일 이전일 것
- 이미 사용하지 않은 쿠폰일 것
- 본인이 발급한 쿠폰은 본인 사용 불가 (자기 추천 방지)

### 8.4 추천 현황 확인

추천 허브에서 아래 정보를 실시간으로 확인할 수 있습니다.

- 완료된 추천 수 (보상 지급됨)
- 전체 추천 수 (대기 포함)
- 대기 중인 추천 수 (가입 전)
- 추천으로 획득한 총 크레딧

---

## 9. 신뢰 인증 뱃지

뱃지는 고객에게 신뢰도를 높여주는 핵심 요소입니다.  
채팅방과 프로필 카드에 ✓ 표시로 노출됩니다.

### 9.1 전화 인증

```
프로필 → [전화번호 인증] → OTP 입력 → 인증 완료
    ↓
phone_verified = true → ✓ 뱃지 활성화
```

### 9.2 Facebook 연동

```
프로필 → [Facebook 연동] → OAuth 인증 → 연동 완료
    ↓
facebook_url 저장 → ✓ 뱃지 활성화
```

> **권장**: 두 가지 인증을 모두 완료하면 고객 신뢰도와 낙찰률이 크게 향상됩니다.

---

## 10. 고객지원 이용

### 10.1 문의 제출 (`/support/inquiry`)

| 카테고리 | 사용 상황 |
|---|---|
| PAYMENT | 크레딧 충전·출금 관련 분쟁 |
| MATCHING | 의뢰가 들어오지 않거나 매칭 오류 |
| VERIFICATION | 전화·Facebook 인증 문제 |
| REPORT | 고객의 부적절한 행동 신고 |
| OTHER | 위 항목에 해당하지 않는 기타 문의 |

**이미지 첨부**: 최대 5장 (증거 자료 첨부 권장)  
**일일 문의 제한**: 10건

### 10.2 문의 진행 상태

| 상태 | 의미 |
|---|---|
| PENDING (노란색) | 접수 완료, 담당자 배정 전 |
| IN_PROGRESS (파란색) | 담당자 검토 중 |
| RESOLVED (초록색) | 답변 완료 |

---

## 11. 주요 정책 & 규칙

### 11.1 견적 발송 제한 (3-15-0 규칙)

플랫폼 무결성을 위한 3단계 방어 규칙입니다.

| 번호 | 규칙 | 내용 |
|---|---|---|
| **3** | 최대 견적 수 | 1개 의뢰에 최대 5명까지만 견적 발송 가능 |
| **15** | 최소 크레딧 임계값 | 견적 금액 이상의 크레딧 보유 필수 |
| **0** | 미낙찰 자동 환불 | 낙찰되지 않은 견적은 만료 시 자동 환불 |

> 이 규칙은 DB 레벨에서 강제 적용됩니다. 프론트엔드 우회 시에도 서버에서 차단됩니다.

### 11.2 계정 정지 사유

아래 행위는 계정 정지로 이어질 수 있습니다.

- 스팸성 견적 반복 발송
- 허위 정보로 프로필 작성
- 플랫폼 외부에서의 직접 거래 유도
- 고객에 대한 부적절한 행동 (욕설, 협박 등)
- 동일인 다중 계정 생성

### 11.3 계정 탈퇴

```
프로필 → [계정 탈퇴] → 탈퇴 사유 선택 → 확인 키워드 입력 → 탈퇴 완료
```

**탈퇴 처리 내용:**
- 개인정보 마스킹 (이름 → "Deleted User", 이메일 → 익명화)
- 계정 영구 비활성화
- 기존 거래 내역은 정산 목적으로 보관

> **주의**: 탈퇴 후 동일 이메일로 재가입이 제한될 수 있습니다.

---

## 12. 자주 묻는 질문 (FAQ)

**Q. 견적을 보냈는데 고객이 응답하지 않으면 크레딧이 돌아오나요?**  
A. 네. 요청서 게시 후 48시간이 지나면 자동으로 EXPIRED 처리되며, 낙찰되지 않은 견적의 크레딧은 전액 자동 환불됩니다.

---

**Q. 한 의뢰에 몇 명이나 견적을 보낼 수 있나요?**  
A. 최대 5명까지입니다. 이미 5개 견적이 도달한 의뢰에는 새로운 견적 발송이 차단됩니다.

---

**Q. 낙찰 후 고객이 갑자기 취소하면 크레딧은 돌아오나요?**  
A. 낙찰(ACCEPTED) 이후 취소의 경우 환불 여부는 취소 시점과 사유에 따라 정책이 다릅니다. 분쟁 발생 시 고객지원에 문의하세요.

---

**Q. Bonus 크레딧과 Real 크레딧의 차이가 있나요?**  
A. 견적 발송 시에는 동일하게 사용됩니다. 다만 Bonus가 먼저 차감됩니다. 출금(Payout) 가능 여부는 Real 크레딧 기준으로 산정될 수 있습니다.

---

**Q. 전화 인증 없이도 견적을 보낼 수 있나요?**  
A. 견적 발송 자체는 가능합니다. 단, 전화·Facebook 인증 뱃지가 없으면 고객이 신뢰도를 낮게 평가할 수 있어 낙찰률에 영향을 줍니다.

---

**Q. 리뷰를 받았는데 너무 불공정합니다. 삭제할 수 있나요?**  
A. 직접 삭제는 불가하며, 숨김 요청을 통해 관리자 검토를 받을 수 있습니다. 허위 사실이 포함된 리뷰는 관리자 판단에 따라 숨김 처리됩니다.

---

**Q. 추천 코드 보상은 언제 지급되나요?**  
A. 피추천인이 가입 완료 즉시 `process_referral_reward()` RPC가 실행되어 **즉시 지급**됩니다. (별도 대기 시간 없음)

---

**Q. 크레딧 충전 후 환불이 되나요?**  
A. 충전한 크레딧(Real Credits)은 원칙적으로 환불되지 않습니다. 오류나 시스템 문제로 인한 경우 고객지원에 문의하세요.

---

*궁금한 점은 언제든 `/support/inquiry`에서 문의해 주세요.*
$doc$,
  content_en = $doc$# HiddenPro Pro Usage Guide

> Last Updated: 2026-04-01
> Audience: All users who signed up with the Pro (service provider) role

---

## Table of Contents

1. [Sign Up & Profile Setup](#1-sign-up--profile-setup)
2. [Understanding the Credits System](#2-understanding-the-credits-system)
3. [Browsing Requests](#3-browsing-requests)
4. [Submitting a Quote](#4-submitting-a-quote)
5. [Chat & Confirming a Match](#5-chat--confirming-a-match)
6. [Managing Reviews](#6-managing-reviews)
7. [Managing Your Wallet](#7-managing-your-wallet)
8. [Referral Program](#8-referral-program)
9. [Trust Verification Badges](#9-trust-verification-badges)
10. [Using Customer Support](#10-using-customer-support)
11. [Key Policies & Rules](#11-key-policies--rules)
12. [Frequently Asked Questions (FAQ)](#12-frequently-asked-questions-faq)

---

## 1. Sign Up & Profile Setup

### 1.1 How to Sign Up

1. Go to the HiddenPro main page
2. In the sign-up modal, select the **"Pro"** role
3. Sign in with a social login via Google or Facebook
4. After signing up, continue to profile setup

> **Note**: Your role (Customer/Pro) cannot be changed after sign-up. Be sure to select the correct role.

---

### 1.2 Profile Setup (`/profile`)

Your profile is the first impression that lets Customers trust you. Fill in every item below.

| Item | Description | Notes |
|---|---|---|
| Profile photo | Up to 5MB, automatically converted to webp | Cooldown applies after changing |
| Display name | The name shown to Customers | Required |
| Introduction | Highlight your experience and areas of expertise | 50-500 characters |
| Service categories | Select multiple services you can provide | Required |
| Service areas | Select the areas where you can work | Required |

> **Tip**: The more specifically you write your years of experience, notable project examples, and certifications in your introduction, the higher your win rate will be.

---

## 2. Understanding the Credits System

### 2.1 What Are Credits?

Credits are virtual tokens used within the HiddenPro Platform.
**Credits are deducted when you send a quote**, and you do not pay directly in legal tender (₱).

### 2.2 Types of Credits

| Type | Description | Deduction order |
|---|---|---|
| **Bonus Credits** | Earned through referral rewards, administrator grants, etc. | Deducted **first** |
| **Real Credits** | Credits you purchased directly | Deducted after Bonus is used up |

> **Example**: If you hold Bonus 30 + Real 70 and send a quote costing 40 Credits
> → All of the Bonus 30 + Real 10 are deducted (recorded as 2 entries in the ledger)

### 2.3 How to Earn Credits

- **Direct purchase**: Wallet → Top-up (GCash / card / bank transfer)
- **Referral rewards**: You receive 150 Credits for referring another Pro or Customer
- **Refunds**: Automatic refund for quotes that were not chosen (after 48-hour expiry, or when another Pro is chosen)
- **Administrator grants**: Events, compensation for inconvenience, etc.

### 2.4 When Credits Are Deducted

```
Click the [Submit Quote] button → Deducted immediately (no escrow)
```

Credits are deducted **immediately when the quote is sent**, whether or not you are chosen.
However, they are **automatically refunded** in the following cases.

| Refunded | Not refunded |
|---|---|
| Customer does not respond within 48 hours (expiry) | The Pro cancels after being chosen |
| Another Pro is chosen | The Customer cancels after you were chosen (varies by policy) |
| The Customer cancels the request | — |

---

## 3. Browsing Requests

### 3.1 New Request List (`/pro/requests`)

In the main menu, open the **"New Requests"** tab to see requests currently waiting for quotes.

**Information shown:**
- Service category and details
- Customer rating and number of reviews
- Time elapsed since posting
- **FOMO timer**: Time remaining until the deadline (up to 48 hours)
- **Competition status**: "N Pros are already bidding" (to gauge how competitive it is)

### 3.2 Filtering Requests

| Filter | Options |
|---|---|
| Category | Shown automatically based on the service fields you selected |
| Area | Shown automatically based on your service areas |
| Status | Only OPEN (waiting) requests are shown |

> **Tip**: The sooner you send a quote after a request is posted, the higher your display priority.

### 3.3 Tabs

| Tab | Display condition |
|---|---|
| **New Requests** | OPEN requests on which you have not yet sent a quote |
| **Sent Quotes > In Progress** | Quotes that have been sent and are waiting, and quotes after being chosen |
| **Sent Quotes > Archive** | Quotes that were not chosen, expired, or canceled (automatically hidden after 7 days) |

---

## 4. Submitting a Quote

### 4.1 Quote Form (`/pro/requests/[id]`)

Click a card in the request list to go to the detail screen.

**Input fields:**

| Item | Description | Condition |
|---|---|---|
| Quote amount | Enter in Credits | Must be greater than 0 |
| Proposal | Work method, estimated schedule, what sets you apart | At least 50 characters required |
| Portfolio images | Photos of your previous work | Up to 3 |
| Quality guarantee | Enter your guarantee terms (optional) | Optional |

### 4.2 Quote Submission Steps

```
1. Review the request details
2. Write the quote amount and proposal
3. Upload portfolio images (optional)
4. Click the floating button at the bottom, "[Send Quote for N Credits]"
5. Credits are deducted immediately + a notification is sent to the Customer
```

### 4.3 Quote Submission Limits

- **Up to 5 quotes per request** are accepted (new quotes are blocked after the 5th Pro)
- If your Credits balance is insufficient, you cannot submit → you are taken to the top-up page
- You cannot send a duplicate quote on a request on which you have already sent one

> **Strategy tip**: **How specific your proposal is** has a greater effect on winning than the quote amount.
> Clearly state the work period, materials to be used, after-service policy, and so on.

---

## 5. Chat & Confirming a Match

### 5.1 Flow After a Quote Is Accepted

```
Customer accepts my quote
    ↓
Chat room is created automatically (status: OPEN)
    ↓
Notification received: "Your quote has been accepted"
    ↓
/chat → Enter the chat room
```

### 5.2 Chat Room Features

| Feature | Description |
|---|---|
| Real-time messages | Communicate directly one-on-one with the Customer |
| Image sending | Share site photos, quotations, receipts, etc. |
| Customer trust info | View the Customer's rating and number of reviews |
| Report feature | Report inappropriate requests or suspected fraud |

### 5.3 Confirming a Match (`[Confirm Match]`)

When the service has been completed, press the **[Confirm Match]** button in the chat room to mark it as complete.

```
Click [Confirm Match]
    ↓
Chat room status: MATCHED
    ↓
Notification sent to the Customer
    ↓
Switches to a state where the Customer can write a review
```

> **Important**: You must press Confirm Match **after the service is completed**.
> You cannot receive a review before confirming, and 30 days after confirmation it is automatically moved to the archive.

### 5.4 Chat Room Status Flow

```
OPEN (quote accepted) → MATCHED (service completion confirmed) → CLOSED (review completed or 30 days elapsed)
```

---

## 6. Managing Reviews

### 6.1 How the Review System Works

- **1-way reviews**: Only Customers write reviews of Pros (there are no Pro → Customer reviews)
- **1 review limit**: The same Customer cannot write duplicate reviews (UNIQUE constraint)
- **No editing**: A submitted review cannot be edited, even by the Customer
- **Real-time updates**: Your average rating and review count update as soon as a review is written

### 6.2 Review Dashboard (`/pro/reviews`)

- Average rating (1-5)
- Total number of reviews
- List of individual reviews (newest first)
- You can view the original quote for each review

### 6.3 Requesting to Hide a Review

If you believe a review is inappropriate, you can submit a **hide request**.

```
The review → [Request Hide] → Administrator review → If approved, removed from the public list
```

> Hiding requires administrator approval and is not granted merely because you are unhappy with the star rating.

---

## 7. Managing Your Wallet

### 7.1 Checking Your Balance (`/pro/wallet`)

| Item | Description |
|---|---|
| **Real Credits** | Balance you purchased directly |
| **Bonus Credits** | Balance received through referrals and rewards |
| **Total Available** | Real + Bonus combined |

### 7.2 Topping Up Credits

1. Wallet → **[Top-up]** button
2. Select a package

| Package | Price | Notes |
|---|---|---|
| 100 Credits | Standard price | — |
| 300 Credits | Discounted price | Save X% |
| 500 Credits | Best price | Best value |

3. Select a payment method: **GCash / PayMaya / credit card / bank transfer**
4. Credits are reflected in real time after payment is completed
5. A receipt is sent automatically by email

### 7.3 Viewing Transaction History

All transactions are recorded in an **INSERT-ONLY ledger** and cannot be edited or deleted.

| Transaction type | Color | Description |
|---|---|---|
| CHARGE | Green | Direct purchase |
| BONUS | Green | Referral/event rewards |
| REFUND | Green | Automatic refund for quotes not chosen |
| DEDUCT_QUOTE | Red | Deduction for sending a quote |
| ADMIN_DEBIT | Red | Deduction for policy violation |

### 7.4 Requesting a Withdrawal (Payout)

You can withdraw your accumulated Credits to a bank account.

**Withdrawal conditions:**
- Minimum withdrawal amount: 1,000 Credits or more
- Registering a bank account is required
- Phone verification must be completed
- No ongoing disputes

**Withdrawal steps:**
```
[Request Withdrawal] → Enter amount → Select bank account → Request complete
    ↓
PENDING (request received)
    ↓
APPROVED (approved by administrator)
    ↓
PAID (deposited to your account, takes 1-3 business days)
```

---

## 8. Referral Program

### 8.1 My Referral Code (`/referral`)

Find your own unique referral code under Profile → Referral Hub.
When an acquaintance signs up with your code, **both of you receive rewards**.

### 8.2 Referral Reward Matrix

| Referral direction | My reward | Their reward |
|---|---|---|
| **Pro → Pro** | 150 Credits | 150 Credits |
| **Pro → Customer** | 150 Credits + coupon | Coupon |
| **Customer → Pro** | Coupon | 150 Credits + coupon |
| **Customer → Customer** | Coupon | Coupon |

> **Pro → Pro** referrals offer the highest reward.

### 8.3 How to Use a Coupon

1. Wallet or Referral Hub → **[Enter Coupon Code]**
2. Enter the code and click **[Apply]**
3. If the coupon is valid, it is reflected immediately as Bonus Credits

**Coupon validity conditions:**
- It must be before the expiration date
- It must be a coupon that has not already been used
- You cannot use a coupon you issued yourself (to prevent self-referral)

### 8.4 Checking Referral Status

In the Referral Hub, you can see the following in real time.

- Number of completed referrals (reward paid)
- Total number of referrals (including pending)
- Number of pending referrals (not yet signed up)
- Total Credits earned from referrals

---

## 9. Trust Verification Badges

Badges are a key factor in increasing Customer trust.
They are shown with a ✓ mark in chat rooms and on profile cards.

### 9.1 Phone Verification

```
Profile → [Verify Phone Number] → Enter OTP → Verification complete
    ↓
phone_verified = true → ✓ badge activated
```

### 9.2 Facebook Connection

```
Profile → [Connect Facebook] → OAuth authentication → Connection complete
    ↓
facebook_url saved → ✓ badge activated
```

> **Recommended**: Completing both verifications greatly improves Customer trust and your win rate.

---

## 10. Using Customer Support

### 10.1 Submitting an Inquiry (`/support/inquiry`)

| Category | When to use |
|---|---|
| PAYMENT | Disputes about Credits top-ups or withdrawals |
| MATCHING | No requests coming in, or matching errors |
| VERIFICATION | Problems with phone or Facebook verification |
| REPORT | Reporting inappropriate Customer behavior |
| OTHER | Any other inquiry that does not fit the above |

**Image attachments**: Up to 5 (attaching evidence is recommended)
**Daily inquiry limit**: 10

### 10.2 Inquiry Status

| Status | Meaning |
|---|---|
| PENDING (yellow) | Received, not yet assigned to a staff member |
| IN_PROGRESS (blue) | Being reviewed by a staff member |
| RESOLVED (green) | Answered |

---

## 11. Key Policies & Rules

### 11.1 Quote Sending Limits (the 3-15-0 Rule)

This is a 3-part defense rule for Platform integrity.

| No. | Rule | Details |
|---|---|---|
| **3** | Maximum number of quotes | Only up to 5 Pros can send quotes on 1 request |
| **15** | Minimum Credits threshold | You must hold at least as many Credits as the quote amount |
| **0** | Automatic refund for quotes not chosen | Quotes that are not chosen are automatically refunded when they expire |

> This rule is enforced at the DB level. Even if the frontend is bypassed, it is blocked on the server.

### 11.2 Grounds for Account Suspension

The following actions can lead to account suspension.

- Repeatedly sending spam quotes
- Creating a profile with false information
- Inducing direct transactions outside the Platform
- Inappropriate behavior toward Customers (abusive language, threats, etc.)
- Creating multiple accounts by the same person

### 11.3 Deleting Your Account

```
Profile → [Delete Account] → Select a reason → Enter the confirmation keyword → Deletion complete
```

**What happens when you delete your account:**
- Personal information is masked (name → "Deleted User", email → anonymized)
- The account is permanently deactivated
- Past transaction records are retained for settlement purposes

> **Note**: You may be restricted from signing up again with the same email after deletion.

---

## 12. Frequently Asked Questions (FAQ)

**Q. If I sent a quote and the Customer does not respond, do I get my Credits back?**
A. Yes. 48 hours after a request is posted, it is automatically set to EXPIRED, and the Credits for quotes that were not chosen are fully refunded automatically.

---

**Q. How many Pros can send a quote on one request?**
A. Up to 5. On a request that has already received 5 quotes, sending new quotes is blocked.

---

**Q. If the Customer suddenly cancels after I am chosen, do I get my Credits back?**
A. For cancellations after being chosen (ACCEPTED), whether you are refunded depends on the policy for the timing and reason of the cancellation. If a dispute arises, please contact Customer Support.

---

**Q. Is there a difference between Bonus Credits and Real Credits?**
A. They are used the same way when sending a quote. However, Bonus Credits are deducted first. Whether you can withdraw (Payout) may be calculated based on Real Credits.

---

**Q. Can I send quotes without phone verification?**
A. Sending quotes itself is possible. However, without the phone/Facebook verification badges, Customers may rate your trustworthiness lower, which affects your win rate.

---

**Q. I received a review that is very unfair. Can I delete it?**
A. You cannot delete it yourself, but you can have an administrator review it through a hide request. Reviews that contain false statements will be hidden at the administrator's discretion.

---

**Q. When are referral code rewards paid?**
A. The `process_referral_reward()` RPC runs as soon as the referred person completes sign-up, and the reward is **paid immediately**. (There is no separate waiting period.)

---

**Q. Can I get a refund after topping up Credits?**
A. Credits you top up (Real Credits) are, in principle, non-refundable. If it is due to an error or a system problem, please contact Customer Support.

---

*If you have any questions, contact us anytime at `/support/inquiry`.*$doc$
WHERE id = 6 AND slug = 'guide';

-- support_pages 8 (general)
UPDATE support_pages SET content = $doc$📋 HiddenPro 자주 묻는 질문 (FAQ)
최종 수정일: 2026년 3월 31일

제1장 일반 질문
Q1. HiddenPro는 어떤 서비스인가요?
HiddenPro는 서비스가 필요한 고객과 **전문 서비스를 제공하는 전문가(Pro)**를 연결하는 온라인 매칭 플랫폼입니다. 청소, 인테리어, 과외, 웨딩, 뷰티 등 다양한 분야의 전문가를 쉽고 빠르게 찾을 수 있습니다.

Q2. HiddenPro는 어떤 국가에서 이용할 수 있나요?
현재 필리핀 전역에서 서비스를 제공하고 있습니다.

Q3. 앱을 다운로드해야 하나요?
웹사이트(www.hiddenpro.ph)에서 바로 이용하실 수 있습니다. 모바일 앱도 곧 출시 예정입니다.

Q4. 회원가입은 어떻게 하나요?

웹사이트 접속
소셜 로그인(Google, Apple, Facebook) 또는 이메일로 가입
휴대전화 SMS 인증 완료
가입 완료!


Q5. 휴대전화 인증은 왜 필요한가요?
계정 보안과 서비스 신뢰도를 위해 SMS OTP 인증이 필수입니다. 이를 통해 중복 계정 생성과 어뷰징을 방지합니다.

Q6. 계정을 탈퇴하고 싶어요.
설정 > 계정 관리 > 회원 탈퇴에서 진행할 수 있습니다. 단, 진행 중인 거래가 있는 경우 완료 후 탈퇴가 가능하며, 잔여 Credits는 환불되지 않습니다.

제2장 고객 (Customer) FAQ
Q7. 서비스 이용료가 있나요?
아니요, 고객은 완전 무료로 이용할 수 있습니다. 견적 요청, 비교, 채팅 모두 무료입니다.

Q8. 서비스는 어떻게 요청하나요?

[견적 요청] 버튼 클릭
원하는 서비스 카테고리 선택
챗봇 형식의 질문에 답변 (서비스 내용, 희망 일시, 지역 등)
요청서 제출 완료


Q9. 견적은 몇 개까지 받을 수 있나요?
요청서당 최대 5개의 견적을 받을 수 있습니다.

Q10. 견적은 얼마나 기다려야 받을 수 있나요?
요청서 제출 후 48시간 이내에 전문가들이 견적을 발송합니다. 인기 카테고리는 보통 몇 시간 내에 견적을 받으실 수 있습니다.

Q11. 마음에 드는 전문가가 없으면 어떻게 하나요?
48시간 후 요청서가 자동 만료되며, 비용 없이 새로 요청하실 수 있습니다.

Q12. 전문가는 어떻게 선택하나요?
각 전문가의 프로필, 포트폴리오, 리뷰, 견적 금액을 비교하고 마음에 드는 전문가를 선택하세요. 선택 후 채팅으로 상세 상담을 진행할 수 있습니다.

Q13. 서비스 대금은 어떻게 지불하나요?
전문가에게 직접 지불합니다. 현금, GCash, Maya 등 전문가와 협의하여 결정하세요. 플랫폼에서 별도 수수료를 받지 않습니다.

Q14. 매칭 확정은 어떻게 하나요?
채팅방에서 전문가와 상담 후 서비스 내용, 가격, 일정에 합의가 되면 [매칭 확정] 버튼을 클릭하세요.

Q15. 매칭 확정 후 취소할 수 있나요?
매칭 확정 후에는 원칙적으로 취소가 어렵습니다. 취소가 필요한 경우 전문가와 직접 협의하시거나 고객센터로 문의해 주세요.

Q16. 서비스가 마음에 들지 않으면 어떻게 하나요?
서비스 품질 문제는 전문가와 직접 협의해 주세요. HiddenPro는 중개 플랫폼으로서 서비스 품질에 대한 책임은 전문가에게 있습니다. 단, 사기나 심각한 문제가 발생한 경우 고객센터로 신고해 주세요.

Q17. 리뷰는 어떻게 작성하나요?
매칭 확정 후 서비스를 이용한 고객만 리뷰를 작성할 수 있습니다. 채팅방 또는 받은 견적 목록에서 [리뷰 작성] 버튼을 클릭하세요.

Q18. 견적 요청을 남용하면 어떻게 되나요?
허위 요청, 반복적 취소, 정보 수집 목적 등 부당한 목적으로 견적 요청을 남용하는 경우, 서비스 이용이 제한되거나 계정에 경고가 부여될 수 있습니다.

제3장 전문가 (Pro) FAQ
Q19. 전문가로 등록하려면 어떻게 하나요?

일반 회원가입 완료
[전문가로 전환] 메뉴 선택
서비스 분야, 활동 지역, 포트폴리오 등 전문가 정보 입력
승인 완료


Q20. 전문가 등록에 비용이 있나요?
전문가 등록은 무료입니다. 단, 견적 발송 시 Credits가 필요합니다.

Q21. 서비스는 몇 개까지 등록할 수 있나요?
프로필에 등록할 수 있는 '제공 서비스(카테고리)'는 최대 5개입니다.

Q22. Credits란 무엇인가요?
Credits는 HiddenPro 플랫폼 내에서 견적 발송에 사용되는 디지털 유틸리티입니다. 법정 화폐가 아니며, 플랫폼 내에서만 사용할 수 있습니다.

Q23. Credits는 어떻게 충전하나요?

[지갑] 메뉴 → [Top-up Credits] 클릭
충전 금액 선택
결제 수단 선택 (GCash, Maya 등)
결제 완료 → Credits 즉시 반영


Q24. Credits 충전 비율은 어떻게 되나요?
₱1 = 1 Credit (1:1 비율)

Q25. 견적 발송 비용은 얼마인가요?
1건당 400 Credits입니다. (정책에 따라 변동될 수 있음)

Q26. 고객이 내 견적을 선택 안 하면 Credits는 어떻게 되나요?

고객이 열람하지 않은 경우: 요청서 취소/만료 시 자동 환불
고객이 열람한 경우: 환불 불가 (플랫폼 매출로 귀속)


Q27. Bonus Credits란 무엇인가요?
가입 보너스, 추천 프로그램, 이벤트 등을 통해 무상으로 지급되는 Credits입니다.
항목유상 CreditsBonus Credits획득 방법직접 충전이벤트/보너스차감 순서2순위1순위 (먼저 차감)유효기간없음30일출금 가능✅ 가능❌ 불가

Q28. Bonus Credits도 출금할 수 있나요?
아니요, Bonus Credits는 출금이 절대 불가능합니다. 플랫폼 내 견적 발송에만 사용할 수 있습니다.

Q29. Credits 출금은 어떻게 하나요?

[지갑] 메뉴 → [출금 신청] 클릭
출금 금액 입력
GCash/Maya 계좌 정보 입력
신청 완료 → 관리자 검토 후 송금


Q30. 출금 조건이 있나요?
조건내용출금 대상유상 Credits만 (Bonus 제외)최소 출금₱5007일 홀드충전 후 7일 경과 필수명의 확인본인 명의 GCash/Maya만 가능처리 기간영업일 2~5일

Q31. 7일 홀드 정책이란 무엇인가요?
자금세탁방지(AML) 규정 준수를 위해, 충전 후 7일이 경과해야 해당 충전분의 출금이 가능합니다.

Q32. 서비스 대금에서 수수료가 빠지나요?
아니요, 100% 직거래입니다. 서비스 대금은 고객에게 직접 수령하며, 플랫폼 수수료는 없습니다.

Q33. 견적을 잘못 보냈어요. 취소할 수 있나요?
견적 발송 후에는 취소가 불가능합니다. 발송 전 요청 내용을 꼼꼼히 확인해 주세요.

Q34. 한 요청서에 견적을 여러 번 보낼 수 있나요?
아니요, 하나의 요청서에 1건의 견적만 발송할 수 있습니다.

제4장 결제 및 환불 FAQ
Q35. 어떤 결제 수단을 사용할 수 있나요?

GCash
Maya (PayMaya)
신용카드/직불카드 (Visa, Mastercard)
온라인 뱅킹


Q36. 결제 후 Credits가 반영되지 않아요.
결제 완료 후 30분 이내에 반영됩니다. 30분이 지나도 반영되지 않으면 결제 영수증과 함께 고객센터로 문의해 주세요.

Q37. 중복 결제가 됐어요.
결제 영수증을 캡처하여 고객센터로 문의해 주세요. 확인 후 중복 결제는 취소 처리됩니다.

Q38. Credits 충전을 환불받을 수 있나요?
원칙적으로 환불이 불가능합니다.
환불 불가 사유:

단순 변심
미사용 잔여 Credits
서비스 불만족
회원 탈퇴

단, 시스템 오류로 인한 문제(중복 결제, 차감 오류 등)는 Credits 복구 또는 결제 취소가 가능합니다.

Q39. 견적 환불 정책이 어떻게 되나요?
상황환불 여부고객 미열람 + 요청 취소/만료✅ 자동 환불고객 미열람 + 다른 전문가 선택✅ 자동 환불고객 열람 후❌ 환불 불가

제5장 추천 프로그램 FAQ
Q40. 추천 프로그램이 무엇인가요?
친구나 지인을 HiddenPro에 초대하면 추천인과 피추천인 모두 보상을 받는 프로그램입니다.

Q41. 추천 보상은 어떻게 받나요?
추천 방향추천인 보상피추천인 보상Pro → ProBonus CreditsBonus CreditsCustomer → Pro쿠폰CreditsCustomer → Customer쿠폰쿠폰Pro → CustomerCredits쿠폰

Q42. 보상은 언제 지급되나요?
피추천인의 첫 견적 발송(전문가) 또는 첫 견적 요청(고객) 완료 시 지급됩니다. 가입만으로는 보상이 지급되지 않습니다.

Q43. 나 자신을 추천할 수 있나요?
아니요, 자기 추천은 불가능합니다. 시스템에서 자동으로 차단됩니다.

제6장 안전 및 신고 FAQ
Q44. 전문가가 믿을 만한가요?
모든 전문가는 휴대전화 SMS 인증을 완료해야 합니다. 추가로 신분증 인증, 사업자 인증을 완료한 전문가는 별도 배지가 표시됩니다. 또한 실거래 기반 검증 리뷰를 통해 신뢰도를 확인할 수 있습니다.

Q45. 부적절한 전문가/고객을 신고하고 싶어요.
프로필 또는 채팅방에서 [신고하기] 버튼을 클릭하고 신고 사유를 선택해 제출해 주세요. 영업일 기준 72시간 이내에 처리됩니다.

Q46. 어떤 행위가 금지되나요?

허위 정보 등록
불법 서비스 제공/요청
사기, 기만 행위
플랫폼 외부 거래 유도
스팸성 견적/요청 반복
타인 권리 침해

위반 시 계정 정지 및 법적 조치가 이루어질 수 있습니다.

Q47. 개인정보는 안전하게 보호되나요?
HiddenPro는 **필리핀 개인정보보호법(Data Privacy Act of 2012, RA 10173)**을 준수합니다. 모든 데이터는 암호화되어 저장되며, Data Protection Officer가 지정되어 있습니다.

제7장 기타 FAQ
Q48. 알림을 끄고 싶어요.
설정 > 알림 설정에서 알림 유형별로 켜기/끄기를 설정할 수 있습니다.

Q50. 고객센터에 문의하려면 어떻게 하나요?
채널연락처앱 내 문의설정 > 고객센터 > 1:1 문의이메일support@hiddenpro.ph운영 시간월~금 09:00~18:00 (PST)$doc$,
  content_en = $doc$📋 HiddenPro Frequently Asked Questions (FAQ)
Last Updated: March 31, 2026

Chapter 1 General Questions
Q1. What kind of service is HiddenPro?
HiddenPro is an online matching platform that connects Customers who need a service with **Pros, who provide professional services**. You can quickly and easily find Pros in a wide range of fields, including cleaning, interior design, tutoring, weddings, and beauty.

Q2. In which countries can I use HiddenPro?
We currently provide service throughout the Philippines.

Q3. Do I have to download an app?
You can use HiddenPro right away on the website (www.hiddenpro.ph). A mobile app is also coming soon.

Q4. How do I sign up?

Visit the website
Sign up with a social login (Google, Apple, Facebook) or with your email
Complete mobile phone SMS verification
Sign-up complete!


Q5. Why is mobile phone verification required?
SMS OTP verification is required for account security and service trustworthiness. It helps prevent duplicate accounts and abuse.

Q6. I want to delete my account.
You can do this under Settings > Account Management > Delete Account. However, if you have a transaction in progress, you can delete your account after it is completed, and any remaining Credits will not be refunded.

Chapter 2 Customer FAQ
Q7. Is there a fee for using the service?
No, Customers can use the service completely free of charge. Requesting quotes, comparing them, and chatting are all free.

Q8. How do I request a service?

Click the [Request a Quote] button
Select the service category you want
Answer the chatbot-style questions (service details, preferred date and time, area, etc.)
Request submission complete


Q9. How many quotes can I receive?
You can receive up to 5 quotes per request.

Q10. How long do I have to wait to receive quotes?
Pros will send quotes within 48 hours after you submit your request. For popular categories, you can usually receive quotes within a few hours.

Q11. What if there is no Pro I like?
Your request expires automatically after 48 hours, and you can submit a new request at no cost.

Q12. How do I choose a Pro?
Compare each Pro's profile, portfolio, reviews, and quote amount, and choose the Pro you like. After choosing, you can discuss the details in chat.

Q13. How do I pay for the service?
You pay the Pro directly. Decide on cash, GCash, Maya, or another method by agreement with the Pro. The Platform does not charge any separate fee.

Q14. How do I confirm a match?
After discussing with the Pro in the chat room, once you have agreed on the service details, price, and schedule, click the [Confirm Match] button.

Q15. Can I cancel after a match is confirmed?
In principle, cancellation is difficult after a match is confirmed. If you need to cancel, please discuss it directly with the Pro or contact Customer Support.

Q16. What if I am not satisfied with the service?
Please discuss service quality issues directly with the Pro. As HiddenPro is a brokerage platform, the Pro is responsible for service quality. However, if fraud or a serious problem occurs, please report it to Customer Support.

Q17. How do I write a review?
Only Customers who used the service after a match was confirmed can write a review. Click the [Write a Review] button in the chat room or in the Received Quotes list.

Q18. What happens if I abuse quote requests?
If you abuse quote requests for improper purposes, such as false requests, repeated cancellations, or collecting information, your use of the service may be restricted or a warning may be added to your account.

Chapter 3 Pro FAQ
Q19. How do I register as a Pro?

Complete the regular sign-up
Select the [Switch to Pro] menu
Enter your Pro information, such as your service fields, activity areas, and portfolio
Approval complete


Q20. Is there a fee to register as a Pro?
Registering as a Pro is free. However, Credits are required to send a quote.

Q21. How many services can I register?
You can register up to 5 "Services Offered (categories)" on your profile.

Q22. What are Credits?
Credits are a digital utility used to send quotes within the HiddenPro Platform. They are not legal tender and can be used only within the Platform.

Q23. How do I top up Credits?

Go to the [Wallet] menu → click [Top-up Credits]
Select a top-up amount
Select a payment method (GCash, Maya, etc.)
Payment complete → Credits are reflected immediately


Q24. What is the Credits top-up rate?
₱1 = 1 Credit (1:1 rate)

Q25. How much does it cost to send a quote?
400 Credits per quote. (This may change depending on policy.)

Q26. What happens to my Credits if a Customer does not choose my quote?

If the Customer has not read it: Automatically refunded when the request is canceled or expires
If the Customer has read it: Non-refundable (it becomes Platform revenue)


Q27. What are Bonus Credits?
Bonus Credits are Credits granted free of charge through sign-up bonuses, the referral program, events, and so on.
ItemPaid CreditsBonus CreditsHow to obtainTop up directlyEvents/bonusesDeduction order2nd priority1st priority (deducted first)ValidityNone30 daysWithdrawable✅ Yes❌ No

Q28. Can I also withdraw Bonus Credits?
No, Bonus Credits can never be withdrawn. They can be used only to send quotes within the Platform.

Q29. How do I withdraw Credits?

Go to the [Wallet] menu → click [Request Withdrawal]
Enter the withdrawal amount
Enter your GCash/Maya account information
Request complete → Funds are sent after administrator review


Q30. Are there conditions for withdrawal?
ConditionDetailsEligible for withdrawalPaid Credits only (Bonus excluded)Minimum withdrawal₱5007-day holdAt least 7 days must have passed since the top-upName verificationOnly a GCash/Maya account in your own name is allowedProcessing time2-5 business days

Q31. What is the 7-day hold policy?
To comply with anti-money laundering (AML) regulations, a top-up can be withdrawn only after 7 days have passed since that top-up.

Q32. Is a fee deducted from my service payment?
No, it is 100% direct dealing. You receive the service payment directly from the Customer, and there is no Platform fee.

Q33. I sent a quote by mistake. Can I cancel it?
A quote cannot be canceled after it is sent. Please check the request details carefully before sending.

Q34. Can I send multiple quotes on one request?
No, you can send only 1 quote per request.

Chapter 4 Payment & Refund FAQ
Q35. Which payment methods can I use?

GCash
Maya (PayMaya)
Credit/debit card (Visa, Mastercard)
Online banking


Q36. My Credits were not reflected after payment.
Credits are reflected within 30 minutes after payment is completed. If they are still not reflected after 30 minutes, please contact Customer Support with your payment receipt.

Q37. I was charged twice.
Please capture your payment receipt and contact Customer Support. After verification, the duplicate payment will be canceled.

Q38. Can I get a refund on a Credits top-up?
In principle, refunds are not available.
Reasons not eligible for a refund:

Change of mind
Unused remaining Credits
Dissatisfaction with the service
Account deletion

However, for problems caused by a system error (duplicate payment, deduction error, etc.), Credits can be restored or the payment can be canceled.

Q39. What is the quote refund policy?
SituationRefundCustomer has not read + request canceled/expired✅ Automatic refundCustomer has not read + another Pro chosen✅ Automatic refundAfter the Customer has read it❌ Non-refundable

Chapter 5 Referral Program FAQ
Q40. What is the referral program?
It is a program in which both the referrer and the referred person receive rewards when you invite a friend or acquaintance to HiddenPro.

Q41. How do I receive referral rewards?
Referral directionReferrer rewardReferred person rewardPro → ProBonus CreditsBonus CreditsCustomer → ProCouponCreditsCustomer → CustomerCouponCouponPro → CustomerCreditsCoupon

Q42. When are rewards paid?
Rewards are paid when the referred person completes their first quote sent (Pro) or first quote request (Customer). Signing up alone does not earn a reward.

Q43. Can I refer myself?
No, self-referral is not possible. The system blocks it automatically.

Chapter 6 Safety & Reporting FAQ
Q44. Are Pros trustworthy?
Every Pro must complete mobile phone SMS verification. Pros who have additionally completed ID verification or business verification are shown with a separate badge. You can also gauge trustworthiness through verified reviews based on actual transactions.

Q45. I want to report an inappropriate Pro/Customer.
Click the [Report] button on the profile or in the chat room, select a reason for the report, and submit it. It will be handled within 72 hours on a business-day basis.

Q46. What actions are prohibited?

Registering false information
Providing/requesting illegal services
Fraud or deception
Inducing off-Platform transactions
Repeated spam quotes/requests
Infringing the rights of others

Violations may result in account suspension and legal action.

Q47. Is my personal information safely protected?
HiddenPro complies with the **Philippine Data Privacy Act of 2012 (RA 10173)**. All data is stored encrypted, and a Data Protection Officer has been designated.

Chapter 7 Other FAQ
Q48. I want to turn off notifications.
Under Settings > Notification Settings, you can turn notifications on or off by notification type.

Q50. How do I contact Customer Support?
ChannelContactIn-app inquirySettings > Customer Support > 1:1 InquiryEmailsupport@hiddenpro.phOperating hoursMon-Fri 09:00-18:00 (PST)$doc$
WHERE id = 8 AND slug = 'general';

-- legal_documents 2 (PRIVACY)
UPDATE legal_documents SET content = $doc$📋 HiddenPro 개인정보처리방침
최종 수정일: 2026년 3월 31일
시행일: 2026년 4월 1일
적용 법률: 필리핀 공화국 Data Privacy Act of 2012 (Republic Act No. 10173)

제1장 총칙
제1조 (목적 및 적용 범위)

본 개인정보처리방침(이하 "방침")은 HiddenPro Online Services(이하 "회사")가 운영하는 온라인 서비스 중개 플랫폼 "HiddenPro"(이하 "플랫폼")에서 회원의 개인정보를 어떻게 수집, 이용, 보관, 공유 및 보호하는지를 설명합니다.
본 방침은 필리핀 개인정보보호법(Data Privacy Act of 2012, RA 10173) 및 그 시행규칙(Implementing Rules and Regulations, IRR), 그리고 National Privacy Commission(NPC)의 지침을 준수합니다.
본 방침은 플랫폼 웹사이트, 모바일 애플리케이션 및 관련 서비스를 이용하는 모든 회원에게 적용됩니다.
플랫폼을 이용함으로써 회원은 본 방침에 따른 개인정보 처리에 동의한 것으로 간주됩니다.

제2조 (정의)
본 방침에서 사용하는 용어의 정의는 다음과 같습니다:

"개인정보(Personal Information)": 직접적 또는 간접적으로 개인을 식별하거나 식별 가능하게 하는 모든 정보를 의미합니다.
"민감정보(Sensitive Personal Information)": RA 10173 제3조(l)에 정의된 정보로서, 인종, 민족, 혼인 여부, 연령, 피부색, 종교적·철학적·정치적 성향, 건강 정보, 교육, 유전 또는 성생활, 범죄 기록, 정부 발급 식별자 등을 포함합니다.
"정보주체(Data Subject)": 개인정보의 대상이 되는 개인, 즉 회원을 의미합니다.
"개인정보처리자(Personal Information Controller, PIC)": 개인정보의 수집, 보유, 처리 또는 이용을 통제하거나 지시하는 자연인 또는 법인을 의미하며, 본 방침에서는 회사를 의미합니다.
"개인정보수탁자(Personal Information Processor, PIP)": 개인정보처리자를 대신하여 또는 그 지시에 따라 개인정보를 처리하는 자연인 또는 법인을 의미합니다.
"처리(Processing)": 개인정보에 대해 수행되는 모든 작업으로서, 수집, 기록, 구성, 저장, 수정, 검색, 이용, 통합, 차단, 삭제, 파기 등을 포함합니다.
"동의(Consent)": 정보주체가 자신의 개인정보 처리에 대해 자유롭게 제공하는 구체적이고 정보에 입각한 의사표시를 의미합니다.

제3조 (개인정보처리자 정보)
항목내용회사명HiddenPro Online Services사업자 등록번호[SEC 등록번호 기재]소재지[필리핀 사업장 주소]대표자[대표자 성명]연락처support@hiddenpro.phData Protection Officer (DPO)[DPO 성명]DPO 연락처dpo@hiddenpro.ph / [전화번호]

제2장 개인정보의 수집
제4조 (수집하는 개인정보 항목)
회사는 서비스 제공을 위해 다음과 같은 개인정보를 수집합니다:
A. 필수 수집 정보
구분수집 항목수집 목적계정 정보이메일 주소, 비밀번호(암호화), 휴대전화 번호회원 식별, 본인인증, 서비스 제공프로필 정보이름(또는 닉네임), 프로필 사진플랫폼 내 표시, 거래 상대방 식별인증 정보SMS OTP 인증 기록, 소셜 로그인 ID본인인증, 계정 보안
B. 전문가(Pro) 추가 수집 정보
구분수집 항목수집 목적사업자 정보사업자 등록번호, 상호명전문가 자격 확인서비스 정보제공 서비스 카테고리, 활동 지역, 포트폴리오매칭 서비스 제공정산 정보GCash/Maya 계좌 정보, 예금주명Credits 출금 처리
C. 거래 관련 정보
구분수집 항목수집 목적견적 요청 정보서비스 요청 내용, 희망 일시, 지역, 세부 요구사항매칭 서비스 제공견적 정보견적 금액, 서비스 설명, 발송 일시매칭 서비스 제공채팅 기록메시지 내용, 첨부 이미지, 발송 시간거래 분쟁 해결, 서비스 품질 관리결제 정보충전 금액, 결제 수단, 결제 일시결제 처리, 환불 처리
D. 자동 수집 정보
구분수집 항목수집 목적기기 정보기기 유형, 운영체제, 브라우저 유형, 기기 식별자서비스 최적화, 보안로그 정보IP 주소, 접속 일시, 이용 기록, 쿠키서비스 개선, 부정 이용 방지위치 정보대략적 위치 (IP 기반)지역 기반 매칭 서비스
E. 민감정보
회사는 원칙적으로 민감정보를 수집하지 않습니다. 단, 다음의 경우 정보주체의 명시적 동의를 받아 수집할 수 있습니다:

정부 발급 신분증 정보 (전문가 신원 확인 목적, 선택적)

제5조 (개인정보 수집 방법)
회사는 다음 방법을 통해 개인정보를 수집합니다:

직접 수집: 회원가입, 프로필 설정, 견적 요청/발송, 채팅, 고객 문의 시 회원이 직접 입력
자동 수집: 플랫폼 이용 과정에서 쿠키, 로그 기록, SDK 등을 통해 자동 생성·수집
제3자 제공: 소셜 로그인 시 소셜 플랫폼(Google, Apple, Facebook)으로부터 제공받는 정보
결제 게이트웨이: GCash, Maya 등 결제 서비스 제공자로부터 결제 확인 정보

제6조 (수집의 법적 근거)
회사는 RA 10173 제12조 및 제13조에 따라 다음 법적 근거에 기반하여 개인정보를 처리합니다:

정보주체의 동의: 회원가입 시 본 방침에 대한 동의
계약 이행: 서비스 이용계약(이용약관)의 이행을 위해 필요한 처리
법적 의무 준수: 관련 법령(세법, 자금세탁방지법 등)에 따른 의무 이행
정당한 이익: 서비스 개선, 부정 이용 방지 등 회사의 정당한 이익 추구 (단, 정보주체의 권리를 침해하지 않는 범위 내)


제3장 개인정보의 이용
제7조 (개인정보 이용 목적)
회사는 수집한 개인정보를 다음 목적으로 이용합니다:
A. 서비스 제공
목적상세 내용회원 관리회원 식별, 본인인증, 회원자격 유지·관리, 부정 이용 방지매칭 서비스고객과 전문가 연결, 견적 요청/발송, 채팅 기능 제공결제 처리Credits 충전, 사용, 출금 처리고객 지원문의 응대, 불만 처리, 분쟁 해결
B. 서비스 개선
목적상세 내용서비스 분석이용 패턴 분석, 통계 작성, 서비스 개선신규 서비스 개발새로운 기능 및 서비스 개발맞춤형 서비스개인화된 콘텐츠 및 추천 제공
C. 마케팅 및 광고 (별도 동의 시)
목적상세 내용프로모션 안내이벤트, 할인, 신규 서비스 안내맞춤형 광고관심사 기반 광고 제공
D. 법적 의무 준수
목적상세 내용법령 준수세법, 자금세탁방지법 등 관련 법령 준수수사 협조법원 명령 또는 적법한 수사기관 요청에 따른 협조
제8조 (목적 외 이용 금지)

회사는 수집된 개인정보를 제7조에 명시된 목적 외의 용도로 이용하지 않습니다.
이용 목적이 변경되는 경우, 정보주체에게 사전에 고지하고 별도의 동의를 받습니다.
다만, 다음 각 호의 경우에는 정보주체의 동의 없이 목적 외 이용이 가능합니다 (RA 10173 제12조):

법령에 특별한 규정이 있는 경우
정보주체 또는 제3자의 생명, 신체, 재산에 대한 급박한 위험을 방지하기 위해 필요한 경우
통계 작성 및 학술연구 목적으로 특정 개인을 식별할 수 없는 형태로 처리하는 경우




제4장 개인정보의 제공 및 공유
제9조 (개인정보의 제3자 제공)
회사는 원칙적으로 정보주체의 동의 없이 개인정보를 제3자에게 제공하지 않습니다. 다만, 다음의 경우에는 제공할 수 있습니다:
A. 서비스 제공을 위한 필수적 제공
제공받는 자제공 목적제공 항목보유 기간거래 상대방 (고객↔전문가)매칭 서비스 이행프로필 정보(이름, 프로필 사진), 견적 내용, 채팅 메시지거래 종료 후 관련 법령에 따른 보존 기간결제 서비스 제공자 (GCash, Maya)결제 처리결제 금액, 거래 식별 정보결제 완료 시까지
B. 법적 요구에 따른 제공
제공받는 자제공 근거제공 항목법원, 검찰, 경찰 등 수사기관법원 명령, 적법한 영장수사에 필요한 최소한의 정보National Privacy Commission (NPC)NPC의 적법한 조사 요청조사에 필요한 정보세무 당국 (BIR)세법에 따른 의무세금 관련 거래 정보Anti-Money Laundering Council (AMLC)자금세탁방지법에 따른 의무의심 거래 보고서
제10조 (개인정보 처리 위탁)
회사는 서비스 제공을 위해 다음과 같이 개인정보 처리를 위탁합니다:
수탁자위탁 업무개인정보 항목Supabase Inc.클라우드 데이터베이스 호스팅모든 서비스 데이터Cloudflare Inc.CDN, 보안 서비스IP 주소, 접속 로그[SMS 발송 업체]SMS OTP 발송휴대전화 번호[이메일 발송 업체]이메일 알림 발송이메일 주소, 이름[고객센터 운영 업체]고객 문의 응대문의 내용, 연락처
회사는 위탁 계약 시 RA 10173 및 NPC 지침에 따라 다음 사항을 계약서에 명시합니다:

위탁 업무의 목적 및 범위
개인정보 보호 의무
재위탁 제한
손해배상 책임

제11조 (국외 이전)
회사는 다음과 같이 개인정보를 국외로 이전합니다:
이전받는 자소재국이전 목적이전 항목보호 조치Supabase Inc.미국클라우드 호스팅서비스 데이터표준 계약 조항(SCC), 암호화Cloudflare Inc.미국CDN, 보안접속 로그표준 계약 조항(SCC)Google LLC미국소셜 로그인, 분석로그인 정보, 이용 통계Privacy Shield, SCC
회사는 국외 이전 시 RA 10173 제21조에 따라 해당 국가가 적절한 수준의 개인정보 보호를 제공하는지 확인하거나, 적절한 보호 조치(표준 계약 조항, 구속력 있는 기업 규칙 등)를 적용합니다.

제5장 개인정보의 보유 및 파기
제12조 (개인정보 보유 기간)
회사는 개인정보의 수집 목적이 달성되면 지체 없이 해당 정보를 파기합니다. 단, 관련 법령에 따라 보존이 필요한 경우 해당 기간 동안 보관합니다.
A. 서비스 이용 관련
보유 정보보유 기간근거회원 계정 정보회원 탈퇴 시까지서비스 제공탈퇴 회원 정보탈퇴 후 30일재가입 방지, 분쟁 대응휴면 계정 정보최종 접속 후 1년 경과 시 별도 보관, 3년 후 파기RA 10173
B. 거래 관련 (법정 보존 기간)
보유 정보보유 기간근거 법령계약 및 거래 기록10년필리핀 민법 (Civil Code)결제 및 정산 기록10년필리핀 세법 (National Internal Revenue Code)전자 거래 기록10년E-Commerce Act (RA 8792)자금세탁 의심 거래 기록5년Anti-Money Laundering Act (RA 9160)
C. 분쟁 및 법적 대응
보유 정보보유 기간근거서비스 이용 기록3년민사 시효분쟁 관련 기록분쟁 해결 시까지분쟁 대응법적 분쟁 관련 기록확정 판결 후 10년판결 집행 시효
D. 마케팅 관련
보유 정보보유 기간근거마케팅 수신 동의 기록동의 철회 시까지동의 입증프로모션 참여 기록프로모션 종료 후 6개월당첨자 확인, 분쟁 대응
제13조 (개인정보 파기 절차 및 방법)

파기 절차: 보유 기간이 경과하거나 처리 목적이 달성된 개인정보는 내부 방침에 따라 지체 없이 파기합니다. 법령에 따라 보존이 필요한 정보는 별도의 데이터베이스로 분리하여 보관한 후 해당 기간 경과 시 파기합니다.
파기 방법:

전자적 파일: 복구 불가능한 방법으로 영구 삭제 (데이터 덮어쓰기, 암호화 키 폐기 등)
인쇄물: 분쇄 또는 소각


파기 기록: 파기 일시, 파기 대상, 파기 방법, 파기 담당자를 기록하고 보관합니다.


제6장 정보주체의 권리
제14조 (정보주체의 권리)
정보주체는 RA 10173 제16조 내지 제18조에 따라 다음과 같은 권리를 가집니다:
A. 알 권리 (Right to be Informed)
정보주체는 자신의 개인정보가 처리되고 있는지, 처리되고 있다면 어떤 목적으로, 어떤 정보가, 누구에게 제공되는지 등을 알 권리가 있습니다.
B. 접근권 (Right to Access)
정보주체는 자신의 개인정보에 대한 접근을 요청하고, 해당 정보의 사본을 제공받을 권리가 있습니다.
C. 이의 제기권 (Right to Object)
정보주체는 다음 경우 개인정보 처리에 대해 이의를 제기할 권리가 있습니다:

직접 마케팅 목적의 처리
자동화된 처리(프로파일링 포함)

D. 삭제 또는 차단권 (Right to Erasure or Blocking)
정보주체는 다음 경우 자신의 개인정보 삭제 또는 처리 차단을 요청할 권리가 있습니다:

개인정보가 불완전하거나 부정확하거나 오래되었거나 허위이거나 불법적으로 취득된 경우
수집 또는 처리 목적에 더 이상 필요하지 않은 경우
정보주체가 동의를 철회하고 처리에 대한 다른 법적 근거가 없는 경우
개인정보가 불법적으로 처리된 경우

E. 정정권 (Right to Rectification)
정보주체는 자신의 개인정보가 부정확하거나 불완전한 경우 정정을 요청할 권리가 있습니다.
F. 이동권 (Right to Data Portability)
정보주체는 자신이 제공한 개인정보를 구조화되고 일반적으로 사용되며 기계 판독이 가능한 형식으로 받을 권리가 있습니다.
G. 손해배상 청구권 (Right to Damages)
정보주체는 부정확하거나 불완전하거나 오래되었거나 허위이거나 불법적으로 취득되었거나 무단으로 사용된 개인정보로 인해 손해를 입은 경우 손해배상을 청구할 권리가 있습니다.
제15조 (권리 행사 방법)

요청 방법: 정보주체는 다음 방법으로 권리 행사를 요청할 수 있습니다:

이메일: dpo@hiddenpro.ph
서면: [회사 주소]
플랫폼 내 설정 메뉴


본인 확인: 권리 행사 요청 시 정보주체 본인 또는 정당한 대리인임을 확인하기 위해 신원 확인 절차를 거칩니다.
처리 기간: 요청 접수 후 30일 이내에 처리 결과를 통지합니다. 단, 복잡한 요청이거나 다수의 요청이 동시에 접수된 경우 30일을 추가로 연장할 수 있으며, 이 경우 연장 사유와 함께 정보주체에게 통지합니다.
비용: 권리 행사는 무료입니다. 단, 명백히 근거 없거나 과도한 요청(특히 반복적 요청)의 경우 합리적인 수수료를 부과하거나 요청을 거부할 수 있습니다.
제한: 다음 경우 권리 행사가 제한될 수 있습니다 (RA 10173 제19조):

국가 안보, 공공 질서, 공중 보건 또는 안전을 위해 필요한 경우
타인의 권리와 자유를 보호하기 위해 필요한 경우
법적 청구권의 확립, 행사 또는 방어에 필요한 경우



제16조 (National Privacy Commission에 대한 민원 제기)
정보주체는 회사의 개인정보 처리에 대해 불만이 있는 경우, 필리핀 National Privacy Commission(NPC)에 민원을 제기할 수 있습니다.
항목내용기관명National Privacy Commission (NPC)웹사이트https://www.privacy.gov.ph이메일complaints@privacy.gov.ph전화(+632) 8234-2228주소5th Floor, Delegation Building, Philippine International Convention Center (PICC), Pasay City, Metro Manila

제7장 개인정보의 안전성 확보 조치
제17조 (기술적 보호 조치)
회사는 개인정보의 안전성 확보를 위해 다음과 같은 기술적 조치를 시행합니다:

암호화

비밀번호: 단방향 암호화(bcrypt, Argon2)
민감정보: AES-256 암호화
데이터 전송: TLS 1.3 이상 암호화 (HTTPS)
데이터 저장: 저장 시 암호화 (Encryption at Rest)


접근 통제

개인정보 처리 시스템에 대한 접근 권한 차등 부여
비인가 접근 차단을 위한 방화벽, 침입 탐지/방지 시스템 운영
안전한 인증 수단 (2단계 인증 등) 적용


보안 프로그램

백신 소프트웨어 설치 및 주기적 업데이트
보안 취약점 정기 점검 및 패치
침해사고 탐지 및 대응 시스템 운영


데이터베이스 보안

Row Level Security (RLS) 정책 적용
데이터베이스 접근 로그 기록 및 모니터링
정기적 백업 및 복구 테스트



제18조 (관리적 보호 조치)

개인정보 보호 조직

Data Protection Officer (DPO) 지정
개인정보 보호 담당 부서 운영


내부 관리 계획

개인정보 보호 정책 및 지침 수립·시행
개인정보 처리 업무별 책임자 지정
개인정보 취급자 최소화


교육

개인정보 취급자 대상 정기 교육 실시
개인정보 보호법령 및 내부 정책 교육


감사

정기적 내부 감사 실시
개인정보 처리 활동 기록 유지



제19조 (물리적 보호 조치)

개인정보 처리 시스템이 위치한 시설에 대한 출입 통제
문서, 저장매체 등의 잠금장치가 있는 안전한 장소에 보관
개인정보가 포함된 문서, 저장매체의 반출입 통제

제20조 (개인정보 침해사고 대응)

사고 탐지 및 대응: 개인정보 침해사고 발생 시 즉시 피해 확산 방지 조치를 시행합니다.
통지 의무: RA 10173 제20조(f)에 따라, 민감정보 또는 다른 정보가 수집되거나 취득되었거나 불법적으로 처리된 것으로 합리적으로 믿어지는 경우, 72시간 이내에 National Privacy Commission 및 영향을 받는 정보주체에게 통지합니다.
통지 내용:

침해된 개인정보의 성격
발생 가능한 결과
피해 완화를 위해 회사가 취한 조치
정보주체가 스스로 보호하기 위해 취할 수 있는 조치
추가 정보를 얻을 수 있는 연락처




제8장 쿠키 및 유사 기술
제21조 (쿠키의 사용)

쿠키란?: 쿠키는 웹사이트가 사용자의 브라우저에 저장하는 작은 텍스트 파일로, 사용자 식별, 설정 저장, 이용 패턴 분석 등에 사용됩니다.
사용 목적:

쿠키 유형목적필수 여부필수 쿠키로그인 상태 유지, 보안, 언어 설정필수기능 쿠키사용자 선호 설정 기억선택분석 쿠키이용 통계, 서비스 개선선택광고 쿠키맞춤형 광고 제공선택

쿠키 관리: 사용자는 브라우저 설정을 통해 쿠키를 거부하거나 삭제할 수 있습니다. 단, 필수 쿠키를 거부하면 서비스 이용에 제한이 있을 수 있습니다.
쿠키 설정 방법:

Chrome: 설정 > 개인정보 및 보안 > 쿠키 및 기타 사이트 데이터
Safari: 환경설정 > 개인 정보 보호
Firefox: 설정 > 개인 정보 및 보안 > 쿠키 및 사이트 데이터




제9장 아동의 개인정보 보호
제22조 (아동의 개인정보)

회사는 만 18세 미만 아동의 개인정보를 의도적으로 수집하지 않습니다.
플랫폼은 만 18세 이상의 성인만 이용할 수 있습니다.
만 18세 미만의 아동이 부모 또는 법정대리인의 동의 없이 개인정보를 제공한 사실을 인지한 경우, 해당 정보를 즉시 삭제합니다.
부모 또는 법정대리인은 아동이 제공한 개인정보에 대해 열람, 정정, 삭제를 요청할 수 있습니다.


제10장 방침의 변경
제23조 (방침 변경)

회사는 관련 법령 변경, 서비스 변경, 내부 정책 변경 등의 사유로 본 방침을 변경할 수 있습니다.
방침 변경 시 시행일 최소 7일 전에 플랫폼에 공지합니다. 단, 정보주체의 권리에 중대한 영향을 미치는 변경인 경우 최소 30일 전에 공지하고, 이메일 또는 앱 푸시로 개별 통지합니다.
변경된 방침은 공지된 시행일부터 효력이 발생합니다.
변경 내용에 동의하지 않는 정보주체는 회원 탈퇴를 통해 개인정보 처리에 대한 동의를 철회할 수 있습니다.


제11장 기타
제24조 (링크 사이트)
플랫폼은 제3자 웹사이트로의 링크를 포함할 수 있습니다. 회사는 이러한 제3자 웹사이트의 개인정보 처리 관행에 대해 책임을 지지 않으며, 해당 사이트 이용 시 해당 사이트의 개인정보처리방침을 확인하시기 바랍니다.
제25조 (연락처)
개인정보 처리에 관한 문의, 불만, 권리 행사 요청은 아래로 연락해 주시기 바랍니다:
구분연락처Data Protection Officer[DPO 성명]이메일dpo@hiddenpro.ph전화[전화번호]주소[회사 주소]업무 시간월-금 09:00-18:00 (필리핀 표준시)

부칙
제1조 (시행일)
본 방침은 2026년 4월 1일부터 시행됩니다.
제2조 (이전 방침)
본 방침 시행 전에 수집된 개인정보에 대해서도 본 방침이 적용됩니다.

HiddenPro Online Services
Data Protection Officer: [DPO 성명]
이메일: dpo@hiddenpro.ph



📌 추가 권장 사항
1. NPC 등록
회사는 National Privacy Commission(NPC)에 다음을 등록해야 합니다:

Data Processing System 등록: 250명 이상의 직원이 있거나, 민감정보를 처리하거나, 1,000명 이상의 정보주체 정보를 처리하는 경우 필수
등록 포털: https://www.privacy.gov.ph/data-protection-registration/

2. 필수 문서 구비

개인정보 처리 기록 (Records of Processing Activities)
개인정보 영향 평가 (Privacy Impact Assessment) - 고위험 처리 활동의 경우
침해사고 대응 절차 (Breach Management Protocol)
데이터 보유 일정 (Data Retention Schedule)

3. DPO 자격
Data Protection Officer는 다음 요건을 충족해야 합니다:

개인정보 보호 법령에 대한 전문 지식
독립적으로 직무를 수행할 수 있는 지위
최고 경영진에 직접 보고할 수 있는 권한$doc$,
  content_en = $doc$📋 HiddenPro Privacy Policy
Last Updated: March 31, 2026
Effective Date: April 1, 2026
Governing Law: Data Privacy Act of 2012 (Republic Act No. 10173) of the Republic of the Philippines

Chapter 1 General Provisions
Article 1 (Purpose and Scope of Application)

This Privacy Policy (hereinafter this "Policy") explains how HiddenPro Online Services (hereinafter the "Company") collects, uses, retains, shares and protects Members' personal information on "HiddenPro" (hereinafter the "Platform"), the online service brokerage platform operated by the Company.
This Policy complies with the Data Privacy Act of 2012 (RA 10173) of the Philippines and its Implementing Rules and Regulations (IRR), as well as the guidelines of the National Privacy Commission (NPC).
This Policy applies to all Members who use the Platform website, mobile application and related services.
By using the Platform, Members are deemed to have consented to the processing of personal information in accordance with this Policy.

Article 2 (Definitions)
The terms used in this Policy are defined as follows:

"Personal Information": means any information that directly or indirectly identifies an individual or makes an individual identifiable.
"Sensitive Personal Information": means information as defined in Section 3(l) of RA 10173, including race, ethnic origin, marital status, age, color, religious, philosophical or political affiliations, health information, education, genetic or sexual life, criminal records, government-issued identifiers, etc.
"Data Subject": means the individual who is the subject of personal information, i.e., the Member.
"Personal Information Controller (PIC)": means a natural or juridical person who controls or instructs the collection, holding, processing or use of personal information, and in this Policy means the Company.
"Personal Information Processor (PIP)": means a natural or juridical person who processes personal information on behalf of, or in accordance with the instructions of, a Personal Information Controller.
"Processing": means any operation performed on personal information, including collection, recording, organization, storage, modification, retrieval, use, consolidation, blocking, erasure and destruction.
"Consent": means a freely given, specific and informed indication of will by the Data Subject regarding the processing of their personal information.

Article 3 (Information on the Personal Information Controller)
Item Details Company Name HiddenPro Online Services Business Registration No. [SEC registration number] Location [Business address in the Philippines] Representative [Representative name] Contact support@hiddenpro.ph Data Protection Officer (DPO) [DPO name] DPO Contact dpo@hiddenpro.ph / [Phone number]

Chapter 2 Collection of Personal Information
Article 4 (Personal Information Items Collected)
The Company collects the following personal information in order to provide the services:
A. Required Information Collected
Category Items Collected Purpose of Collection Account Information Email address, password (encrypted), mobile phone number Member identification, identity verification, service provision Profile Information Name (or nickname), profile photo Display within the Platform, identification of transaction counterparties Authentication Information SMS OTP verification records, social login ID Identity verification, account security
B. Additional Information Collected from Pros
Category Items Collected Purpose of Collection Business Information Business registration number, trade name Verification of Pro qualifications Service Information Service categories offered, areas of activity, portfolio Provision of matching service Settlement Information GCash/Maya account information, account holder name Processing of Credit withdrawals
C. Transaction-Related Information
Category Items Collected Purpose of Collection Quote Request Information Service request details, preferred date and time, area, detailed requirements Provision of matching service Quote Information Quote amount, service description, date and time sent Provision of matching service Chat Records Message content, attached images, time sent Resolution of transaction disputes, service quality management Payment Information Top-up amount, payment method, payment date and time Payment processing, refund processing
D. Automatically Collected Information
Category Items Collected Purpose of Collection Device Information Device type, operating system, browser type, device identifier Service optimization, security Log Information IP address, access date and time, usage records, cookies Service improvement, prevention of fraudulent use Location Information Approximate location (IP-based) Area-based matching service
E. Sensitive Personal Information
In principle, the Company does not collect Sensitive Personal Information. However, in the following case, it may be collected with the express consent of the Data Subject:

Government-issued ID information (for the purpose of verifying a Pro's identity, optional)

Article 5 (Methods of Collecting Personal Information)
The Company collects personal information through the following methods:

Direct collection: Entered directly by the Member upon membership registration, profile setup, sending/requesting Quotes, chatting and customer inquiries
Automatic collection: Automatically generated and collected through cookies, log records, SDKs, etc. in the course of using the Platform
Provision by third parties: Information received from social platforms (Google, Apple, Facebook) upon social login
Payment gateways: Payment confirmation information from payment service providers such as GCash and Maya

Article 6 (Legal Basis for Collection)
In accordance with Sections 12 and 13 of RA 10173, the Company processes personal information based on the following legal bases:

Consent of the Data Subject: Consent to this Policy upon membership registration
Performance of a contract: Processing necessary for the performance of the service agreement (Terms of Service)
Compliance with legal obligations: Fulfillment of obligations under related laws and regulations (tax laws, anti-money laundering laws, etc.)
Legitimate interests: Pursuit of the Company's legitimate interests, such as service improvement and prevention of fraudulent use (provided that this does not infringe the rights of the Data Subject)


Chapter 3 Use of Personal Information
Article 7 (Purposes of Use of Personal Information)
The Company uses the collected personal information for the following purposes:
A. Service Provision
Purpose Details Member Management Member identification, identity verification, maintenance and management of membership, prevention of fraudulent use Matching Service Connecting Customers and Pros, sending/requesting Quotes, providing chat functionality Payment Processing Processing of Credit top-ups, use and withdrawals Customer Support Responding to inquiries, handling complaints, resolving disputes
B. Service Improvement
Purpose Details Service Analysis Analysis of usage patterns, preparation of statistics, service improvement New Service Development Development of new features and services Personalized Service Provision of personalized content and recommendations
C. Marketing and Advertising (with separate consent)
Purpose Details Promotion Notices Notices of events, discounts and new services Targeted Advertising Provision of interest-based advertising
D. Compliance with Legal Obligations
Purpose Details Legal Compliance Compliance with related laws and regulations such as tax laws and anti-money laundering laws Cooperation with Investigations Cooperation pursuant to court orders or lawful requests from investigative authorities
Article 8 (Prohibition of Use Beyond Purpose)

The Company does not use collected personal information for purposes other than those specified in Article 7.
If the purpose of use changes, the Company will notify the Data Subject in advance and obtain separate consent.
However, use beyond the original purpose without the Data Subject's consent is permitted in the following cases (Section 12 of RA 10173):

Where there is a special provision in law
Where necessary to prevent imminent danger to the life, body or property of the Data Subject or a third party
Where processed in a form that does not allow identification of specific individuals for the purposes of statistics and academic research




Chapter 4 Provision and Sharing of Personal Information
Article 9 (Provision of Personal Information to Third Parties)
In principle, the Company does not provide personal information to third parties without the Data Subject's consent. However, it may provide it in the following cases:
A. Essential Provision for Service Delivery
Recipient Purpose of Provision Items Provided Retention Period Transaction Counterparty (Customer↔Pro) Performance of matching service Profile information (name, profile photo), Quote content, chat messages Retention period under applicable laws and regulations after the transaction ends Payment Service Providers (GCash, Maya) Payment processing Payment amount, transaction identification information Until payment is completed
B. Provision Required by Law
Recipient Basis for Provision Items Provided Investigative authorities such as courts, prosecutors and police Court order, lawful warrant Minimum information necessary for the investigation National Privacy Commission (NPC) Lawful investigation request of the NPC Information necessary for the investigation Tax authority (BIR) Obligation under tax laws Tax-related transaction information Anti-Money Laundering Council (AMLC) Obligation under anti-money laundering laws Suspicious transaction reports
Article 10 (Outsourcing of Personal Information Processing)
The Company outsources the processing of personal information for the provision of services as follows:
Processor Outsourced Task Personal Information Items Supabase Inc. Cloud database hosting All service data Cloudflare Inc. CDN, security services IP address, access logs [SMS provider] SMS OTP delivery Mobile phone number [Email provider] Email notification delivery Email address, name [Customer support provider] Responding to customer inquiries Inquiry content, contact information
When entering into outsourcing agreements, the Company specifies the following matters in the agreement in accordance with RA 10173 and NPC guidelines:

Purpose and scope of the outsourced task
Obligation to protect personal information
Restrictions on sub-outsourcing
Liability for damages

Article 11 (Cross-Border Transfer)
The Company transfers personal information abroad as follows:
Recipient Country Purpose of Transfer Items Transferred Safeguards Supabase Inc. United States Cloud hosting Service data Standard Contractual Clauses (SCC), encryption Cloudflare Inc. United States CDN, security Access logs Standard Contractual Clauses (SCC) Google LLC United States Social login, analytics Login information, usage statistics Privacy Shield, SCC
For cross-border transfers, in accordance with Section 21 of RA 10173, the Company verifies that the relevant country provides an adequate level of personal information protection, or applies appropriate safeguards (standard contractual clauses, binding corporate rules, etc.).

Chapter 5 Retention and Destruction of Personal Information
Article 12 (Retention Period of Personal Information)
The Company destroys personal information without delay once the purpose of its collection has been achieved. However, where retention is required under applicable laws and regulations, it is kept for that period.
A. Relating to Service Use
Information Retained Retention Period Basis Member account information Until membership withdrawal Service provision Information of withdrawn Members 30 days after withdrawal Prevention of re-registration, response to disputes Dormant account information Kept separately after 1 year has elapsed since last access, destroyed after 3 years RA 10173
B. Transaction-Related (Statutory Retention Periods)
Information Retained Retention Period Applicable Law Contract and transaction records 10 years Civil Code of the Philippines Payment and settlement records 10 years National Internal Revenue Code of the Philippines Electronic transaction records 10 years E-Commerce Act (RA 8792) Records of transactions suspected of money laundering 5 years Anti-Money Laundering Act (RA 9160)
C. Disputes and Legal Response
Information Retained Retention Period Basis Service usage records 3 years Civil prescription period Dispute-related records Until the dispute is resolved Response to disputes Records related to legal disputes 10 years after final judgment Prescriptive period for execution of judgment
D. Marketing-Related
Information Retained Retention Period Basis Marketing consent records Until consent is withdrawn Proof of consent Promotion participation records 6 months after the promotion ends Verification of winners, response to disputes
Article 13 (Procedures and Methods for Destroying Personal Information)

Destruction procedure: Personal information whose retention period has elapsed or whose processing purpose has been achieved is destroyed without delay in accordance with internal policy. Information that must be retained under laws and regulations is separated and stored in a separate database, and destroyed when the relevant period has elapsed.
Destruction methods:

Electronic files: Permanently deleted by an irrecoverable method (data overwriting, destruction of encryption keys, etc.)
Printed materials: Shredded or incinerated


Destruction records: The date and time of destruction, the subject of destruction, the method of destruction and the person in charge of destruction are recorded and kept.


Chapter 6 Rights of Data Subjects
Article 14 (Rights of Data Subjects)
In accordance with Sections 16 to 18 of RA 10173, Data Subjects have the following rights:
A. Right to be Informed
Data Subjects have the right to know whether their personal information is being processed and, if so, for what purpose, what information, and to whom it is provided.
B. Right to Access
Data Subjects have the right to request access to their personal information and to be provided with a copy of that information.
C. Right to Object
Data Subjects have the right to object to the processing of personal information in the following cases:

Processing for direct marketing purposes
Automated processing (including profiling)

D. Right to Erasure or Blocking
Data Subjects have the right to request the erasure of their personal information or the blocking of its processing in the following cases:

Where the personal information is incomplete, inaccurate, outdated, false or unlawfully obtained
Where it is no longer necessary for the purposes for which it was collected or processed
Where the Data Subject withdraws consent and there is no other legal basis for the processing
Where the personal information has been processed unlawfully

E. Right to Rectification
Data Subjects have the right to request rectification where their personal information is inaccurate or incomplete.
F. Right to Data Portability
Data Subjects have the right to receive the personal information they have provided in a structured, commonly used and machine-readable format.
G. Right to Damages
Data Subjects have the right to claim damages where they have suffered harm due to personal information that is inaccurate, incomplete, outdated, false, unlawfully obtained or used without authorization.
Article 15 (How to Exercise Rights)

Method of request: Data Subjects may request the exercise of their rights through the following methods:

Email: dpo@hiddenpro.ph
In writing: [Company address]
Settings menu within the Platform


Identity verification: When a request to exercise rights is made, an identity verification procedure is conducted to confirm that the requester is the Data Subject or a legitimate representative.
Processing period: The result of processing will be notified within 30 days after the request is received. However, in the case of a complex request or where many requests are received at the same time, this may be extended by an additional 30 days, in which case the Data Subject will be notified together with the reason for the extension.
Cost: Exercise of rights is free of charge. However, for manifestly unfounded or excessive requests (particularly repetitive requests), a reasonable fee may be charged or the request may be refused.
Limitations: The exercise of rights may be limited in the following cases (Section 19 of RA 10173):

Where necessary for national security, public order, public health or safety
Where necessary to protect the rights and freedoms of others
Where necessary for the establishment, exercise or defense of legal claims



Article 16 (Filing a Complaint with the National Privacy Commission)
If a Data Subject has a complaint about the Company's processing of personal information, they may file a complaint with the National Privacy Commission (NPC) of the Philippines.
Item Details Name of Agency National Privacy Commission (NPC) Website https://www.privacy.gov.ph Email complaints@privacy.gov.ph Telephone (+632) 8234-2228 Address 5th Floor, Delegation Building, Philippine International Convention Center (PICC), Pasay City, Metro Manila

Chapter 7 Measures to Ensure the Security of Personal Information
Article 17 (Technical Protection Measures)
The Company implements the following technical measures to ensure the security of personal information:

Encryption

Passwords: One-way encryption (bcrypt, Argon2)
Sensitive Personal Information: AES-256 encryption
Data transmission: TLS 1.3 or higher encryption (HTTPS)
Data storage: Encryption at rest (Encryption at Rest)


Access control

Differentiated granting of access rights to personal information processing systems
Operation of firewalls and intrusion detection/prevention systems to block unauthorized access
Application of secure authentication methods (two-factor authentication, etc.)


Security programs

Installation and regular updating of antivirus software
Regular inspection and patching of security vulnerabilities
Operation of breach detection and response systems


Database security

Application of Row Level Security (RLS) policies
Recording and monitoring of database access logs
Regular backup and recovery testing



Article 18 (Administrative Protection Measures)

Personal information protection organization

Designation of a Data Protection Officer (DPO)
Operation of a personal information protection department


Internal management plan

Establishment and implementation of personal information protection policies and guidelines
Designation of persons in charge for each personal information processing task
Minimization of personnel handling personal information


Training

Regular training for personnel handling personal information
Training on personal information protection laws and internal policies


Audit

Conduct of regular internal audits
Maintenance of records of personal information processing activities



Article 19 (Physical Protection Measures)

Access control for facilities where personal information processing systems are located
Storage of documents, storage media, etc. in secure places with locking devices
Control of removal and entry of documents and storage media containing personal information

Article 20 (Response to Personal Information Breach Incidents)

Incident detection and response: In the event of a personal information breach, the Company immediately takes measures to prevent the spread of damage.
Notification obligation: In accordance with Section 20(f) of RA 10173, where it is reasonably believed that Sensitive Personal Information or other information has been collected or acquired or unlawfully processed, the Company will notify the National Privacy Commission and the affected Data Subjects within 72 hours.
Contents of notification:

Nature of the personal information breached
Possible consequences
Measures taken by the Company to mitigate the damage
Measures the Data Subject can take to protect themselves
Contact point for obtaining additional information




Chapter 8 Cookies and Similar Technologies
Article 21 (Use of Cookies)

What are cookies?: Cookies are small text files that a website stores in a user's browser, and are used for user identification, saving settings, analyzing usage patterns, etc.
Purposes of use:

Cookie Type Purpose Required? Essential Cookies Maintaining login status, security, language settings Required Functional Cookies Remembering user preference settings Optional Analytics Cookies Usage statistics, service improvement Optional Advertising Cookies Provision of targeted advertising Optional

Cookie management: Users may refuse or delete cookies through their browser settings. However, if essential cookies are refused, use of the services may be limited.
How to configure cookies:

Chrome: Settings > Privacy and security > Cookies and other site data
Safari: Preferences > Privacy
Firefox: Settings > Privacy & Security > Cookies and Site Data




Chapter 9 Protection of Children's Personal Information
Article 22 (Children's Personal Information)

The Company does not intentionally collect personal information of children under the age of 18.
The Platform may be used only by adults aged 18 or over.
If the Company becomes aware that a child under the age of 18 has provided personal information without the consent of a parent or legal guardian, it will immediately delete that information.
A parent or legal guardian may request access to, rectification of, or deletion of the personal information provided by the child.


Chapter 10 Amendment of This Policy
Article 23 (Amendment of This Policy)

The Company may amend this Policy for reasons such as changes in laws and regulations, changes in services and changes in internal policy.
When this Policy is amended, it will be announced on the Platform at least 7 days before the effective date. However, for changes that materially affect the rights of Data Subjects, notice will be given at least 30 days in advance, together with individual notification by email or app push.
The amended Policy takes effect from the announced effective date.
Data Subjects who do not agree to the changes may withdraw their consent to the processing of personal information by withdrawing their membership.


Chapter 11 Miscellaneous
Article 24 (Linked Sites)
The Platform may contain links to third-party websites. The Company is not responsible for the personal information handling practices of such third-party websites, and when using such sites, please review the privacy policy of the relevant site.
Article 25 (Contact Information)
For inquiries, complaints and requests to exercise rights regarding the processing of personal information, please contact the following:
Category Contact Data Protection Officer [DPO name] Email dpo@hiddenpro.ph Telephone [Phone number] Address [Company address] Business Hours Mon-Fri 09:00-18:00 (Philippine Standard Time)

Supplementary Provisions
Article 1 (Effective Date)
This Policy is effective from April 1, 2026.
Article 2 (Previous Policy)
This Policy also applies to personal information collected before this Policy took effect.

HiddenPro Online Services
Data Protection Officer: [DPO name]
Email: dpo@hiddenpro.ph



📌 Additional Recommendations
1. NPC Registration
The Company must register the following with the National Privacy Commission (NPC):

Data Processing System registration: Mandatory if the Company has 250 or more employees, processes Sensitive Personal Information, or processes the information of 1,000 or more Data Subjects
Registration portal: https://www.privacy.gov.ph/data-protection-registration/

2. Maintaining Required Documents

Records of Processing Activities
Privacy Impact Assessment - for high-risk processing activities
Breach Management Protocol
Data Retention Schedule

3. DPO Qualifications
The Data Protection Officer must satisfy the following requirements:

Expert knowledge of personal information protection laws and regulations
A position that enables the performance of duties independently
Authority to report directly to top management$doc$
WHERE id = 2 AND document_type = 'PRIVACY';

COMMIT;
