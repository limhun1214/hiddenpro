-- 2026-12-06 고객지원 문서 내용 정리 (고객 가이드·고수 가이드·FAQ 다시 쓰기, 회사 소개 숨김, 개인정보처리방침 작성 메모 삭제)
-- 되돌리기: database/rollback/20261206_docs_content_fix_rollback.sql
BEGIN;

-- support_pages 1 (company) 회사 소개
UPDATE support_pages SET is_active = false,
  updated_at = now()
WHERE id = 1 AND slug = 'company';

-- support_pages 3 (guide) 서비스 이용 가이드
UPDATE support_pages SET content = $doc$고객 이용 가이드
최종 수정일: 2026년 12월 6일

HiddenPro에서 고수(전문가)를 찾고, 견적을 비교하고, 서비스를 확정하기까지의 과정을 안내합니다.

1. 가입과 로그인
- 첫 화면에서 Google 또는 Facebook 계정으로 로그인합니다.
- 처음 가입할 때 "고객"을 선택합니다. 가입한 뒤에는 역할(고객/고수)을 바꿀 수 없으니 확인하고 선택해 주세요.
- 두 번째 견적 요청부터는 프로필에서 전화번호 인증이 필요합니다.

2. 견적 요청하기
1) 위쪽 메뉴의 "견적요청" 또는 홈 화면에서 원하는 서비스를 고릅니다.
2) 대화 형식으로 나오는 질문에 차례로 답합니다. 질문은 서비스마다 다릅니다.
3) 내용을 확인하고 제출합니다.
- 요청서는 제출 후 48시간 동안 고수의 견적을 받습니다.
- 요청서 하나에 견적은 최대 5개까지 받을 수 있고, 5개가 모이면 더 받지 않습니다.

3. 받은 견적 비교하기
- 고수가 견적을 보내면 알림이 옵니다.
- 위쪽 메뉴의 "받은견적"에서 고수의 프로필, 리뷰, 제안 금액, 제안 내용을 비교합니다.

4. 상담하고 서비스 확정하기
1) 마음에 드는 견적에서 "상담 / 채팅하기"를 누르면 그 고수와 1:1 채팅방이 열립니다. 여러 고수와 동시에 상담할 수 있습니다.
2) 일정, 금액, 작업 범위를 채팅으로 정합니다.
3) 합의가 끝나면 채팅방에서 "서비스 진행 확정"을 누릅니다. 서비스 확정은 고객만 할 수 있습니다.
- 확정하면 되돌릴 수 없고, 같은 요청에 온 다른 고수의 견적은 모두 거절 처리됩니다.
- 서비스 대금은 고수에게 직접 지불합니다. HiddenPro는 서비스 대금에서 수수료를 받지 않습니다.
- 상대가 욕설, 사기 시도, 노쇼 등 부적절한 행동을 하면 채팅방의 "신고" 버튼을 눌러 주세요. 관리자가 확인한 뒤 조치합니다.

5. 리뷰 쓰기
- 서비스를 확정한 뒤 "받은견적" 화면에서 "리뷰 작성"을 눌러 별점(1~5점)과 후기를 남깁니다.
- 서비스 확정 1건에 리뷰는 1개만 쓸 수 있습니다.
- 등록한 리뷰는 직접 고치거나 지울 수 없습니다. 문제가 있으면 1:1 문의로 알려 주세요.
- 내가 쓴 리뷰는 프로필의 "작성한 리뷰"에서 볼 수 있습니다.

6. 이용 요금
- 고객은 견적 요청, 비교, 상담, 서비스 확정을 모두 무료로 이용합니다.
- 크레딧은 고수가 견적을 보낼 때 쓰는 이용권입니다. 고객은 크레딧이 필요하지 않습니다.

7. 추천 프로그램
- 추천 프로그램은 현재 운영하지 않습니다. 다시 시작하면 공지로 안내합니다.

8. 알림
- 새 견적, 채팅 메시지, 서비스 확정 같은 소식은 알림으로 알려 드립니다.
- 위쪽 메뉴의 "알림"에서 받은 알림을 모두 볼 수 있습니다.

9. 프로필과 계정
- 프로필에서 활동명, 사진, 전화번호를 관리하고, 내가 쓴 리뷰를 볼 수 있습니다.
- 탈퇴: 프로필의 "회원 탈퇴"에서 사유를 고르고 확인 문구를 입력하면 탈퇴됩니다. 탈퇴하면 개인정보는 바로 삭제되고, 거래 내역은 법으로 정한 기간 동안 보관됩니다.

10. 고객센터
- 문의는 고객센터의 1:1 문의(/support/inquiry)에서 남겨 주세요. 사진을 5장까지 붙일 수 있습니다.
- 운영 시간: 월~금 09:00~18:00 (필리핀 시간, 공휴일 제외)
- 이용약관, 개인정보처리방침, 결제 및 환불 정책은 화면 아래쪽 링크에서 볼 수 있습니다.

한눈에 보기
가입 → 견적 요청 → 견적 받기(최대 5개) → 채팅으로 상담 → 서비스 진행 확정 → 서비스 이용, 대금은 고수에게 직접 지불 → 리뷰 작성$doc$,
  content_en = $doc$Customer Guide
Last updated: December 6, 2026

This guide walks you through finding a pro on HiddenPro, comparing quotes and confirming a service.

1. Signing up and logging in
- On the home screen, log in with your Google or Facebook account.
- When you sign up for the first time, choose "Customer". You cannot change your role (customer or pro) after signing up, so please check before you choose.
- From your second quote request, you need to verify your phone number in your profile.

2. Requesting quotes
1) Choose the service you need from "Request" in the top menu or from the home screen.
2) Answer the questions shown in chat format, one by one. The questions differ by service.
3) Check your answers and submit.
- Your request stays open to quotes from pros for 48 hours after you submit it.
- Each request can receive up to 5 quotes. Once 5 quotes arrive, no more are accepted.

3. Comparing quotes
- You get a notification when a pro sends you a quote.
- Under "Quotes" in the top menu, compare each pro's profile, reviews, proposed price and proposal.

4. Chatting and confirming a service
1) On a quote you like, tap "Chat / Consult" to open a one-on-one chat with that pro. You can chat with several pros at the same time.
2) Agree on the schedule, price and scope of work in the chat.
3) When you have agreed, tap "Confirm Service" in the chat room. Only the customer can confirm a service.
- A confirmation cannot be undone, and all other pros' quotes for the same request are declined.
- You pay the pro directly for the service. HiddenPro takes no commission from the service payment.
- If the other person is abusive, attempts fraud or does not show up, tap "Report" in the chat room. An administrator will review it and take action.

5. Writing a review
- After you confirm a service, tap "Write a Review" on the "Quotes" screen and leave a star rating (1 to 5) and a comment.
- You can write one review per confirmed service.
- You cannot edit or delete a review after you submit it. If there is a problem, let us know through a 1:1 inquiry.
- You can see the reviews you have written under "My Reviews" in your profile.

6. Fees
- Customers can request quotes, compare them, chat with pros and confirm a service free of charge.
- Credits are what pros use to send quotes. Customers do not need credits.

7. Referral program
- The referral program is not running at the moment. We will announce it if it starts again.

8. Notifications
- We notify you about new quotes, chat messages and service confirmations.
- You can see all your notifications under "Notifications" in the top menu.

9. Profile and account
- In your profile you can manage your display name, photo and phone number, and see the reviews you have written.
- Deleting your account: in your profile, tap "Delete Account", choose a reason and type the confirmation phrase. Your personal information is deleted right away, and your transaction history is kept for the period required by law.

10. Customer support
- Send your questions through 1:1 inquiry in the support center (/support/inquiry). You can attach up to 5 photos.
- Support hours: Monday to Friday, 09:00 to 18:00 (Philippine time), except public holidays.
- The Terms of Service, Privacy Policy and Payment & Refund Policy are linked at the bottom of the page.

At a glance
Sign up → Request quotes → Receive quotes (up to 5) → Chat with pros → Confirm service → Get the service and pay the pro directly → Write a review$doc$,
  updated_at = now()
WHERE id = 3 AND slug = 'guide';

-- support_pages 6 (guide) 고수 이용 가이드
UPDATE support_pages SET content = $doc$고수 이용 가이드
최종 수정일: 2026년 12월 6일
대상: 고수(전문가)로 가입한 회원

HiddenPro에서 요청을 찾고, 견적을 보내고, 고객과 서비스를 확정하기까지의 과정을 안내합니다.

1. 가입과 프로필
- 가입할 때 "고수"를 선택하고 Google 또는 Facebook 계정으로 로그인합니다.
- 가입한 뒤에는 역할(고객/고수)을 바꿀 수 없습니다. 고객으로 잘못 가입했다면 1:1 문의로 알려 주세요.
- 프로필을 잘 채울수록 고객이 믿고 선택하기 쉽습니다.
  - 프로필 사진: 5MB 이하 이미지. 바꾼 뒤 7일 동안은 다시 바꿀 수 없습니다.
  - 활동명: 2~20자. 바꾼 뒤 30일 동안은 다시 바꿀 수 없습니다.
  - 한 줄 소개(50자 이내)와 상세 소개: 경력, 대표 작업, 자격증을 구체적으로 적어 주세요.
  - 제공 서비스: 최대 5개
  - 활동 지역

2. 크레딧
- 크레딧은 HiddenPro 안에서 견적을 보낼 때 쓰는 이용권입니다. 현금이 아니며, 다른 사람에게 넘기거나 현금으로 바꿀 수 없습니다.
- 크레딧은 두 종류입니다.
  - 보너스 크레딧: 이벤트, 보상 등으로 무상 지급됩니다. 견적을 보낼 때 먼저 차감됩니다.
  - 일반 크레딧: 직접 충전한 크레딧입니다. 보너스 크레딧을 다 쓴 뒤 차감됩니다.
- 견적 1건에 필요한 크레딧은 견적 보내기 버튼에 표시됩니다.
- 무료 견적 기간에는 버튼에 "무료로 견적 보내기"가 표시되고 크레딧이 차감되지 않습니다. 대신 하루에 보낼 수 있는 견적 수에 한도가 있습니다.
- 크레딧 충전은 결제 기능이 열려 있을 때 "지갑"에서 할 수 있습니다. 결제 수단, 충전 한도, 환불 기준은 결제 및 환불 정책을 따릅니다.
- 크레딧을 쓰고 보낸 견적을 고객이 열어 보기 전에 요청서가 끝나면(고객 취소, 기간 만료, 다른 고수와 확정) 사용한 크레딧은 자동으로 돌려드립니다. 고객이 견적을 열어 본 뒤에는 돌려드리지 않습니다. 자세한 내용은 결제 및 환불 정책 제11조를 확인해 주세요.

3. 요청 찾기
- 위쪽 메뉴의 "받은요청"에서 고객의 요청을 볼 수 있습니다.
- 요청 카드에는 서비스 내용, 마감까지 남은 시간(요청 후 48시간), 지금까지 들어온 견적 수(예: 3 / 5)가 표시됩니다.
- 탭 구성
  - 새로운 요청: 아직 내가 견적을 보내지 않은 요청
  - 보낸 견적 > 진행 중: 견적을 보낸 뒤 결과를 기다리는 건과 확정된 건
  - 보낸 견적 > 보관함: 다른 고수로 확정, 취소, 기간 만료, 리뷰 완료, 확정 후 30일이 지난 건. 매칭되지 않았거나 취소된 건은 7일 뒤 목록에서 자동으로 숨겨집니다.

4. 견적 보내기
1) 요청 카드를 눌러 상세 내용을 확인합니다.
2) 제안 금액과 제안 내용을 적습니다. 제안 내용은 꼭 적어야 합니다.
3) 필요하면 작업 사진을 3장까지 붙입니다(장당 5MB 이하).
4) 아래쪽 버튼을 눌러 견적을 보냅니다. 크레딧이 차감되는 견적이라면 환불 기준에 동의하는 확인란에 체크해야 보낼 수 있습니다.
- 자주 쓰는 제안 내용은 템플릿으로 5개까지 저장해 둘 수 있습니다.
- 한 요청에는 견적을 한 번만 보낼 수 있습니다.
- 한 요청에 견적이 5개 모이면 더 보낼 수 없습니다.
- 보낸 견적은 취소할 수 없으니 보내기 전에 꼭 확인해 주세요.
- 팁: 작업 기간, 쓰는 재료, 사후 관리처럼 구체적으로 적을수록 선택받기 쉽습니다.

5. 채팅과 서비스 확정
- 고객이 내 견적에서 "상담 / 채팅하기"를 누르면 1:1 채팅방이 열리고, 위쪽 메뉴의 "채팅"에서 대화를 이어 갈 수 있습니다.
- 채팅으로 일정, 금액, 작업 범위를 고객과 정합니다.
- 서비스 확정("서비스 진행 확정")은 고객이 합니다. 고객이 확정하면 알림이 오고, 같은 요청에 온 다른 고수의 견적과 채팅방은 마감됩니다.
- 서비스 대금은 고객에게 직접 받습니다. HiddenPro는 서비스 대금에서 수수료를 받지 않습니다.
- 고객이 욕설, 사기 시도, 노쇼 등 부적절한 행동을 하면 채팅방의 "신고" 버튼을 눌러 주세요. 관리자가 확인한 뒤 조치합니다.

6. 리뷰
- 리뷰는 서비스가 확정된 뒤 고객만 쓸 수 있으며, 서비스 확정 1건에 1개입니다.
- 받은 리뷰와 평균 별점은 고수 리뷰 화면에서 볼 수 있습니다.
- 리뷰는 고치거나 지울 수 없습니다. 허위이거나 부적절한 리뷰는 1:1 문의로 알려 주시면 관리자가 확인합니다.

7. 지갑
- 위쪽 메뉴의 "지갑"에서 보너스 크레딧과 일반 크레딧 잔액, 거래 내역을 볼 수 있습니다.
- 모든 크레딧 거래는 기록으로 남으며 고치거나 지울 수 없습니다.
- 출금 신청은 현재 받지 않습니다. 출금 대상과 조건은 결제 및 환불 정책 제14조~제20조를 따릅니다.

8. 추천 프로그램
- 추천 프로그램은 현재 운영하지 않습니다. 다시 시작하면 공지로 안내합니다.

9. 신뢰 표시
- 프로필에서 전화번호를 인증하면 "인증된 전화번호"가 표시됩니다. 전화번호 하나로는 한 계정만 인증할 수 있습니다.
- 프로필에 Facebook 프로필 주소를 연결하면 Facebook 연결 표시가 붙습니다.
- 두 가지를 모두 해 두면 고객이 더 믿고 선택할 수 있습니다.

10. 고객센터
- 1:1 문의(/support/inquiry)에서 문의를 남길 수 있습니다.
  - 문의 분야: 결제 환불, 견적 매칭, 악성 신고, 기타 문의
  - 사진은 5장까지 붙일 수 있고, 문의는 하루 10건까지 남길 수 있습니다.
  - 처리 상태: 접수 대기 → 처리 중 → 답변 완료
- 운영 시간: 월~금 09:00~18:00 (필리핀 시간, 공휴일 제외)

11. 이용 규칙
- 다음 행동은 이용 제한이나 계정 정지로 이어질 수 있습니다.
  - 스팸성 견적을 반복해서 보내는 행위
  - 허위 정보로 프로필을 꾸미는 행위
  - 플랫폼 외부 거래를 유도하는 행위
  - 고객에게 욕설, 협박 등 부적절한 행동을 하는 행위
  - 한 사람이 여러 계정을 만드는 행위
- 탈퇴: 프로필의 "회원 탈퇴"에서 사유를 고르고 확인 문구를 입력하면 탈퇴됩니다. 개인정보는 바로 삭제되고, 거래 내역은 법으로 정한 기간 동안 보관됩니다. 남은 크레딧은 돌려받을 수 없습니다.

12. 자주 묻는 질문
Q. 고객이 답하지 않으면 사용한 크레딧은 어떻게 되나요?
A. 고객이 견적을 열어 보기 전에 요청서가 끝나면 자동으로 돌려드립니다. 고객이 견적을 열어 본 뒤에는 돌려드리지 않습니다.

Q. 한 요청에 몇 명까지 견적을 보낼 수 있나요?
A. 5명까지입니다. 견적이 5개 모인 요청에는 더 보낼 수 없습니다.

Q. 서비스 확정은 누가 하나요?
A. 고객이 채팅방에서 "서비스 진행 확정"을 누릅니다. 확정되면 알림으로 알려 드립니다.

Q. 보너스 크레딧과 일반 크레딧은 무엇이 다른가요?
A. 견적을 보낼 때는 똑같이 쓰이고, 보너스 크레딧이 먼저 차감됩니다. 보너스 크레딧은 현금으로 출금할 수 없습니다.

Q. 불공정한 리뷰를 받았어요. 지울 수 있나요?
A. 직접 지울 수는 없습니다. 1:1 문의로 알려 주시면 관리자가 확인하고, 허위 내용이 있으면 조치합니다.

Q. 충전한 크레딧을 환불받을 수 있나요?
A. 충전한 크레딧은 원칙적으로 환불되지 않습니다. 중복 결제나 차감 오류처럼 시스템 오류가 있었다면 1:1 문의로 알려 주세요.

궁금한 점은 언제든 1:1 문의(/support/inquiry)로 남겨 주세요.$doc$,
  content_en = $doc$Pro Guide
Last updated: December 6, 2026
Audience: members who signed up as a pro (service provider)

This guide walks you through finding requests on HiddenPro, sending quotes and confirming a service with a customer.

1. Signing up and your profile
- When you sign up, choose "Pro" and log in with your Google or Facebook account.
- You cannot change your role (customer or pro) after signing up. If you signed up as a customer by mistake, let us know through a 1:1 inquiry.
- The more complete your profile, the easier it is for customers to trust and choose you.
  - Profile photo: an image of 5MB or less. After changing it, you cannot change it again for 7 days.
  - Display name: 2 to 20 characters. After changing it, you cannot change it again for 30 days.
  - Short intro (up to 50 characters) and detailed intro: describe your experience, key projects and certifications.
  - Services you offer: up to 5
  - Service area

2. Credits
- Credits are what you use to send quotes on HiddenPro. They are not money, and they cannot be transferred to anyone else or exchanged for cash.
- There are two kinds of credits.
  - Bonus credits: given free of charge through events, rewards and similar. They are used first when you send a quote.
  - Regular credits: credits you top up yourself. They are used after your bonus credits run out.
- The number of credits a quote needs is shown on the send button.
- During the free quote period, the button shows "Send Quote — Free" and no credits are deducted. Instead, there is a limit on how many quotes you can send per day.
- You can top up credits in "Credits" (your wallet) while payments are open. Payment methods, top-up limits and refund rules follow the Payment & Refund Policy.
- If you used credits on a quote and the request ends (cancelled by the customer, expired, or confirmed with another pro) before the customer opens your quote, the credits are returned automatically. Credits are not returned once the customer has opened your quote. For details, see Article 11 of the Payment & Refund Policy.

3. Finding requests
- You can see customer requests under "Requests" in the top menu.
- Each request card shows the service details, the time left until the deadline (48 hours after the request) and how many quotes have arrived so far (for example, 3 / 5).
- Tabs
  - New Requests: requests you have not quoted on yet
  - Sent Quotes > In Progress: quotes waiting for the customer's decision, and confirmed jobs
  - Sent Quotes > Archive: requests confirmed with another pro, cancelled, expired, reviewed, or 30 days past confirmation. Failed or cancelled matches are hidden automatically after 7 days.

4. Sending a quote
1) Tap a request card to see its details.
2) Enter your proposed price and your proposal. The proposal is required.
3) If you like, attach up to 3 photos of your work (5MB or less each).
4) Tap the button at the bottom to send the quote. If the quote uses credits, you must tick the box agreeing to the refund rules before you can send it.
- You can save up to 5 proposals you use often as templates.
- You can send only one quote per request.
- Once a request has 5 quotes, no more can be sent.
- A quote cannot be cancelled after you send it, so please check it carefully first.
- Tip: the more specific you are about the work period, materials and after-service, the more likely you are to be chosen.

5. Chatting and service confirmation
- When a customer taps "Chat / Consult" on your quote, a one-on-one chat opens, and you can continue the conversation under "Chat" in the top menu.
- Agree on the schedule, price and scope of work with the customer in the chat.
- The customer confirms the service ("Confirm Service"). When the customer confirms, you get a notification, and the other pros' quotes and chats for the same request are closed.
- You receive the service payment directly from the customer. HiddenPro takes no commission from the service payment.
- If a customer is abusive, attempts fraud or does not show up, tap "Report" in the chat room. An administrator will review it and take action.

6. Reviews
- Only customers can write reviews, after a service is confirmed, and only one per confirmed service.
- You can see your reviews and average rating on your pro reviews page.
- Reviews cannot be edited or deleted. If a review is false or inappropriate, let us know through a 1:1 inquiry and an administrator will review it.

7. Wallet
- Under "Credits" in the top menu, you can see your bonus and regular credit balances and your transaction history.
- Every credit transaction is recorded and cannot be edited or deleted.
- Withdrawal requests are not being accepted at the moment. Who can withdraw and under what conditions follows Articles 14 to 20 of the Payment & Refund Policy.

8. Referral program
- The referral program is not running at the moment. We will announce it if it starts again.

9. Trust badges
- When you verify your phone number in your profile, "Verified Phone Number" is shown. One phone number can be verified for only one account.
- When you link your Facebook profile address in your profile, a Facebook linked badge is shown.
- Doing both helps customers trust and choose you.

10. Customer support
- You can send questions through 1:1 inquiry (/support/inquiry).
  - Inquiry types: Credits, Matching, Report, Other
  - You can attach up to 5 photos and send up to 10 inquiries per day.
  - Status: Pending → In Progress → Resolved
- Support hours: Monday to Friday, 09:00 to 18:00 (Philippine time), except public holidays.

11. Rules
- The following may lead to restrictions or account suspension.
  - Repeatedly sending spam quotes
  - Filling your profile with false information
  - Encouraging transactions outside the platform
  - Abusive or threatening behavior toward customers
  - One person creating several accounts
- Deleting your account: in your profile, tap "Delete Account", choose a reason and type the confirmation phrase. Your personal information is deleted right away, and your transaction history is kept for the period required by law. Remaining credits are not refunded.

12. Frequently asked questions
Q. What happens to my credits if the customer does not respond?
A. If the request ends before the customer opens your quote, the credits are returned automatically. They are not returned once the customer has opened your quote.

Q. How many pros can quote on one request?
A. Up to 5. Once a request has 5 quotes, no more can be sent.

Q. Who confirms the service?
A. The customer taps "Confirm Service" in the chat room. We notify you when it is confirmed.

Q. What is the difference between bonus credits and regular credits?
A. Both work the same way when you send a quote, and bonus credits are used first. Bonus credits cannot be withdrawn as cash.

Q. I received an unfair review. Can I delete it?
A. You cannot delete it yourself. Let us know through a 1:1 inquiry, and an administrator will review it and take action if it contains false information.

Q. Can I get a refund for credits I topped up?
A. Topped-up credits are generally not refundable. If there was a system error such as a duplicate payment or a wrong deduction, let us know through a 1:1 inquiry.

If you have any questions, send us a 1:1 inquiry (/support/inquiry) at any time.$doc$,
  updated_at = now()
WHERE id = 6 AND slug = 'guide';

-- support_pages 8 (general) 자주 묻는 질문
UPDATE support_pages SET content = $doc$HiddenPro 자주 묻는 질문 (FAQ)
최종 수정일: 2026년 12월 6일

제1장 일반 질문
Q1. HiddenPro는 어떤 서비스인가요?
서비스가 필요한 고객과 서비스를 제공하는 고수(전문가)를 연결하는 온라인 매칭 플랫폼입니다. 청소, 인테리어, 과외, 웨딩, 뷰티 등 여러 분야의 고수를 쉽고 빠르게 찾을 수 있습니다.

Q2. 어느 나라에서 이용할 수 있나요?
현재 필리핀 전역에서 서비스를 제공합니다.

Q3. 앱을 내려받아야 하나요?
아니요. 웹사이트(hidden-pro.com)에서 바로 이용할 수 있습니다. 모바일 앱은 준비 중입니다.

Q4. 회원가입은 어떻게 하나요?
1) 웹사이트에 접속합니다.
2) Google 또는 Facebook 계정으로 로그인합니다.
3) 처음 가입할 때 고객 또는 고수를 선택하면 가입이 끝납니다.
가입한 뒤에는 역할(고객/고수)을 바꿀 수 없으니 확인하고 선택해 주세요.

Q5. 전화번호 인증은 꼭 해야 하나요?
고객은 두 번째 견적 요청부터 프로필에서 전화번호 인증이 필요합니다. 고수는 전화번호를 인증하면 프로필에 "인증된 전화번호"가 표시됩니다. 전화번호 하나로는 한 계정만 인증할 수 있습니다.

Q6. 계정을 탈퇴하고 싶어요.
프로필의 "회원 탈퇴"에서 사유를 고르고 확인 문구를 입력하면 탈퇴됩니다. 개인정보는 바로 삭제되고, 거래 내역은 법으로 정한 기간 동안 보관됩니다. 남은 크레딧은 돌려받을 수 없습니다.

제2장 고객 질문
Q7. 이용료가 있나요?
아니요. 고객은 견적 요청, 비교, 상담, 서비스 확정을 모두 무료로 이용합니다.

Q8. 서비스는 어떻게 요청하나요?
1) "견적요청"을 누릅니다.
2) 원하는 서비스를 고릅니다.
3) 대화 형식으로 나오는 질문(서비스 내용, 희망 일시, 지역 등)에 답합니다.
4) 요청서를 제출합니다.

Q9. 견적은 몇 개까지 받을 수 있나요?
요청서 하나에 최대 5개까지 받을 수 있습니다.

Q10. 견적은 얼마나 기다려야 하나요?
요청서를 제출한 뒤 48시간 동안 고수들이 견적을 보냅니다. 찾는 사람이 많은 분야는 보통 몇 시간 안에 견적이 옵니다.

Q11. 마음에 드는 고수가 없으면 어떻게 하나요?
요청서는 48시간이 지나면 마감되며, 비용 없이 새로 요청할 수 있습니다.

Q12. 고수는 어떻게 고르나요?
"받은견적"에서 고수의 프로필, 리뷰, 제안 금액, 제안 내용을 비교하세요. "상담 / 채팅하기"를 누르면 그 고수와 채팅으로 자세히 상담할 수 있습니다.

Q13. 서비스 대금은 어떻게 내나요?
고수에게 직접 냅니다. 현금, GCash, Maya 등 방법은 고수와 정하세요. HiddenPro는 서비스 대금에서 수수료를 받지 않습니다.

Q14. 서비스 확정은 어떻게 하나요?
채팅으로 서비스 내용, 금액, 일정에 합의한 뒤 채팅방에서 "서비스 진행 확정"을 누르세요. 확정하면 같은 요청에 온 다른 고수의 견적은 모두 거절 처리됩니다.

Q15. 확정한 뒤에 취소할 수 있나요?
확정은 되돌릴 수 없습니다. 일정이나 내용을 바꿔야 하면 고수와 직접 협의하시고, 문제가 있으면 1:1 문의로 알려 주세요.

Q16. 서비스가 마음에 들지 않으면 어떻게 하나요?
서비스 품질 문제는 먼저 고수와 직접 협의해 주세요. HiddenPro는 중개 플랫폼이며, 서비스 품질에 대한 책임은 서비스를 제공한 고수에게 있습니다. 사기나 심각한 문제가 있으면 채팅방의 "신고" 버튼이나 1:1 문의로 알려 주세요.

Q17. 리뷰는 어떻게 쓰나요?
서비스를 확정한 고객만 쓸 수 있습니다. "받은견적" 화면에서 "리뷰 작성"을 누르세요. 서비스 확정 1건에 리뷰 1개를 쓸 수 있고, 등록한 리뷰는 고치거나 지울 수 없습니다.

Q18. 견적 요청을 남용하면 어떻게 되나요?
허위 요청, 반복 취소, 정보 수집 목적의 요청처럼 견적 요청을 남용하면 서비스 이용이 제한되거나 계정에 경고가 주어질 수 있습니다.

제3장 고수 질문
Q19. 고수로 등록하려면 어떻게 하나요?
가입할 때 "고수"를 선택하세요. 그다음 프로필에서 제공 서비스, 활동 지역, 소개를 채우면 됩니다. 이미 고객으로 가입했다면 1:1 문의로 알려 주세요.

Q20. 고수 등록에 비용이 드나요?
등록은 무료입니다. 견적을 보낼 때 크레딧이 필요할 수 있습니다.

Q21. 제공 서비스는 몇 개까지 등록할 수 있나요?
프로필에 최대 5개까지 등록할 수 있습니다.

Q22. 크레딧이란 무엇인가요?
HiddenPro 안에서 견적을 보낼 때 쓰는 디지털 이용권입니다. 법정 화폐가 아니며 HiddenPro 안에서만 쓸 수 있습니다.

Q23. 견적 1건에 크레딧이 얼마나 드나요?
필요한 크레딧은 견적 보내기 버튼에 표시됩니다. 무료 견적 기간에는 "무료로 견적 보내기"가 표시되고 크레딧이 차감되지 않으며, 하루에 보낼 수 있는 견적 수에 한도가 있습니다.

Q24. 크레딧은 어떻게 충전하나요?
결제 기능이 열려 있을 때 "지갑"에서 충전할 수 있습니다. 충전 비율은 ₱1 = 1크레딧입니다. 결제 수단과 한도는 결제 및 환불 정책 제4조·제5조를 따릅니다.

Q25. 고객이 내 견적을 고르지 않으면 크레딧은 어떻게 되나요?
- 고객이 견적을 열어 보기 전에 요청서가 끝나면(취소, 만료, 다른 고수와 확정): 자동으로 돌려드립니다.
- 고객이 견적을 열어 본 뒤: 돌려드리지 않습니다.
자세한 내용은 결제 및 환불 정책 제11조를 확인해 주세요.

Q26. 보너스 크레딧이란 무엇인가요?
이벤트, 보상 등으로 무상 지급되는 크레딧입니다.
- 견적을 보낼 때 일반 크레딧보다 먼저 차감됩니다.
- 유효기간은 지급일로부터 30일입니다(결제 및 환불 정책 제22조).
- 현금으로 출금할 수 없고, 다른 사람에게 넘길 수 없습니다.

Q27. 크레딧을 출금할 수 있나요?
출금 신청은 현재 받지 않습니다. 출금 대상과 조건(직접 충전한 크레딧만 가능, 최소 금액, 충전 후 7일 보류, 본인 명의 계좌, 처리 기간)은 결제 및 환불 정책 제14조~제20조를 따릅니다. 보너스 크레딧은 어떤 경우에도 출금할 수 없습니다.

Q28. 서비스 대금에서 수수료를 떼나요?
아니요. 서비스 대금은 고객에게 직접 받으며, HiddenPro 수수료는 없습니다.

Q29. 견적을 잘못 보냈어요. 취소할 수 있나요?
보낸 견적은 취소할 수 없습니다. 보내기 전에 요청 내용을 꼼꼼히 확인해 주세요.

Q30. 한 요청서에 견적을 여러 번 보낼 수 있나요?
아니요. 한 요청서에는 견적을 1건만 보낼 수 있습니다.

제4장 결제와 환불 질문
Q31. 어떤 결제 수단을 쓸 수 있나요?
결제 기능이 열려 있을 때 GCash, Maya(PayMaya), 신용카드·체크카드(Visa, Mastercard), 온라인 뱅킹을 쓸 수 있습니다. 결제 수단은 결제 및 환불 정책 제4조를 따릅니다.

Q32. 결제했는데 크레딧이 들어오지 않았어요.
보통 결제 후 바로 반영됩니다. 30분이 지나도 반영되지 않으면 결제 영수증을 붙여 1:1 문의로 알려 주세요.

Q33. 중복 결제가 됐어요.
결제 영수증을 캡처해 1:1 문의로 알려 주세요. 확인 후 중복 결제는 취소 처리합니다.

Q34. 충전한 크레딧을 환불받을 수 있나요?
원칙적으로 환불되지 않습니다. 단순 변심, 쓰지 않은 잔여 크레딧, 서비스 불만족, 회원 탈퇴는 환불 사유가 아닙니다. 다만 중복 결제나 차감 오류처럼 시스템 오류로 생긴 문제는 크레딧 복구나 결제 취소로 처리합니다.

제5장 추천 프로그램
Q35. 추천 프로그램이 있나요?
추천 프로그램은 현재 운영하지 않습니다. 다시 시작하면 공지로 안내합니다.

제6장 안전과 신고
Q36. 고수를 믿을 수 있나요?
고수 프로필에서 리뷰, 평균 별점, 전화번호 인증과 Facebook 연결 표시를 확인할 수 있습니다. 리뷰는 서비스를 확정한 고객만 쓸 수 있습니다.

Q37. 부적절한 고수나 고객을 신고하고 싶어요.
채팅방의 "신고" 버튼을 누르고 신고 사유를 적어 제출하거나, 1:1 문의에서 "악성 신고"를 골라 알려 주세요. 관리자가 확인한 뒤 조치합니다.

Q38. 어떤 행동이 금지되나요?
- 허위 정보 등록
- 불법 서비스 제공이나 요청
- 사기, 기만 행위
- 플랫폼 외부 거래 유도
- 스팸성 견적이나 요청 반복
- 다른 사람의 권리 침해
위반하면 계정이 정지되거나 법적 조치를 받을 수 있습니다.

Q39. 개인정보는 안전하게 보호되나요?
HiddenPro는 필리핀 개인정보보호법(Data Privacy Act of 2012, RA 10173)을 따릅니다. 자세한 내용은 개인정보처리방침을 확인해 주세요.

제7장 기타
Q40. 알림을 끌 수 있나요?
알림을 종류별로 끄는 설정은 아직 없습니다. 받은 알림은 위쪽 메뉴의 "알림"에서 모두 볼 수 있습니다.

Q41. 고객센터에 어떻게 문의하나요?
고객센터의 1:1 문의(/support/inquiry)에서 남겨 주세요.
운영 시간: 월~금 09:00~18:00 (필리핀 시간, 공휴일 제외)$doc$,
  content_en = $doc$HiddenPro Frequently Asked Questions (FAQ)
Last updated: December 6, 2026

Chapter 1. General
Q1. What is HiddenPro?
HiddenPro is an online matching platform that connects customers who need a service with pros (service providers) who offer it. You can quickly find pros in many fields, including cleaning, interior work, tutoring, weddings and beauty.

Q2. Where can I use HiddenPro?
We currently serve all of the Philippines.

Q3. Do I need to download an app?
No. You can use HiddenPro directly on our website (hidden-pro.com). A mobile app is in preparation.

Q4. How do I sign up?
1) Go to the website.
2) Log in with your Google or Facebook account.
3) When you sign up for the first time, choose Customer or Pro, and you are done.
You cannot change your role (customer or pro) after signing up, so please check before you choose.

Q5. Do I have to verify my phone number?
Customers need to verify their phone number in their profile from their second quote request. Pros who verify their phone number get "Verified Phone Number" shown on their profile. One phone number can be verified for only one account.

Q6. I want to delete my account.
In your profile, tap "Delete Account", choose a reason and type the confirmation phrase. Your personal information is deleted right away, and your transaction history is kept for the period required by law. Remaining credits are not refunded.

Chapter 2. For customers
Q7. Is there a fee?
No. Customers can request quotes, compare them, chat with pros and confirm a service free of charge.

Q8. How do I request a service?
1) Tap "Request".
2) Choose the service you need.
3) Answer the questions shown in chat format (service details, preferred date and time, location and so on).
4) Submit your request.

Q9. How many quotes can I receive?
Up to 5 quotes per request.

Q10. How long do I have to wait for quotes?
Pros send quotes for 48 hours after you submit your request. In popular categories, quotes usually arrive within a few hours.

Q11. What if I don't like any of the pros?
Your request closes after 48 hours, and you can make a new request at no cost.

Q12. How do I choose a pro?
Under "Quotes", compare each pro's profile, reviews, proposed price and proposal. Tap "Chat / Consult" to talk with a pro in detail.

Q13. How do I pay for the service?
You pay the pro directly. Agree with the pro on how to pay, such as cash, GCash or Maya. HiddenPro takes no commission from the service payment.

Q14. How do I confirm a service?
After you agree on the service details, price and schedule in the chat, tap "Confirm Service" in the chat room. Once you confirm, all other pros' quotes for the same request are declined.

Q15. Can I cancel after confirming?
A confirmation cannot be undone. If you need to change the schedule or details, talk with the pro directly, and let us know through a 1:1 inquiry if there is a problem.

Q16. What if I am not happy with the service?
Please talk with the pro first about any quality issue. HiddenPro is an intermediary platform, and the pro who provided the service is responsible for its quality. If there is fraud or a serious problem, tell us using the "Report" button in the chat room or through a 1:1 inquiry.

Q17. How do I write a review?
Only customers who confirmed a service can write a review. Tap "Write a Review" on the "Quotes" screen. You can write one review per confirmed service, and you cannot edit or delete it after you submit it.

Q18. What happens if I misuse quote requests?
If you misuse quote requests, for example with false requests, repeated cancellations or requests made only to collect information, your use of the service may be restricted or your account may receive a warning.

Chapter 3. For pros
Q19. How do I register as a pro?
Choose "Pro" when you sign up. Then fill in your services, service area and introduction in your profile. If you already signed up as a customer, let us know through a 1:1 inquiry.

Q20. Does it cost anything to register as a pro?
Registration is free. Sending quotes may require credits.

Q21. How many services can I list?
Up to 5 in your profile.

Q22. What are credits?
Credits are a digital pass used to send quotes on HiddenPro. They are not legal tender and can only be used on HiddenPro.

Q23. How many credits does one quote cost?
The credits needed are shown on the send button. During the free quote period, the button shows "Send Quote — Free", no credits are deducted, and there is a limit on how many quotes you can send per day.

Q24. How do I top up credits?
You can top up in your wallet ("Credits") while payments are open. The rate is ₱1 = 1 credit. Payment methods and limits follow Articles 4 and 5 of the Payment & Refund Policy.

Q25. What happens to my credits if the customer doesn't choose my quote?
- If the request ends (cancelled, expired, or confirmed with another pro) before the customer opens your quote: the credits are returned automatically.
- After the customer has opened your quote: the credits are not returned.
For details, see Article 11 of the Payment & Refund Policy.

Q26. What are bonus credits?
Credits given free of charge through events, rewards and similar.
- They are used before regular credits when you send a quote.
- They are valid for 30 days from the date they are given (Article 22 of the Payment & Refund Policy).
- They cannot be withdrawn as cash or transferred to anyone else.

Q27. Can I withdraw my credits?
Withdrawal requests are not being accepted at the moment. Who can withdraw and under what conditions (only credits you topped up yourself, minimum amount, 7-day hold after a top-up, an account in your own name, processing time) follows Articles 14 to 20 of the Payment & Refund Policy. Bonus credits can never be withdrawn.

Q28. Is a commission taken from the service payment?
No. You receive the service payment directly from the customer, and HiddenPro charges no commission.

Q29. I sent a quote by mistake. Can I cancel it?
A quote cannot be cancelled after it is sent. Please check the request carefully before you send.

Q30. Can I send several quotes to one request?
No. You can send only one quote per request.

Chapter 4. Payments and refunds
Q31. Which payment methods can I use?
While payments are open, you can use GCash, Maya (PayMaya), credit and debit cards (Visa, Mastercard) and online banking. Payment methods follow Article 4 of the Payment & Refund Policy.

Q32. I paid, but my credits did not arrive.
Credits are usually added right after payment. If they have not arrived after 30 minutes, send us a 1:1 inquiry with your payment receipt.

Q33. I was charged twice.
Take a screenshot of your payment receipts and send us a 1:1 inquiry. Once we confirm it, the duplicate payment will be cancelled.

Q34. Can I get a refund for credits I topped up?
Generally, no. A change of mind, unused credits, dissatisfaction with a service and account deletion are not grounds for a refund. However, problems caused by a system error, such as a duplicate payment or a wrong deduction, are handled by restoring credits or cancelling the payment.

Chapter 5. Referral program
Q35. Is there a referral program?
The referral program is not running at the moment. We will announce it if it starts again.

Chapter 6. Safety and reporting
Q36. Can I trust the pros?
On a pro's profile you can check their reviews, average rating, phone verification and Facebook linked badge. Only customers who confirmed a service can write reviews.

Q37. I want to report an inappropriate pro or customer.
Tap the "Report" button in the chat room and submit the reason, or send a 1:1 inquiry and choose "Report". An administrator will review it and take action.

Q38. What is prohibited?
- Posting false information
- Offering or requesting illegal services
- Fraud or deception
- Encouraging transactions outside the platform
- Repeated spam quotes or requests
- Infringing other people's rights
Violations may lead to account suspension or legal action.

Q39. Is my personal information protected?
HiddenPro complies with the Philippine Data Privacy Act of 2012 (RA 10173). For details, please see our Privacy Policy.

Chapter 7. Other
Q40. Can I turn off notifications?
There is no setting yet to turn off notifications by type. You can see all your notifications under "Notifications" in the top menu.

Q41. How do I contact customer support?
Send a 1:1 inquiry from the support center (/support/inquiry).
Support hours: Monday to Friday, 09:00 to 18:00 (Philippine time), except public holidays.$doc$,
  updated_at = now()
WHERE id = 8 AND slug = 'general';

-- legal_documents 2 (PRIVACY v1.0): 끝부분 작성 메모 블록만 삭제, 조항 변경 없음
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
이메일: dpo@hiddenpro.ph$doc$,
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
Email: dpo@hiddenpro.ph$doc$
WHERE id = 2 AND document_type = 'PRIVACY';

COMMIT;

SELECT 'support' AS t, id, slug AS k, is_active, length(content) AS ko_len, length(content_en) AS en_len FROM support_pages WHERE id IN (1,3,6,8)
UNION ALL
SELECT 'legal', id, document_type, is_active, length(content), length(content_en) FROM legal_documents WHERE id IN (2)
ORDER BY 1, 2;
