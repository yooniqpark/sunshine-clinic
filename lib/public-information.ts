export type EventStatus = "ongoing" | "ended" | "upcoming" | "inquire" | "always" | "notice";

type PublicInformation = {
  title: string; description: string; informationLink: string; privacyLink: string;
  treatmentTitle: string; treatmentBody: string; correctionTitle: string; correctionBody: string;
  privacyTitle: string; privacyBody: string; phone: string; kakao: string; booking: string;
  correctionFromPrices: string;
  eventStatus: Record<EventStatus, string>;
  endedNotice: string; upcomingNotice: string; inquireNotice: string; alwaysNotice: string;
};

const COPY: Record<string, PublicInformation> = {
  ko: {
    title: "문의·정보 정정 안내", description: "진료 문의, 홈페이지 정보 정정과 개인정보 관련 문의 방법을 안내합니다.",
    informationLink: "정보 문의·정정", privacyLink: "개인정보 문의",
    treatmentTitle: "진료 문의", treatmentBody: "시술·예약·방문 전 확인이 필요한 내용은 병원 연락 채널로 문의해 주세요.",
    correctionTitle: "홈페이지 정보 정정", correctionBody: "홈페이지의 진료시간·연락처·진료 안내가 실제 안내와 다르거나 오탈자가 있다면, 해당 페이지 주소와 확인할 내용을 알려 주세요.",
    privacyTitle: "개인정보 관련 문의", privacyBody: "홈페이지 이용 또는 병원 연락 과정에서의 개인정보 관련 문의는 전화 또는 카카오톡으로 알려 주세요.",
    phone: "전화 문의", kakao: "카카오톡 문의", booking: "네이버 예약", correctionFromPrices: "수가 정보 문의·정정 요청",
    eventStatus: { ongoing: "진행 중", ended: "종료", upcoming: "예정", inquire: "기간 문의", always: "상시", notice: "진료 안내" },
    endedNotice: "종료된 행사 기록입니다. 표시된 기간의 혜택 적용은 종료되었습니다.",
    upcomingNotice: "예정된 행사입니다. 안내된 적용 기간을 확인해 주세요.",
    inquireNotice: "혜택 적용 기간은 병원에 문의해 주세요.", alwaysNotice: "상시 안내 항목입니다. 적용 조건은 병원에 문의해 주세요.",
  },
  en: {
    title: "Contact and Information Corrections", description: "How to contact the clinic about care, website information corrections, and personal information inquiries.",
    informationLink: "Information & corrections", privacyLink: "Privacy inquiries",
    treatmentTitle: "Care inquiries", treatmentBody: "Please contact the clinic about treatments, reservations, or anything you need to confirm before visiting.",
    correctionTitle: "Website information corrections", correctionBody: "If opening hours, contact details, or care information on this website differ from the clinic’s guidance, or contain a typo, please share the page address and what needs checking.",
    privacyTitle: "Personal information inquiries", privacyBody: "Please contact us by phone or KakaoTalk with questions about personal information in connection with using the website or contacting the clinic.",
    phone: "Call the clinic", kakao: "Contact on KakaoTalk", booking: "Book on Naver", correctionFromPrices: "Ask about fees or request a correction",
    eventStatus: { ongoing: "Current", ended: "Ended", upcoming: "Upcoming", inquire: "Ask about dates", always: "Ongoing offer", notice: "Clinic notice" },
    endedNotice: "This is an archived promotion. The benefits for the displayed period have ended.",
    upcomingNotice: "This promotion is upcoming. Please check the displayed validity period.",
    inquireNotice: "Please ask the clinic about the period when these benefits apply.", alwaysNotice: "This is an ongoing listing. Please ask the clinic about the applicable conditions.",
  },
  ja: {
    title: "お問い合わせ・情報訂正", description: "診療のご相談、ウェブサイトの情報訂正、個人情報に関するお問い合わせ方法をご案内します。",
    informationLink: "情報のお問い合わせ・訂正", privacyLink: "個人情報のお問い合わせ",
    treatmentTitle: "診療に関するお問い合わせ", treatmentBody: "施術・予約・ご来院前に確認したいことは、医院の連絡窓口へお問い合わせください。",
    correctionTitle: "ウェブサイトの情報訂正", correctionBody: "ウェブサイトの診療時間・連絡先・診療案内が実際の案内と異なる場合や誤字がある場合は、該当ページのアドレスと確認が必要な内容をお知らせください。",
    privacyTitle: "個人情報に関するお問い合わせ", privacyBody: "ウェブサイトの利用や医院へのご連絡に伴う個人情報については、電話またはカカオトークでお問い合わせください。",
    phone: "電話で問い合わせる", kakao: "カカオトークで問い合わせる", booking: "Naverで予約", correctionFromPrices: "料金の問い合わせ・訂正依頼",
    eventStatus: { ongoing: "開催中", ended: "終了", upcoming: "開催予定", inquire: "期間のお問い合わせ", always: "随時", notice: "診療のお知らせ" },
    endedNotice: "終了したイベントの記録です。表示された期間の特典は終了しています。",
    upcomingNotice: "開催予定のイベントです。案内された適用期間をご確認ください。",
    inquireNotice: "特典の適用期間は医院へお問い合わせください。", alwaysNotice: "随時ご案内している項目です。適用条件は医院へお問い合わせください。",
  },
  zh: {
    title: "联系与信息更正", description: "提供诊疗咨询、网站信息更正及个人信息相关问题的联系方式。",
    informationLink: "信息咨询与更正", privacyLink: "个人信息咨询",
    treatmentTitle: "诊疗咨询", treatmentBody: "有关治疗、预约或到院前需要确认的事项，请通过医院联系渠道咨询。",
    correctionTitle: "网站信息更正", correctionBody: "若网站的诊疗时间、联系方式或诊疗介绍与医院实际说明不一致，或存在错别字，请提供相关页面地址及需要核实的内容。",
    privacyTitle: "个人信息相关咨询", privacyBody: "有关使用网站或联系医院过程中的个人信息问题，请通过电话或KakaoTalk咨询。",
    phone: "电话咨询", kakao: "KakaoTalk咨询", booking: "Naver预约", correctionFromPrices: "费用咨询与信息更正",
    eventStatus: { ongoing: "进行中", ended: "已结束", upcoming: "即将开始", inquire: "咨询适用期间", always: "常设", notice: "诊疗通知" },
    endedNotice: "这是已结束活动的记录。所示期间的优惠已结束。",
    upcomingNotice: "此活动尚未开始，请确认所示适用期间。",
    inquireNotice: "请向医院咨询优惠的适用期间。", alwaysNotice: "此为常设项目，适用条件请向医院咨询。",
  },
};

export function getPublicInformation(locale: string): PublicInformation {
  if (!Object.hasOwn(COPY, locale)) throw new Error("Unsupported public information locale");
  return COPY[locale];
}
