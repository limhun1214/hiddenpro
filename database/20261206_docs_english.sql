-- =====================================================================
-- 2026-12-06 고객지원 문서·약관 영어 본문
-- 실행: Supabase SQL Editor에서 이 파일 전체를 한 번 실행 (여러 번 실행해도 결과 같음)
-- 되돌리기: database/rollback/20261206_docs_english_rollback.sql
--
-- 1) 영어 칸 추가 (비어 있어도 되는 글자 칸, 기존 칸·RLS·FK 그대로)
--    support_categories.title_en / support_pages.title_en, content_en / legal_documents.title_en, content_en
-- 2) 고객지원 분류·문서 제목: 지금 영어로 들어 있는 제목을 title_en으로 옮기고, 기본 title은 한국어로
--    (categories 표의 name(한국어)/name_en(영어) 규칙과 통일)
-- 3) 영어 본문 입력: 고객지원 문서 7개 + 이용약관·개인정보처리방침 v1.0
--    회사 소개(intro/company)는 내부 메모로 보여 번역하지 않음 (본문·공개 여부 그대로)
-- 화면은 영어 선택 시 *_en 칸, 한국어 선택 시 기본 칸을 보여 주고, *_en 칸이 비면 기본 칸을 보여 준다.
-- =====================================================================

BEGIN;

ALTER TABLE public.support_categories ADD COLUMN IF NOT EXISTS title_en VARCHAR(100);
ALTER TABLE public.support_pages ADD COLUMN IF NOT EXISTS title_en VARCHAR(200);
ALTER TABLE public.support_pages ADD COLUMN IF NOT EXISTS content_en TEXT;
ALTER TABLE public.legal_documents ADD COLUMN IF NOT EXISTS title_en VARCHAR(200);
ALTER TABLE public.legal_documents ADD COLUMN IF NOT EXISTS content_en TEXT;

-- 분류 제목: 영어 → title_en, 기본 title → 한국어 (title_en이 이미 있으면 다시 옮기지 않음)
UPDATE public.support_categories SET title_en = title WHERE title_en IS NULL;
UPDATE public.support_categories c SET title = v.ko
FROM (VALUES ('intro', '플랫폼 안내'), ('customer', '고객 안내'), ('pro', '고수 안내'), ('faq', '자주 묻는 질문')) AS v(slug, ko)
WHERE c.slug = v.slug;

-- 문서 제목: 영어 → title_en, 기본 title → 한국어
UPDATE public.support_pages SET title_en = title WHERE title_en IS NULL;
UPDATE public.support_pages p SET title = v.ko
FROM (VALUES ('intro', 'company', '회사 소개'),
             ('intro', 'business', '사업자 정보'),
             ('customer', 'guide', '서비스 이용 가이드'),
             ('customer', 'trust', '신뢰와 안전 정책'),
             ('customer', 'refund', '결제 및 환불 정책'),
             ('pro', 'guide', '고수 이용 가이드'),
             ('pro', 'verification', '고수 신원 인증 안내'),
             ('faq', 'general', '자주 묻는 질문')) AS v(cat, slug, ko)
JOIN public.support_categories c ON c.slug = v.cat
WHERE p.category_id = c.id AND p.slug = v.slug;

-- 고객지원 문서 영어 본문

-- intro/business
UPDATE public.support_pages p SET content_en = $en$Company Name: HiddenPro Philippines Inc. | Representative: [임태식] | Business Registration No. (SEC/DTI): [000-000-000]
Taxpayer Identification No. (TIN): [000-000-000-000] | Online Sales Business Registration: [Local permit number or DTI Permit No.]
Head Office Address: [12F, XYZ Building, Bonifacio Global City, Taguig, Metro Manila, Philippines]
Customer Service: [+63-2-XXXX-XXXX] (Hours: 09:00-18:00, closed on weekends and holidays) | Email: [help@hiddenpro.ph] | Hosting Provider: Amazon Web Services (AWS)

HiddenPro is a service brokerage platform and is not a party to any online sales transaction. Accordingly, HiddenPro bears no responsibility whatsoever for the content of services registered by Pros, the terms of any transaction, or the quality of the services actually provided. All responsibility for the provision of services and for transactions rests with both parties, the Pro and the Customer.$en$
FROM public.support_categories c
WHERE p.category_id = c.id AND c.slug = 'intro' AND p.slug = 'business';

-- customer/guide
UPDATE public.support_pages p SET content_en = $en$ Customer Guide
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
  → Confirm the match → Service completed → Write a review$en$
FROM public.support_categories c
WHERE p.category_id = c.id AND c.slug = 'customer' AND p.slug = 'guide';

-- customer/trust
UPDATE public.support_pages p SET content_en = $en$<p>Every Pro goes through an identity verification process.</p>$en$
FROM public.support_categories c
WHERE p.category_id = c.id AND c.slug = 'customer' AND p.slug = 'trust';

-- customer/refund
UPDATE public.support_pages p SET content_en = $en$📋 HiddenPro Payment & Refund Policy
Last Updated: March 31, 2026
Effective Date: April 1, 2026
Governing Law: Consumer Act (RA 7394), E-Commerce Act (RA 8792), Anti-Money Laundering Act (RA 9160), BSP Regulations, and DTI Guidelines of the Republic of the Philippines

Chapter 1 General Provisions
Article 1 (Purpose)
The purpose of this Payment and Refund Policy (the "Policy") is to clearly set forth all matters concerning the top-up, use, refund and withdrawal of Credits and related transactions on "HiddenPro" (the "Platform"), the online service brokerage platform operated by HiddenPro Online Services (the "Company").
This Policy applies together with the Company's Terms of Service and Privacy Policy.
Article 2 (Definitions)
The terms used in this Policy are defined as follows:
TermDefinitionCreditsA closed-loop digital utility consumed on the HiddenPro Platform to use services (such as sending quotes)Paid Credits (Real Cash)Credits that a member has topped up directly through a payment method such as GCash or MayaFree Credits (Bonus Credits)Credits granted free of charge by the Company through sign-up bonuses, the referral program, events, etc.Top-upThe act of purchasing Credits through a payment method and adding them to an accountAvailable CreditsThe balance of Credits available for use in a member's accountCredit HistoryThe record of all Credits transactions, including top-ups, use and refundsWithdrawalThe act of converting Paid Credits back to cash (Pros only)RefundThe act of returning a top-up amount to the original payment method for exceptional reasons such as a payment errorCredit RestorationThe act of returning to an account Credits that were incorrectly deducted due to a system errorQuoteA service proposal that a Pro makes in response to a Customer's requestReadThe act of a Customer viewing a Pro's quote (is_read=true)
Article 3 (Legal Nature of Credits)
⚠️ Important Notice

Credits are a digital license consumed to use services on the HiddenPro Platform, and have no monetary value or exchangeability as legal tender in any form.
Credits are none of the following:

E-money under the regulations of the Bangko Sentral ng Pilipinas (BSP)
Legal tender (fiat currency) or a substitute for it
A financial deposit
An investment product, security or virtual asset
A prepaid card or gift certificate


Credits can never be:

Exchanged for cash or directly withdrawn (except for withdrawal of Paid Credits by Pros)
Assigned, transferred, sold or gifted to another person
Exchanged for legal tender or other digital assets
Used outside the Platform
Used to earn interest or profit


Members clearly understand and agree that Credits are a consumable digital right to use services.


Chapter 2 Payment & Top-up
Article 4 (Payment Methods)

The Company provides the Credits top-up service through the following electronic payment methods:

Payment MethodTypeFeaturesGCashMobile walletThe most widely used e-wallet in the PhilippinesMaya (PayMaya)Mobile walletCan be linked to a credit/debit cardCredit/Debit CardCard paymentVisa, Mastercard (through a payment gateway)Online BankingBank transferSupports major Philippine banks

Payment methods may be added, changed or discontinued according to the Company's policy, and any change will be announced in advance on the Platform.
The terms of use, limits and fees of each payment method are governed by the policy of the relevant payment service provider.

Article 5 (Top-up Process)

Top-up process:

Step 1: Access the "Top-up Credits" menu on the Platform
Step 2: Select or directly enter the top-up amount
Step 3: Select a payment method
Step 4: Enter the payment information and approve the payment
Step 5: Credits are reflected immediately after payment is completed


Top-up amounts:

Minimum top-up amount: ₱100
Maximum top-up amount: ₱50,000 (per transaction)
Maximum daily top-up limit: ₱100,000
Maximum monthly top-up limit: ₱500,000


Top-up unit: The top-up amount and Credits apply at a 1:1 ratio. (₱100 = 100 Credits)
The above limits apply in order to comply with anti-money laundering (AML) regulations and may be changed according to Company policy.

Article 6 (Completion of Payment and Reflection of Credits)

Immediate reflection: When payment is successfully completed, Credits are reflected immediately in the member's account.
Delayed reflection: Reflection of Credits may be delayed in the following cases:

Processing delay at the payment gateway
Approval delay by a bank or financial institution
System maintenance or outage
Review due to detection of an abnormal transaction


Handling of delayed reflection:

If Credits are not reflected within 30 minutes after payment is completed, contact Customer Support
The Company will process it manually after checking proof of payment (receipt, transaction history, etc.)


Transaction confirmation: All top-up records can be viewed in "Credit History".

Article 7 (Payment Failure and Errors)

Reasons for payment failure:

Insufficient balance
Card limit exceeded
Incorrect payment information
Expired payment method
Rejection by the financial institution
Network error


If payment fails: If payment fails, Credits will not be reflected, and the member will be informed of the reason for the failure.
Duplicate payment: If the same transaction is paid twice due to a system error, it will be handled in accordance with Article 12 (Handling of System Errors).


Chapter 3 Use of Credits
Article 8 (How Credits Are Used)

Where used: Credits are used by Pro members when sending quotes.
When deducted: Credits are deducted immediately when the send quote button is clicked. Escrow or post-settlement methods do not apply.
Deduction order: When Credits are used, they are deducted in the following order:

1st priority: Free Credits (Bonus Credits) - always deducted first
2nd priority: Paid Credits (Real Cash) - deducted after Free Credits are used up


Cost of sending a quote: The Credits deducted when one quote is sent are announced separately on the Platform, and the current standard is as follows:

Basic quote sending: 400 Credits
(The cost may change depending on the service category and policy)


Insufficient balance: If Available Credits are less than the cost of sending a quote, the quote cannot be sent.

Article 9 (Restrictions on Use of Credits)

Limit on the number of quotes per request: No more than 5 quotes can be sent on a single request. Once 5 is reached, sending of additional quotes is blocked.
Minimum balance verification: Before a quote is sent, the system automatically verifies the Credits balance.
Concurrency control: When multiple Pros send quotes on the same request at the same time, accurate deduction is ensured through row locking (FOR UPDATE) at the database level.


Chapter 4 Refund Policy
Article 10 (Final Sale and No-Refund Principle)
A. Final Sale Policy

All Credits top-up transactions are final and non-refundable.
In accordance with the guidelines of the Philippine Department of Trade and Industry (DTI), HiddenPro operates a strict No Refund and No Cash-out policy.

B. Reasons Not Eligible for a Refund
No refund, partial refund or cash equivalent will ever be provided for the following reasons:
No.Reason Not Eligible for RefundDetails1Change of mindThe member changes their mind after a successful top-up2Unused CreditsUnused Available Credits remaining in the account3Dissatisfaction with serviceDissatisfaction with the interaction with, or results from, a third party (Pro/Customer) after Credits were used4Failure to matchNot matched with the desired Pro/Customer5Price changeThe top-up price or usage cost changed after Credits were topped up6Non-use of serviceThe member decides not to use the Platform's services7Account deletionRemaining Credits upon voluntary account deletion8Account suspension/deletionRemaining Credits when the account is sanctioned for violating the terms9Bonus CreditsBonus Credits granted free of charge can under no circumstances be converted to cash10Expiration of validity periodForfeiture of Bonus Credits due to expiration of their validity period
Article 11 (Refund Rules for Credits Related to Quotes)
A. Principle of No Refund After a Quote Is Read

If a Customer has read a quote (is_read=true), the Credits used for that quote will not be refunded to the Pro.
The Credits for a quote that has been read are attributed to Platform revenue.
This principle applies for the following reasons:

Service is deemed to have been provided at the point the Pro's quote information is delivered to the Customer
Value is provided to the Customer merely by reading the quote
To prevent abuse arising from information asymmetry



B. Automatic Refund Conditions (Unread Quotes)
Credits are automatically refunded only if all of the following conditions are met:
ConditionDetailsUnread statusThe Customer has not read the quote (is_read=false)Request endedThe request has ended by being canceled, expiring, or another Pro being chosen
C. Automatic Refund Scenarios
ScenarioQuote StatusRefundRefund SubjectCustomer cancels the requestUnread✅ RefundCredits for that quoteRequest expires after 48 hoursUnread✅ RefundCredits for that quoteCustomer chooses another ProUnread✅ RefundCredits for the quotes not chosenCustomer cancels after reading the quoteRead❌ Non-refundable-Request expires after the Customer read the quoteRead❌ Non-refundable-Customer chooses another Pro after reading the quoteRead❌ Non-refundable-
D. Refund Processing Method

In an automatic refund, Credits are restored to the type from which they were originally deducted:

Amount deducted as Paid Credits → restored as Paid Credits (current_cash)
Amount deducted as Free Credits → restored as Free Credits (bonus_cash)


Refunds are processed automatically by the system, and no separate application is required.
All refund records are recorded in "Credit History".

Article 12 (Handling of System Errors and Exceptions)
A. Principle of Exception Handling
In accordance with the guidelines of the Philippine Department of Trade and Industry (DTI), exceptional refunds/restorations are strictly limited to verifiable technical errors directly caused by the Platform.
B. Errors Eligible for Exception Handling
No.Error TypeHandling Method1Quote sending fails after Credits are deductedCredit Restoration2Duplicate payment through the payment gatewayVoid of the duplicate payment or additional grant of Credits3Incorrect deduction due to a system outageCredit Restoration4Credits not reflected after payment is completedManual grant of Credits
C. Scope of the Company's Responsibility
For verified system errors such as those above, the Company's sole and exclusive responsibility is limited to the following:

Credit Restoration

Directly restoring incorrectly deducted Credits to the member's Available Credits
Restored Credits follow their original type (Paid/Free)


Payment Void

Only where none of the Credits from the relevant transaction have been used
The transaction is voided through the payment gateway to the original payment method
Void processing period: 3-14 business days depending on the payment method



D. Prohibition of Direct Cash Refunds
⚠️ Important: Direct cash refunds or bank transfers are strictly prohibited under any circumstances.
This is for the following reasons:

Compliance with anti-money laundering (AML) regulations
Compliance with financial regulations
Compliance with tax regulations
Maintaining Platform integrity

Article 13 (Procedure for Requesting a Refund/Restoration)
A. How to Apply
If you need Credit Restoration or a payment void due to a system error:
StepDetailsStep 1Apply through "Customer Support > 1:1 Inquiry" on the Platform or by email (support@hiddenpro.ph)Step 2Submit the following information: member ID, transaction date and time, transaction amount, description of the error, and supporting documents (screenshots, payment receipt, etc.)Step 3The Company reviews and verifies (3-5 business days)Step 4Once verified, Credit Restoration or payment void is processedStep 5The result is notified by email/app push
B. Application Deadline

You must apply within 30 days of the date the error occurred.
After 30 days, checking system logs may be limited and processing may not be possible.

C. Required Supporting Documents
Error TypeRequired Supporting DocumentsDuplicate payment2 payment receipts, bank/wallet transaction historyCredits not reflectedPayment completion receipt, payment method transaction historyIncorrect deductionScreenshot at the time the error occurred, Credit History captureQuote sending failureScreenshot of the error message, information on the relevant request
D. Prohibition of False Applications

False or exaggerated refund/restoration applications are strictly prohibited.
If a false application is confirmed:

The request will be rejected
The account will receive a warning or be suspended
Civil and criminal legal action may be taken




Chapter 5 Withdrawal Policy (Pros Only)
Article 14 (Withdrawal Eligibility and Scope)

Eligibility for withdrawal: Only Pro members may apply for a withdrawal.
Withdrawable Credits: Only Paid Credits (Real Cash) can be withdrawn.
Non-withdrawable Credits:

Free Credits (Bonus Credits) can under no circumstances be withdrawn.
Bonus Credits are treated as a marketing expense and cannot be converted to cash.



Article 15 (Withdrawal Conditions)
ConditionDetailsMinimum withdrawal amount₱500Maximum withdrawal amount₱50,000 (per transaction)Daily withdrawal limit₱100,000Monthly withdrawal limit₱500,000Withdrawal feeFree (prior notice will be given of any change)Withdrawal hoursApplications accepted 24 hours a day, processing during business hours
Article 16 (7-Day Hold Policy - AML Compliance)
A. Overview of the Hold Policy

A withdrawal application for a top-up can be made only after 7 days have passed since the most recent top-up date.
This is a mandatory measure to comply with the Philippine Anti-Money Laundering Act (RA 9160).

B. Purpose of the Hold Policy

Preventing money laundering
Preventing credit card fraud
Preventing fraudulent top-ups through stolen cards/accounts
Responding to payment disputes (chargebacks)

C. Hold Statuses
StatusDescriptionHELDWithdrawal not possible because 7 days have not passed. The approve/reject buttons are disabledPENDINGAwaiting administrator review after 7 days have passed
Article 17 (Withdrawal Application Procedure)
StepDetailsHandled ByStep 1Apply for withdrawal on the Wallet pageProStep 2Enter the withdrawal amount and receiving account informationProStep 3Automatic verification of the 7-day holdSystemStep 4Administrator review and name verificationAdministratorStep 5Approval or rejectionAdministratorStep 6If approved, funds are sent to the GCash/Maya accountSystem/Administrator
Article 18 (Withdrawal Account and Name Verification)
A. Withdrawal Account Requirements
ItemRequirementAccount typeGCash, Maya accountName requirementThe account must be in the member's own nameNumber formatPhilippine mobile number format (09XX-XXX-XXXX)
B. Name Verification Procedure

Before approving a withdrawal, the administrator must confirm that the account holder's name matches the member's name.
If the names do not match:

The withdrawal application is rejected immediately
The reason for rejection is notified: "Account name mismatch"
Repeated attempts will make the account subject to review



C. Reasons for Prohibiting Withdrawals to a Name That Does Not Match

Compliance with anti-money laundering (AML) regulations
Preventing tax evasion through withdrawals in a third party's name
Protecting stolen/hacked accounts

Article 19 (Reasons for Rejecting a Withdrawal)
A withdrawal application may be rejected in the following cases:
ReasonDescriptionName mismatchThe name on the withdrawal account differs from the member's name7 days not passedSeven days have not passed since the most recent top-up dateInsufficient balanceThe Paid Credits balance is less than the requested amountAccount irregularityThe account is under review on suspicion of abuse or misconductIncorrect informationThe withdrawal account information is incorrectLimit exceededThe daily/monthly withdrawal limit has been exceededDuplicate applicationA duplicate application was made while a previous withdrawal application was still being processed
Article 20 (Withdrawal Processing Time)
StageTime RequiredWithdrawal application receivedImmediateAdministrator review1-2 business daysTransfer processing after approval1-3 business daysTotal time required2-5 business days
※ Business days: Monday to Friday (excluding Philippine public holidays)

Chapter 6 Special Provisions on Bonus Credits
Article 21 (Granting of Bonus Credits)

Reasons for granting:

Signup Bonus
Referral Reward
Events and promotions
Customer compensation (for customer service reasons)
Manual grant by an administrator


Amount granted: According to the policy of each program/event
Grant records: All grants of Bonus Credits are recorded in the cash_ledger.

Article 22 (Validity Period of Bonus Credits)

Default validity period: 30 days from the date of grant
Setting the validity period: May vary according to the platform_settings.bonus_expiry_days value
Expiration processing:

Runs automatically every day at midnight (00:00 PST)
Expired Bonus Credits are automatically forfeited
Forfeiture records are recorded in the cash_ledger under the ADMIN_BONUS_REFUND type


Expiration notice: Notice is given by app push/email 7 days, 3 days and 1 day before expiration

Article 23 (Restrictions on Bonus Credits)
RestrictionDescriptionNo withdrawalCannot be withdrawn as cash under any circumstancesNo transferCannot be transferred to another memberNo refundNo cash refundValidity periodAutomatically forfeited upon expiration, cannot be restoredUse orderAlways deducted before Paid Credits

Chapter 7 Dispute Resolution
Article 24 (Customer Support)

Contact channels:

In-Platform 1:1 inquiry
Email: support@hiddenpro.ph
Business hours: Mon-Fri 09:00-18:00 (PST)


Response times:

General inquiries: Within 24 hours on a business-day basis
Payment/refund-related: Within 48 hours on a business-day basis
Urgent inquiries: Within 4 hours on a business-day basis



Article 25 (Dispute Resolution Procedure)

Step 1 - Internal resolution: Discussion through Customer Support
Step 2 - Administrator review: Escalation to an administrator if not resolved in Step 1
Step 3 - External agency:

File a complaint with the Philippine Department of Trade and Industry (DTI)
Website: https://www.dti.gov.ph
Hotline: 1-DTI (1-384)


Step 4 - Legal proceedings: The Philippine courts having jurisdiction over the Company's location

Article 26 (Governing Law and Jurisdiction)

This Policy shall be interpreted in accordance with the laws of the Republic of the Philippines.
Disputes relating to this Policy shall be subject to the exclusive jurisdiction of the Philippine courts having jurisdiction over the Company's location.


Chapter 8 Policy Changes
Article 27 (Policy Changes)

The Company may change this Policy in the following cases:

Changes in relevant laws and regulations
Changes in the guidelines of a regulatory authority
Changes in payment service policies
Changes in service policies


Any change will be announced on the Platform at least 7 days before its effective date. However, for a change that is unfavorable to members, it will be announced at least 30 days in advance.
If a member continues to use the service after the effective date of the changed Policy, the member is deemed to have agreed to the changed Policy.


Supplementary Provisions
Article 1 (Effective Date)
This Policy takes effect on April 1, 2026.
Article 2 (Transitional Measures)
This Policy also applies to Credits topped up before this Policy took effect and to transactions in progress.

📊 Policy Summary Tables
Credits Top-up Summary
ItemDetailsPayment methodsGCash, Maya, credit/debit card, online bankingMinimum top-up₱100Maximum top-up (per transaction)₱50,000Top-up rate1:1 (₱100 = 100 Credits)When reflectedImmediately
Refund Policy Summary
SituationRefund AvailableHandling MethodChange of mind❌-Unused Credits❌-Unread quote (when the request ends)✅Automatic Credit RestorationRead quote❌-System error (if verified)✅Credit Restoration or payment voidDuplicate payment (if verified)✅Payment void or additional grant of Credits
Withdrawal Policy Summary (Pros Only)
ItemDetailsWithdrawable CreditsPaid Credits only (Bonus Credits excluded)Minimum withdrawal₱5007-day holdAt least 7 days must have passed since the top-upName verificationOnly an account in your own name is allowedProcessing time2-5 business days
Bonus Credits Summary
ItemDetailsValidity period30 days from the date of grantDeduction orderBefore Paid CreditsWithdrawable❌ Never possibleUpon expirationAutomatically forfeited (cannot be restored)

✅ Legal Compliance Checklist
Law/RegulationCompliance ItemIncludedConsumer Act (RA 7394)Protection of consumer rights, refund policy stated✅E-Commerce Act (RA 8792)Retention of electronic transaction records, electronic receipts✅Anti-Money Laundering Act (RA 9160)7-day hold, name verification, transaction limits✅BSP RegulationsStates that Credits are not e-money✅DTI GuidelinesClarified refund policy, system error exception handling✅Data Privacy Act (RA 10173)Protection of transaction records✅

HiddenPro Online Services
Customer Support: support@hiddenpro.ph
Website: www.hiddenpro.ph$en$
FROM public.support_categories c
WHERE p.category_id = c.id AND c.slug = 'customer' AND p.slug = 'refund';

-- pro/guide
UPDATE public.support_pages p SET content_en = $en$# HiddenPro Pro Usage Guide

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

*If you have any questions, contact us anytime at `/support/inquiry`.*$en$
FROM public.support_categories c
WHERE p.category_id = c.id AND c.slug = 'pro' AND p.slug = 'guide';

-- pro/verification
UPDATE public.support_pages p SET content_en = $en$<p>Identity verification increases the credibility of your profile.</p>$en$
FROM public.support_categories c
WHERE p.category_id = c.id AND c.slug = 'pro' AND p.slug = 'verification';

-- faq/general
UPDATE public.support_pages p SET content_en = $en$📋 HiddenPro Frequently Asked Questions (FAQ)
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
ChannelContactIn-app inquirySettings > Customer Support > 1:1 InquiryEmailsupport@hiddenpro.phOperating hoursMon-Fri 09:00-18:00 (PST)$en$
FROM public.support_categories c
WHERE p.category_id = c.id AND c.slug = 'faq' AND p.slug = 'general';

-- 약관 영어 제목·본문

-- TERMS v1.0
UPDATE public.legal_documents SET title_en = 'HiddenPro Terms of Service', content_en = $en$📋 HiddenPro Terms of Service
Last Updated: March 31, 2026
Effective Date: April 1, 2026
Governing Law: Laws of the Republic of the Philippines

Chapter 1 General Provisions
Article 1 (Purpose)
These Terms of Service (hereinafter "these Terms") set forth the rights, obligations and responsibilities between HiddenPro Online Services (hereinafter the "Company") and Members in connection with the use of "HiddenPro" (hereinafter the "Platform"), the online service brokerage platform operated by the Company.
By registering as a Member of the Platform or using the services, you are deemed to have agreed to all provisions of these Terms.
Article 2 (Definitions)
The terms used in these Terms are defined as follows:

"Platform": means the online service brokerage website and mobile application operated by the Company.
"Member": means a person who has agreed to these Terms and completed membership registration.
"Customer": means a Member who requests services through the Platform.
"Pro": means a Member who provides professional services through the Platform.
"Brokerage Service": means the online matching service by which the Company connects Customers and Pros.
"Credits": means a digital utility consumed within the HiddenPro Platform for the use of services. Credits do not constitute electronic money, legal tender or financial deposits under the regulations of the Bangko Sentral ng Pilipinas (BSP), and have no external monetary value or exchangeability of any kind.
"Bonus Credits": means Credits granted free of charge by the Company for marketing purposes, such as sign-up bonuses, referral programs and events.
"Quote": means a service proposal presented by a Pro in response to a Customer's request.
"Matching": means the formation of a service contract by a Customer accepting a specific Pro's Quote.

Article 3 (Nature of the Service and Scope of Responsibility)

HiddenPro is an online brokerage platform that connects Pros and Customers. The Company is not a direct provider of services, and the actual service contract is concluded directly between the Customer and the Pro.
As the Company is not a party to the contract, it does not, in principle, bear responsibility for the following:

The quality, suitability and timeliness of the services provided by the Pro
The results of the performance of the services and any damages arising therefrom
Disputes between the Customer and the Pro
Disputes relating to payment of the service fee


However, the Company will faithfully perform its management obligations to the extent required by the Consumer Act of the Philippines (RA 7394), the E-Commerce Act (RA 8792) and related laws and regulations.
Where there is willful misconduct or gross negligence on the part of the Company, the Company shall bear responsibility in accordance with applicable laws and regulations.


Chapter 2 Membership Registration and Accounts
Article 4 (Membership Registration)

A person wishing to register as a Member must agree to these Terms and provide the required information in accordance with the procedures set by the Company.
Members must provide accurate and up-to-date information upon registration, and must promptly correct such information when it changes.
In any of the following cases, membership registration may be refused, or the account may be suspended or deleted afterwards:

Where false information was provided
Where another person's information was used without authorization
Where the person previously lost membership due to a violation of these Terms
Where the Company otherwise determines that approval of membership registration is inappropriate


A person under the age of 18 may not register as a Member or use the services without the consent of a legal guardian. This is in accordance with the provisions on contracts of minors under the Civil Code of the Philippines.

Article 5 (Identity Verification and Account Security)

SMS OTP Identity Verification: To complete membership registration, SMS OTP verification via a mobile phone number must be completed. This is a mandatory procedure to prevent the creation of duplicate accounts and to ensure the reliability of the service.
Duplicate accounts may not be created with the same phone number.
Members are responsible for the management and security of their account information (email, password, etc.).
If a Member becomes aware that their account has been used without authorization, they must notify the Company immediately.
The Company is not liable for the theft or unauthorized use of an account caused by reasons attributable to the Member.


Chapter 3 Credits and Payment
Article 6 (Legal Nature of Credits)

Credits are a closed-loop digital utility consumed within the HiddenPro Platform for the use of services (e.g., sending Quotes).
Credits do not constitute any of the following:

Electronic money (e-money) under the regulations of the Bangko Sentral ng Pilipinas (BSP)
Legal tender (fiat currency)
A financial deposit
An investment product or security


Credits have no external monetary value, and the following acts are strictly impossible:

Conversion to cash or withdrawal
Assignment, transfer or sale to another person
Exchange for legal tender
Use outside the Platform


Members clearly understand and agree that Credits are not virtual assets, cryptocurrency or a means of investment.

Article 7 (Credit Top-up - Top-up Credits)

Pro Members may top up Credits (Top-up) through electronic payment methods designated by the Company (GCash, Maya, etc.).
The minimum/maximum top-up amounts, fees, etc. will be separately announced on the Platform.
Topped-up Credits are reflected in the Member's account immediately, and the Member can check their balance under "Available Credits".
Top-up history can be checked under "Credit History".

Article 8 (Use of Credits - Use Credits)

Pros use Credits when sending a Quote in response to a Customer's quote request.
Credits are deducted immediately upon sending a Quote. Escrow or post-settlement methods do not apply.
The number of Credits required to send a Quote will be separately announced on the Platform, and the Company may change it within a reasonable range.
A Member cannot send a Quote if their Available Credits are insufficient.

Article 9 (Bonus Credits)

The Company may grant Bonus Credits for marketing purposes in the following cases:

New sign-up bonus
Referral Program rewards
Events and promotions


Characteristics of Bonus Credits:

They have a validity period and automatically expire upon the end of that period (30 days by default, subject to change)
They are deducted before regular Credits
Cash withdrawal is strictly impossible
Assignment or transfer is impossible


Credit rewards for participation in the Referral Program may apply when using the services, and agreement to these Terms includes agreement thereto.

Article 10 (Refund Policy - Refund Policy)
A. Final Sale and Non-Refundable Policy

All Credit top-up (Top-up) transactions are final and non-refundable. HiddenPro operates a strict no-refund and no-cash-withdrawal policy.
No refund, partial refund or cash equivalent will be provided for the following reasons:

Mere change of mind after a successful top-up
Unused Available Credits remaining in the account
Dissatisfaction with interactions with, or results from, third parties after Credits have been used



B. No Refund After a Quote Is Viewed

Where a Customer has viewed a Quote (is_read=true), the Credits used for that Quote will not be refunded to the Pro. These are attributed to Platform revenue.
Credits are automatically refunded only in the following cases:

Where the request is cancelled while the Customer has not viewed the Quote
Where the request expires after 48 hours while the Customer has not viewed the Quote
Where the Customer selects another Pro and the Quote remains unviewed



C. System Errors and Anomalies (System Errors and Anomalies)

In accordance with the guidelines of the Department of Trade and Industry (DTI) of the Philippines, exceptions are strictly limited to verifiable technical errors caused directly by the Platform:

Where Credits were deducted but sending of the Quote failed
Duplicate payment errors in the payment gateway


In the verified cases above, the Company's sole and exclusive liability is limited to the following:

Credit Restoration: Directly restoring the deducted Credits to the Member's Available Credits
Payment Void (Void): Where none of the Credits of the relevant transaction have been used, cancelling the transaction to the original payment method through the payment gateway


Direct cash refunds or bank transfers are strictly prohibited under any circumstances. This is a measure for anti-money laundering and compliance with financial regulations.

Article 11 (Withdrawal Policy - Withdrawal Policy)

Pros may apply for withdrawal only for paid Credits (Real Cash) that they have topped up.
Bonus Credits are strictly impossible to withdraw. Bonus Credits are treated as marketing expenses.
Conditions for applying for withdrawal:

7 days must have elapsed since the most recent top-up date before a withdrawal can be requested (anti-money laundering hold policy)
The minimum withdrawable amount will be separately announced on the Platform


Withdrawal procedure:

Pro applies for withdrawal → 7-day hold verification → administrator name verification → approval/rejection
Upon approval, the funds are transferred to the designated GCash/Maya account


The Company may reject a withdrawal application in the following cases:

Where the account holder's name does not match the name of the registrant
Where abuse or fraudulent conduct is suspected
Where a violation of anti-money laundering (AML) regulations is suspected




Chapter 4 Special Provisions for Pros
Article 12 (Qualifications and Obligations of Pros)

Pros bear the following obligations:

To be qualified to lawfully provide the services they offer
To obtain and maintain, at their own responsibility, the necessary licenses, permits and registrations
To provide accurate and sincere Quotes
To faithfully fulfill their promises to Customers


Any problems arising from a Pro's violation of related laws (such as the Philippine professional regulation laws) are the sole responsibility of the Pro.
The number of 'services offered (categories)' that a Pro can register on the Platform is limited to a maximum of 5.

Article 13 (Sending Quotes and Matching)

The number of Pros who can send a Quote to a single request is limited to a maximum of 5.
Credits are deducted immediately upon sending a Quote, and this cannot be reversed.
If the Customer does not select any Pro within 48 hours, the request automatically expires, and the Credits for unviewed Quotes are refunded.
When the Customer selects (matches) a specific Pro, the Credits for the unviewed Quotes of the Pros who were not selected are refunded.

Article 14 (Retention of Transaction History)

For service quality maintenance and personal information protection, the Company may limit the viewing period for closed transaction history.
The original data is retained on the Company's servers for the period prescribed by applicable laws and regulations.
Pros are responsible for backing up the transaction history they need themselves within the retention period.


Chapter 5 Special Provisions for Customers
Article 15 (Quote Requests)

Customers prepare quote requests in accordance with the form provided on the Platform.
Customers must provide accurate and detailed information so that Pros can prepare an appropriate Quote.
Where a Customer abuses quote requests for an improper purpose (false requests, repeated cancellations, information-gathering purposes, etc.), use of the services may be restricted or a warning may be issued to the account.

Article 16 (Writing Reviews)

Customers may write reviews only for transactions in which Matching has been confirmed.
Reviews can be written in one direction only (Customer → Pro).
False, defamatory or libelous reviews may be deleted or blinded.


Chapter 6 Prohibited Acts and Sanctions
Article 17 (Prohibited Acts)
Members must not engage in any of the following acts:

Relating to false information

Registering false personal information
Using another person's information without authorization
Creating false Quotes or false requests


Illegal acts

Providing or requesting illegal services
Money laundering, fraud, deception
Acts in violation of Philippine laws and regulations


Abuse of the Platform

Inducing illegal transactions outside the Platform
Hacking the system, unauthorized collection of data
Repeatedly sending spam Quotes or requests
Misuse or abuse of Credits


Infringement of the rights of others

Infringement of intellectual property rights
Defamation, libel
Unauthorized collection or leakage of personal information


Referral Program abuse

Self-referral
Receiving duplicate rewards through false accounts
Signing up solely for the purpose of referral rewards



Article 18 (Sanctions)

If a Member violates these Terms, the Company may take the following measures:

Issuing a warning
Restricting use of the services for a certain period
Account suspension (Suspension)
Permanent account deletion (Termination)
Civil and criminal legal action


In urgent cases, measures may be taken without prior notice, with notice given afterwards.
Credits remaining in the account due to a sanction will not be refunded.


Chapter 7 Protection of Personal Information
Article 19 (Protection of Personal Information)

The Company complies with the Data Privacy Act of 2012 (RA 10173) of the Philippines and its implementing rules and regulations.
The Company registers its Data Processing System with the National Privacy Commission (NPC) and designates a Data Protection Officer (DPO).
Details regarding the collection, use, retention, provision to third parties and destruction of personal information are governed by the separate **Privacy Policy**.
Members have the following rights with respect to their personal information:

Right to Access
Right to Rectification
Right to Erasure
Right to Object
Right to Data Portability




Chapter 8 Limitation of Liability
Article 20 (Limitation of the Company's Liability)

The Company is not liable for the following:

Disputes between Pros and Customers
Damages arising during the performance of services
Damages caused by reasons attributable to the Member
Errors or failures of third-party payment gateways


The Company is not liable for the following force majeure events:

Natural disasters, war, terrorism, riots
Government orders or changes in laws and regulations
System failures, communication errors, hacking
Power outages, server failures


However, where there is willful misconduct or gross negligence on the part of the Company, the Company shall bear responsibility in accordance with applicable laws and regulations.
The Company's liability for damages shall in no event exceed the amount of Credits top-ups paid by the relevant Member.


Chapter 9 Intellectual Property Rights
Article 21 (Intellectual Property Rights)

Intellectual property rights in the design, logo, software, content, database, etc. of the Platform belong to the Company.
Members may not copy, distribute, modify, create derivative works from, or reverse engineer the same without the Company's prior written consent.
With respect to content uploaded by a Member to the Platform, the Member retains the rights, but is deemed to have granted the Company a license to use such content to the extent necessary for operating the Platform.


Chapter 10 Dispute Resolution
Article 22 (Governing Law and Jurisdiction)

These Terms shall be interpreted in accordance with the laws of the Republic of the Philippines.
If a dispute arises in connection with these Terms, the parties shall first endeavor to resolve it through good-faith consultation.
If consultation fails, the Philippine courts having jurisdiction over the Company's location shall have exclusive jurisdiction.
In the case of consumer-related disputes, a complaint may be filed with the Department of Trade and Industry (DTI) of the Philippines or the National Privacy Commission (NPC).


Chapter 11 Amendment of These Terms
Article 23 (Amendment of These Terms)

The Company may amend these Terms in the following cases:

Changes in related laws and regulations
Changes in service policy
Introduction of new services
Other reasonable grounds


Amended Terms will be announced on the Platform at least 7 days before the effective date. However, for amendments that are unfavorable to Members, notice will be given at least 30 days in advance, together with individual notification by email or app push.
If a Member continues to use the services after the effective date of the amended Terms, the Member is deemed to have agreed to the amended Terms.
If a Member does not agree to the amended Terms, the Member may stop using the services and withdraw their membership.


Chapter 12 Miscellaneous
Article 24 (Withdrawal of Membership)

Members may apply to withdraw their membership through the Platform at any time.
Credits remaining in the account upon withdrawal will not be refunded.
If there are transactions in progress, the withdrawal will be processed after those transactions are completed.
Even after withdrawal, necessary information is retained for the period required by applicable laws and regulations.

Article 25 (Notices)

When the Company gives notice to a Member, it does so through the email address registered by the Member, app push notifications or announcements within the Platform.
Notice to all Members may be substituted for individual notice by posting it in the Platform announcements for at least 7 days.

Article 26 (Severability)
If any provision of these Terms is determined by a court of competent jurisdiction to be invalid, illegal or unenforceable, that provision shall be adjusted or deleted to the minimum extent necessary, and the remaining provisions shall continue to be valid.

Supplementary Provisions
Article 1 (Effective Date)
These Terms are effective from April 1, 2026.
Article 2 (Transitional Measures)
These Terms also apply to Members who registered before these Terms took effect.

HiddenPro Online Services
Address: [Business address in the Philippines]
Email: support@hiddenpro.ph
Data Protection Officer: [DPO contact details]$en$
WHERE document_type = 'TERMS' AND version = 'v1.0';

-- PRIVACY v1.0
UPDATE public.legal_documents SET title_en = 'HiddenPro Privacy Policy', content_en = $en$📋 HiddenPro Privacy Policy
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
Authority to report directly to top management$en$
WHERE document_type = 'PRIVACY' AND version = 'v1.0';

COMMIT;

-- 확인: 영어 칸이 채워졌는지 (회사 소개만 content_en 비어 있어야 정상)
SELECT 'support_categories' AS tbl, slug, title, title_en, NULL::int AS en_len FROM public.support_categories
UNION ALL
SELECT 'support_pages', c.slug || '/' || p.slug, p.title, p.title_en, length(p.content_en)
FROM public.support_pages p JOIN public.support_categories c ON c.id = p.category_id
UNION ALL
SELECT 'legal_documents', document_type || ' ' || version, title, title_en, length(content_en) FROM public.legal_documents
ORDER BY 1, 2;
