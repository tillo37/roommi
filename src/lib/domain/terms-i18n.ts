import { TERMS, type TermKey } from "./terms";

/** Glossary names + explanations for the UI languages beyond English/Korean. */
type Entry = { name: string; explain: string };
type ExtraLocale = "zh" | "vi" | "ru" | "uz" | "mn";

const EXTRA: Record<ExtraLocale, Record<TermKey, Entry>> = {
  zh: {
    deposit: { name: "押金", explain: "入住前一次性支付的金额。退租时退还，但会扣除双方约定的损坏或欠费部分。押金越高，月租通常越低。" },
    monthlyRent: { name: "月租", explain: "每月支付的房租，通常在固定日期银行转账。不包括管理费（관리비）。" },
    jeonse: { name: "全租", explain: "韩国特有的租房方式：支付一笔很高的押金（常为房价的 50–80%），不付月租。若房东在该房产上负债很多则有风险（“깡통전세”）— 务必查看房产登记簿（등기부등본）并考虑押金保险。" },
    semiJeonse: { name: "半全租（반전세）", explain: "全租与月租的结合：押金很高（常为数千万韩元），月租较低。风险与全租相同 — 付押金前请查看房产登记簿。" },
    maintenanceFee: { name: "管理费", explain: "在房租之外每月支付的楼宇费用。请确认包含哪些项目 — 有时包含水费、网费或保洁，燃气和电费通常不含。" },
    oneRoom: { name: "单间", explain: "一个房间带小厨房和独立卫生间。是学生和单身上班族最常见的选择。" },
    twoRoom: { name: "两室", explain: "两个独立房间（通常是卧室 + 客厅），另有厨房和卫生间。" },
    officetel: { name: "公寓式办公楼", explain: "办公/住宅混合楼中的单间。通常较新，有安保和电梯，但管理费往往较高。" },
    shareHouse: { name: "合租房", explain: "在一套房子里有独立卧室，厨房、客厅有时还有卫生间是共用的。押金低，租期灵活。" },
    hasuk: { name: "寄宿（하숙）", explain: "在家庭或寄宿公寓中的独立房间，含餐（通常早晚两餐）和水电杂费。押金低、租期灵活，语言课程和一年级学生常选。" },
    semiBasement: { name: "半地下", explain: "部分低于街面的房屋。价格较低，但常潮湿、昏暗，夏季暴雨时有进水风险。" },
    pyeong: { name: "坪（面积单位）", explain: "韩国传统面积单位。1 坪 ≈ 3.3 m²。普通单间约 5–7 坪。" },
    arc: { name: "外国人登录证", explain: "留学生在韩居留 90 天以上需办理的居留卡。入境后 90 天内登记，每次搬家都要申报新地址。Roommi 上大多数房东在登录证办好前接受护照和录取通知书。" },
    confirmedDate: { name: "确定日期", explain: "在租赁合同上加盖的官方日期章（在居民中心或网上办理）。与전입신고一起，可在房屋被拍卖时保障你押金的优先受偿权。" },
    moveInReport: { name: "迁入申报", explain: "入住后 14 天内登记新地址。外国人通过变更外国人登录证上的地址来办理。这是保护押金的关键。" },
    brokerFee: { name: "中介费", explain: "房地产中介（부동산）收取的费用。在 Roommi 上直接向房东租房，无需中介费。" },
    guarantor: { name: "担保人", explain: "承诺在你无法支付时代为支付的人（通常是韩国人）。很多外国人找不到担保人 — 请找标有“无需担保人”的房源。" },
  },
  vi: {
    deposit: { name: "Tiền cọc", explain: "Khoản tiền trả trước khi vào ở. Bạn được hoàn lại khi chuyển đi, trừ các khoản đã thỏa thuận cho hư hỏng hoặc hóa đơn chưa trả. Cọc càng cao thì tiền thuê tháng thường càng thấp." },
    monthlyRent: { name: "Tiền thuê tháng", explain: "Tiền thuê trả hằng tháng, thường chuyển khoản vào một ngày cố định. Không bao gồm phí quản lý (관리비)." },
    jeonse: { name: "Jeonse (thuê cọc toàn phần)", explain: "Hình thức thuê đặc trưng của Hàn Quốc: bạn đặt một khoản cọc rất lớn (thường 50–80% giá trị căn nhà) và không trả tiền thuê tháng. Rủi ro nếu chủ nhà nợ nhiều trên căn nhà (\"깡통전세\") — luôn kiểm tra sổ đăng ký (등기부등본) và cân nhắc bảo hiểm tiền cọc." },
    semiJeonse: { name: "Bán jeonse (반전세)", explain: "Kết hợp jeonse và thuê tháng: tiền cọc lớn (thường hàng nghìn 만 won) với tiền thuê tháng thấp hơn. Rủi ro giống jeonse — hãy kiểm tra sổ đăng ký bất động sản trước khi trả cọc." },
    maintenanceFee: { name: "Phí quản lý", explain: "Phí tòa nhà trả hằng tháng ngoài tiền thuê. Hãy kiểm tra phí này gồm những gì — đôi khi gồm nước, internet hoặc dọn dẹp; gas và điện thường không gồm." },
    oneRoom: { name: "Phòng đơn", explain: "Một phòng có bếp nhỏ và phòng tắm riêng. Lựa chọn phổ biến nhất cho sinh viên và người đi làm độc thân." },
    twoRoom: { name: "Hai phòng", explain: "Hai phòng riêng biệt (thường là phòng ngủ + phòng khách) cùng bếp và phòng tắm." },
    officetel: { name: "Officetel", explain: "Căn studio trong tòa nhà kết hợp văn phòng và nhà ở. Thường mới hơn, có an ninh và thang máy, nhưng phí quản lý thường cao hơn." },
    shareHouse: { name: "Nhà ở ghép", explain: "Phòng ngủ riêng trong một căn nhà có bếp, phòng khách và đôi khi phòng tắm dùng chung. Cọc thấp, hợp đồng linh hoạt." },
    hasuk: { name: "Hasuk (nhà trọ có bữa ăn)", explain: "Phòng riêng trong nhà dân hoặc nhà trọ, có bữa ăn (thường bữa sáng và tối) và đã gồm điện nước. Cọc thấp, hợp đồng linh hoạt — phổ biến với sinh viên học tiếng và năm nhất." },
    semiBasement: { name: "Bán hầm", explain: "Căn hộ nằm một phần dưới mặt đường. Rẻ hơn nhưng thường ẩm, tối và có nguy cơ ngập khi mưa lớn mùa hè." },
    pyeong: { name: "Pyeong (đơn vị diện tích)", explain: "Đơn vị diện tích truyền thống của Hàn Quốc. 1 평 ≈ 3,3 m². Một phòng đơn thường rộng 5–7 평." },
    arc: { name: "Thẻ cư trú (ARC)", explain: "Thẻ cư trú cho sinh viên ở Hàn Quốc từ 90 ngày trở lên. Đăng ký trong vòng 90 ngày sau khi nhập cảnh và phải khai báo mỗi lần đổi địa chỉ. Đa số chủ nhà trên Roommi chấp nhận hộ chiếu và thư nhập học cho đến khi có thẻ." },
    confirmedDate: { name: "Dấu xác nhận ngày", explain: "Dấu ngày chính thức trên hợp đồng thuê (tại trung tâm hành chính phường hoặc trực tuyến). Cùng với 전입신고, nó bảo vệ quyền ưu tiên nhận lại tiền cọc nếu căn nhà bị bán đấu giá." },
    moveInReport: { name: "Đăng ký chuyển đến", explain: "Đăng ký địa chỉ mới trong vòng 14 ngày sau khi chuyển đến. Với người nước ngoài, việc này là thay đổi địa chỉ trên thẻ ARC. Đây là điều quan trọng để bảo vệ tiền cọc." },
    brokerFee: { name: "Phí môi giới", explain: "Phí mà văn phòng bất động sản (부동산) thu. Thuê trực tiếp từ chủ nhà trên Roommi nghĩa là không mất phí môi giới." },
    guarantor: { name: "Người bảo lãnh", explain: "Người (thường là người Hàn) cam kết trả thay nếu bạn không trả. Nhiều người nước ngoài không tìm được — hãy tìm tin ghi \"Không cần người bảo lãnh\"." },
  },
  ru: {
    deposit: { name: "Залог", explain: "Единовременная сумма, которую вы платите до заселения. При выезде её возвращают за вычетом согласованных удержаний за повреждения или неоплаченные счета. Чем больше залог, тем обычно ниже ежемесячная аренда." },
    monthlyRent: { name: "Ежемесячная аренда", explain: "Плата за каждый месяц, обычно банковским переводом в фиксированный день. Плата за обслуживание (관리비) в неё не входит." },
    jeonse: { name: "Чонсе", explain: "Чисто корейский вид аренды: вы вносите очень большой залог (часто 50–80% стоимости жилья) и не платите ежемесячно. Рискованно, если у владельца большие долги под это жильё («깡통전세») — всегда проверяйте реестр (등기부등본) и оформляйте страховку залога." },
    semiJeonse: { name: "Полу-чонсе (반전세)", explain: "Смесь чонсе и помесячной аренды: большой залог (часто тысячи 만 вон) и сниженная месячная плата. Риски как у чонсе — проверьте выписку из реестра недвижимости до оплаты залога." },
    maintenanceFee: { name: "Плата за обслуживание", explain: "Ежемесячный сбор за дом сверх аренды. Уточните, что в него входит — иногда вода, интернет или уборка; газ и электричество обычно нет." },
    oneRoom: { name: "Студия (вонрум)", explain: "Одна комната с маленькой кухней и собственным санузлом. Самый частый вариант для студентов и одиноких работающих." },
    twoRoom: { name: "Две комнаты (турум)", explain: "Две отдельные комнаты (обычно спальня + гостиная), кухня и санузел." },
    officetel: { name: "Офистель", explain: "Студия в здании смешанного офисно-жилого назначения. Обычно новее, с охраной и лифтами, но плата за обслуживание выше." },
    shareHouse: { name: "Шерхаус", explain: "Своя спальня в доме, где кухня, гостиная, а иногда и ванные общие. Низкий залог, гибкий срок." },
    hasuk: { name: "Хасук (пансион)", explain: "Отдельная комната в семье или пансионе с питанием (обычно завтрак и ужин) и коммунальными услугами. Небольшой залог, гибкий срок — популярно у студентов языковых курсов и первокурсников." },
    semiBasement: { name: "Полуподвал (банджиха)", explain: "Жильё частично ниже уровня улицы. Дешевле, но часто сыро, темно и есть риск подтопления летом при ливнях." },
    pyeong: { name: "Пхён (мера площади)", explain: "Традиционная корейская мера площади. 1 평 ≈ 3,3 м². Обычная студия — 5–7 평." },
    arc: { name: "ID-карта иностранца (ARC)", explain: "Карта резидента для студентов, живущих в Корее 90+ дней. Регистрация — в течение 90 дней после въезда; о каждой смене адреса нужно сообщать. Большинство арендодателей на Roommi принимают паспорт и письмо о зачислении, пока карта не готова." },
    confirmedDate: { name: "Фиксированная дата (хвакчжон ильчжа)", explain: "Официальная отметка даты на договоре (в районном центре или онлайн). Вместе с 전입신고 она защищает приоритет возврата вашего залога, если жильё уйдёт с аукциона." },
    moveInReport: { name: "Регистрация по месту жительства", explain: "Регистрация нового адреса в течение 14 дней после заселения. Для иностранцев — это смена адреса в ARC. Ключевой шаг для защиты залога." },
    brokerFee: { name: "Комиссия агента", explain: "Плата, которую берёт агентство недвижимости (부동산). При аренде напрямую у владельца в Roommi комиссии нет." },
    guarantor: { name: "Поручитель", explain: "Человек (обычно кореец), который обещает заплатить, если вы не сможете. Многим иностранцам его не найти — ищите отметку «Поручитель не нужен»." },
  },
  uz: {
    deposit: { name: "Garov puli (보증금)", explain: "Ko'chib kirishdan oldin to'lanadigan bir martalik summa. Ko'chib chiqqaningizda kelishilgan zarar yoki to'lanmagan hisoblar chegirilib qaytariladi. Garov qancha katta bo'lsa, oylik ijara odatda shuncha past." },
    monthlyRent: { name: "Oylik ijara (월세)", explain: "Har oy belgilangan kunda, odatda bank o'tkazmasi orqali to'lanadigan ijara. Unga boshqaruv to'lovi (관리비) kirmaydi." },
    jeonse: { name: "Jonse (전세)", explain: "Koreyaga xos ijara: juda katta garov (ko'pincha uy narxining 50–80%) to'laysiz, oylik ijara yo'q. Uy egasining mulk bo'yicha qarzlari katta bo'lsa xavfli — ko'chmas mulk reyestrini (등기부등본) albatta tekshiring." },
    semiJeonse: { name: "Yarim jonse (반전세)", explain: "Jonse va oylik ijaraning aralashmasi: katta garov (ko'pincha minglab 만 von) va pastroq oylik ijara. Xavflari jonse bilan bir xil — garov to'lashdan oldin mulk reyestrini tekshiring." },
    maintenanceFee: { name: "Boshqaruv to'lovi (관리비)", explain: "Ijaradan tashqari har oy to'lanadigan bino xarajati. Nimalar kirishini tekshiring — ba'zan suv, internet yoki tozalash kiradi; gaz va elektr odatda kirmaydi." },
    oneRoom: { name: "Bir xonali (원룸)", explain: "Kichik oshxona va alohida hammomli bitta xona. Talabalar uchun eng keng tarqalgan variant." },
    twoRoom: { name: "Ikki xonali (투룸)", explain: "Ikki alohida xona (ko'pincha yotoqxona + mehmonxona), oshxona va hammom." },
    officetel: { name: "Ofistel (오피스텔)", explain: "Ofis va turar joy aralash binodagi studiya. Odatda yangiroq, qo'riqlash va lift bor, lekin boshqaruv to'lovi balandroq." },
    shareHouse: { name: "Umumiy uy (쉐어하우스)", explain: "Shaxsiy yotoqxona, oshxona, mehmonxona va ba'zan hammom umumiy. Garov past, muddat moslashuvchan." },
    hasuk: { name: "Hasuk (하숙)", explain: "Oila uyi yoki pansionatdagi shaxsiy xona, ovqat (odatda nonushta va kechki ovqat) va kommunal to'lovlar bilan. Garov kichik, muddat moslashuvchan — til kursi va birinchi kurs talabalari orasida mashhur." },
    semiBasement: { name: "Yarim yerto'la (반지하)", explain: "Qisman ko'cha sathidan pastda joylashgan xona. Arzonroq, lekin ko'pincha nam, qorong'i va yozgi kuchli yomg'irda suv bosish xavfi bor." },
    pyeong: { name: "Pyong (평)", explain: "Koreyacha maydon birligi. 1 평 ≈ 3,3 m². Odatiy bir xonali uy 5–7 평." },
    arc: { name: "Chet ellik ID kartasi (ARC)", explain: "Koreyada 90 kundan ortiq yashaydigan talabalar oladigan yashash kartasi. Kelganingizdan keyin 90 kun ichida ro'yxatdan o'tasiz va har bir manzil o'zgarishini xabar qilishingiz kerak. Roommi'dagi ko'p uy egalari karta tayyor bo'lguncha pasport va qabul xatini qabul qiladi." },
    confirmedDate: { name: "Tasdiqlangan sana (확정일자)", explain: "Ijara shartnomangizga qo'yiladigan rasmiy sana muhri (mahalla markazida yoki onlayn). 전입신고 bilan birga, uy kim oshdi savdosiga qo'yilsa, garovingiz ustuvorligini himoya qiladi." },
    moveInReport: { name: "Ko'chib kelishni ro'yxatdan o'tkazish (전입신고)", explain: "Ko'chib kirgandan keyin 14 kun ichida yangi manzilni ro'yxatdan o'tkazish. Chet elliklar uchun bu ARC'dagi manzil o'zgarishi sifatida amalga oshiriladi. Garovingizni himoya qilishda muhim." },
    brokerFee: { name: "Vositachilik haqi (중개수수료)", explain: "Ko'chmas mulk agentligi (부동산) oladigan haq. Roommi orqali to'g'ridan-to'g'ri uy egasidan ijaraga olsangiz, vositachilik haqi yo'q." },
    guarantor: { name: "Kafil (보증인)", explain: "Siz to'lay olmasangiz, to'lashga va'da beradigan shaxs (ko'pincha koreys). Ko'p chet elliklar topa olmaydi — \"Kafil kerak emas\" belgisini qidiring." },
  },
  mn: {
    deposit: { name: "Барьцаа (보증금)", explain: "Нүүж орохоос өмнө төлдөг нэг удаагийн мөнгө. Нүүж гарахад тохирсон эвдрэл эсвэл төлөгдөөгүй төлбөрийг хасаад буцааж өгнө. Барьцаа өндөр байх тусам сарын түрээс ихэвчлэн бага." },
    monthlyRent: { name: "Сарын түрээс (월세)", explain: "Сар бүр тогтсон өдөр, ихэвчлэн банкны шилжүүлгээр төлдөг түрээс. Үүнд үйлчилгээний хураамж (관리비) ордоггүй." },
    jeonse: { name: "Жонсэ (전세)", explain: "Солонгосын онцгой гэрээ: маш их барьцаа (ихэвчлэн байрны үнийн 50–80%) төлж, сарын түрээс төлөхгүй. Байрны эзэн их өртэй бол эрсдэлтэй — үл хөдлөхийн бүртгэлийг (등기부등본) заавал шалгаарай." },
    semiJeonse: { name: "Хагас жонсэ (반전세)", explain: "Жонсэ ба сарын түрээсийн холимог: их хэмжээний барьцаа (ихэвчлэн хэдэн мянган 만 вон), бага сарын түрээс. Эрсдэл нь жонсэтэй ижил — барьцаа төлөхөөс өмнө үл хөдлөхийн бүртгэлийг шалгаарай." },
    maintenanceFee: { name: "Үйлчилгээний хураамж (관리비)", explain: "Түрээсээс гадна сар бүр төлдөг барилгын зардал. Юу багтсаныг шалгаарай — заримдаа ус, интернэт, цэвэрлэгээ багтана; хий, цахилгаан ихэвчлэн багтдаггүй." },
    oneRoom: { name: "Нэг өрөө (원룸)", explain: "Жижиг гал тогоо, тусдаа угаалгын өрөөтэй нэг өрөө. Оюутнуудын хамгийн түгээмэл сонголт." },
    twoRoom: { name: "Хоёр өрөө (투룸)", explain: "Хоёр тусдаа өрөө (ихэвчлэн унтлагын өрөө + зочны өрөө), гал тогоо, угаалгын өрөө." },
    officetel: { name: "Оффистел (오피스텔)", explain: "Оффис ба орон сууцны холимог барилга дахь студи. Ихэвчлэн шинэ, хамгаалалт, лифттэй ч үйлчилгээний хураамж өндөр байдаг." },
    shareHouse: { name: "Хамтын байр (쉐어하우스)", explain: "Хувийн унтлагын өрөөтэй, гал тогоо, зочны өрөө, заримдаа угаалгын өрөө нь хамтын. Барьцаа бага, хугацаа уян хатан." },
    hasuk: { name: "Хасүк (하숙)", explain: "Гэр бүл эсвэл дотуур байрны хувийн өрөө, хоол (ихэвчлэн өглөө, оройн хоол) болон ашиглалтын төлбөр багтсан. Барьцаа бага, хугацаа уян хатан — хэлний курс, нэгдүгээр курсын оюутнуудад түгээмэл." },
    semiBasement: { name: "Хагас подвал (반지하)", explain: "Хэсэгчлэн гудамжны түвшнээс доор байрлах өрөө. Хямд ч ихэвчлэн чийгтэй, харанхуй, зуны аадар бороонд үерт автах эрсдэлтэй." },
    pyeong: { name: "Пёнг (평)", explain: "Солонгосын талбайн нэгж. 1 평 ≈ 3.3 м². Ердийн нэг өрөө 5–7 평." },
    arc: { name: "Гадаад иргэний үнэмлэх (ARC)", explain: "Солонгост 90-ээс дээш хоног амьдрах оюутнуудын авдаг оршин суугчийн карт. Ирснээс хойш 90 хоногийн дотор бүртгүүлж, хаяг солих бүртээ мэдэгдэх ёстой. Roommi дээрх ихэнх байрны эзэд карт гарах хүртэл паспорт, элсэлтийн бичгийг хүлээн авдаг." },
    confirmedDate: { name: "Баталгаажсан огноо (확정일자)", explain: "Түрээсийн гэрээнд дардаг албан ёсны огнооны тамга (хорооны төвд эсвэл онлайнаар). 전입신고-тэй хамт байр дуудлага худалдаанд орвол таны барьцааны давуу эрхийг хамгаална." },
    moveInReport: { name: "Шилжин ирэлтийн бүртгэл (전입신고)", explain: "Нүүж орсноос хойш 14 хоногийн дотор шинэ хаягаа бүртгүүлэх. Гадаад иргэдийн хувьд ARC дээрх хаягийн өөрчлөлтөөр хийгддэг. Барьцаагаа хамгаалахад чухал." },
    brokerFee: { name: "Зуучлалын хөлс (중개수수료)", explain: "Үл хөдлөхийн агентлаг (부동산) авдаг хөлс. Roommi дээр байрны эзнээс шууд түрээслэвэл зуучлалын хөлс байхгүй." },
    guarantor: { name: "Батлан даагч (보증인)", explain: "Таныг төлж чадахгүй бол төлөхөө амласан хүн (ихэвчлэн солонгос). Олон гадаад иргэн олж чаддаггүй — \"Батлан даагч шаардлагагүй\" тэмдгийг хайгаарай." },
  },
};

function isExtra(locale: string): locale is ExtraLocale {
  return locale in EXTRA;
}

/** Term name in the reader's language (English name for en/ko UIs, where the Korean word is shown alongside). */
export function termName(key: TermKey, locale: string): string {
  return isExtra(locale) ? EXTRA[locale][key].name : TERMS[key].en;
}

export function termExplain(key: TermKey, locale: string): string {
  if (isExtra(locale)) return EXTRA[locale][key].explain;
  return locale === "ko" ? TERMS[key].explainKo : TERMS[key].explainEn;
}
