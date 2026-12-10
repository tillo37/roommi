import type { Language, QuickReplyTemplateId } from "@/lib/domain/types";

/** Curated quick replies, pre-translated so they never need a model call. */
export const QUICK_REPLIES: Record<QuickReplyTemplateId, Record<Language, string>> = {
  repair_request: {
    en: "Hello, something in the room needs repair. When could you take a look?",
    ko: "안녕하세요, 방에 수리가 필요한 곳이 있어요. 언제 확인해 주실 수 있을까요?",
    uz: "Assalomu alaykum, xonada ta'mirlash kerak bo'lgan narsa bor. Qachon ko'rib bera olasiz?",
    ru: "Здравствуйте, в комнате кое-что нужно починить. Когда вы могли бы посмотреть?",
    zh: "您好，房间里有东西需要维修。您什么时候方便来看一下？",
    vi: "Xin chào, trong phòng có chỗ cần sửa. Khi nào anh/chị có thể xem giúp?",
    mn: "Сайн байна уу, өрөөнд засвар хэрэгтэй зүйл байна. Хэзээ үзэж өгөх боломжтой вэ?",
    ja: "こんにちは、部屋に修理が必要な箇所があります。いつ見ていただけますか？",
  },
  rent_date: {
    en: "Hi, could we confirm the monthly rent payment date and account?",
    ko: "안녕하세요, 월세 납부일과 계좌를 확인할 수 있을까요?",
    uz: "Salom, oylik ijara to'lov sanasi va hisob raqamini tasdiqlay olamizmi?",
    ru: "Здравствуйте, можем уточнить дату оплаты аренды и счёт?",
    zh: "您好，可以确认一下每月房租的付款日期和账户吗？",
    vi: "Xin chào, mình xác nhận lại ngày trả tiền thuê hằng tháng và số tài khoản được không?",
    mn: "Сайн байна уу, сарын түрээс төлөх өдөр болон дансаа баталгаажуулж болох уу?",
    ja: "こんにちは、毎月の家賃の支払日と口座を確認できますか？",
  },
  move_out_notice: {
    en: "Hello, I'd like to give notice that I plan to move out at the end of my lease. Could we schedule the move-out check?",
    ko: "안녕하세요, 계약 만료 시 퇴실할 예정임을 알려드립니다. 퇴실 점검 일정을 잡을 수 있을까요?",
    uz: "Assalomu alaykum, ijara muddati tugaganda ko'chib chiqmoqchiman. Ko'chib chiqish tekshiruvini rejalashtira olamizmi?",
    ru: "Здравствуйте, сообщаю, что планирую выехать по окончании договора. Можем назначить проверку при выезде?",
    zh: "您好，我想通知您，我计划在租约到期时搬出。可以安排退房检查吗？",
    vi: "Xin chào, tôi xin báo sẽ chuyển đi khi hết hợp đồng. Mình hẹn lịch kiểm tra trả phòng được không?",
    mn: "Сайн байна уу, гэрээ дуусахад нүүж гарахаар төлөвлөж байгаагаа мэдэгдье. Гарах үеийн шалгалтын цагийг товлож болох уу?",
    ja: "こんにちは、契約満了時に退去する予定です。退去点検の日程を決められますか？",
  },
  viewing_confirm: {
    en: "Thank you! I confirm the viewing time. See you then.",
    ko: "감사합니다! 방문 시간 확인했습니다. 그때 뵙겠습니다.",
    uz: "Rahmat! Ko'rish vaqtini tasdiqlayman. O'shanda ko'rishguncha.",
    ru: "Спасибо! Подтверждаю время просмотра. До встречи.",
    zh: "谢谢！我确认看房时间，到时见。",
    vi: "Cảm ơn! Tôi xác nhận giờ xem phòng. Hẹn gặp lúc đó.",
    mn: "Баярлалаа! Байр үзэх цагийг баталгаажуулж байна. Уулзъя.",
    ja: "ありがとうございます！内見の時間を確認しました。その時にお会いしましょう。",
  },
};
