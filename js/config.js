// =====================================================================
//  CẤU HÌNH THIỆP MỜI — chỉ cần sửa file này
//
//  Các chữ đặc biệt sẽ tự đổi theo từng khách (đặt trong admin):
//    {guest}     tên khách                      vd: Long
//    {callname}  cách gọi + tên                 vd: anh Long  /  Minh Anh
//    {you} {You} cách gọi khách (thường / hoa)  vd: anh, chị, bạn, em...
//    {i}   {I}   cách bạn xưng                  vd: em, mình, tui...
//    {me}        tên ngắn của bạn               vd: An
// =====================================================================
window.CONFIG = {
  // Link Web App của Google Apps Script (xem README). Để trống = chế độ DEMO
  // (dữ liệu chỉ lưu trong trình duyệt đang mở, dùng để xem thử).
  apiUrl: "https://script.google.com/macros/s/AKfycbwXWUgWLWeC_pIWAHiXbsiZ_Rt6JR46EFaK_l-ImZ8VuAWmUtUTmWzmGK8Aq77gMneKbw/exec",

  // Link trang web sau khi deploy (dùng để tạo tin nhắn mời gửi khách)
  siteUrl: "https://nguyentanyen.github.io/ThuMoi_HCMUTE/",

  // Hiện mục "Lời chúc từ mọi người" (các lời chúc đã duyệt)
  showWishWall: true,

  graduate: {
    name: "Nguyễn Tấn Yên",
    nickname: "Yên",                // tên ngắn, dùng cho {me}
    major: "Công nghệ Thông tin",
    faculty: "Khoa Công nghệ Thông tin",
    classOf: "K23",
    github: ""                      // tuỳ chọn: "https://github.com/ten-ban"
  },

  // Ảnh của bạn: tải lên trong trang admin (tab anh/), không cần sửa ở đây.

  // Hành trình 4 năm, vẽ thành nhánh git ở đầu thiệp (mốc cuối tự là ngày lễ)
  milestones: [
    { date: "09/2023", msg: "init: nhập học HCM-UTE" },
    { date: "2024", msg: "fix: qua môn Cấu trúc dữ liệu" },
    { date: "2026", msg: "feat: kỳ thực tập đầu tiên" },
    { date: "12/2027", msg: "feat: bảo vệ đồ án tốt nghiệp" }
  ],

  // Thư mở đầu, hiện kiểu gõ từng chữ ngay sau khi đăng nhập
  openingLetter: [
    "Hello {callname} 👋",
    "",
    "Sau 4 năm chạy deadline, debug đồ án và vài lần suýt crash,",
    "cuối cùng {i} cũng đã ra trường rồi nè 🎓🎉",
    "",
    "Hành trình này không thể thiếu những người như {you}.",
    "Nên {i} muốn mời {you} tới chung vui một bữa thật vui..."
  ],

  event: {
    // Giờ bắt đầu & kết thúc buổi lễ (giữ đuôi +07:00)
    startISO: "2028-01-22T07:30:00+07:00",
    endISO:   "2028-01-22T10:30:00+07:00",
    dateText: "Thứ Bảy, 22/01/2028",
    session:  "Buổi sáng",
    // Lịch cho khách: lễ buổi sáng xong khoảng 10:30 thì gặp nhau, rồi đi tiệc trưa
    schedule: [
      { time: "10:30", title: "Gặp nhau sau lễ", text: "Đón {me} trước cửa Hội trường lớn, tặng hoa và chụp thật nhiều ảnh" },
      { time: "11:30", title: "Tiệc trưa", text: "Cả nhóm đi ăn trưa ăn mừng, địa điểm {me} sẽ báo sau nha" }
    ],
    // Lịch cho người đi sớm (trợ lý): chọn cho từng khách trong admin
    scheduleEarly: [
      { time: "06:00", title: "Có mặt sớm", text: "Phụ {me} chuẩn bị, giữ đồ và chụp ảnh trước giờ lễ" },
      { time: "07:30", title: "Lễ tốt nghiệp", text: "{me} vào Hội trường dự lễ, {you} chờ bên ngoài và xem livestream" },
      { time: "10:30", title: "Gặp mọi người sau lễ", text: "Đón {me} trước cửa Hội trường lớn, chụp ảnh cùng cả nhóm" },
      { time: "11:30", title: "Tiệc trưa", text: "Cả nhóm đi ăn trưa ăn mừng" }
    ],
    meetPoint: "Trước cửa Hội trường lớn",
    venueName: "Trường Đại học Công nghệ Kỹ thuật TP.HCM",
    venueNote: "HCM-UTE, tên cũ: ĐH Sư phạm Kỹ thuật TP.HCM",
    address:   "01 Võ Văn Ngân, Phường Thủ Đức, TP. Hồ Chí Minh",
    mapQuery:  "Trường Đại học Sư phạm Kỹ thuật TP.HCM, 1 Võ Văn Ngân, Thủ Đức"
  },

  // Sơ đồ 3D trong trường (theo "Sơ đồ vị trí" của HCM-UTE)
  campus: {
    meetLabel: "Điểm hẹn · trước Hội trường lớn (khu A)",
    parkingLabel: "Nhà xe",
    // vị trí nhà xe trên ảnh sơ đồ [x, y, rộng, cao]: dọc sân vận động, cuối nhà xe là Maker Space
    parking: [1180, 1500, 130, 270],
    walkSteps: [
      "Vào <b>Cổng chính</b>, số 01 Võ Văn Ngân (cổng nâu có bảng tên trường).",
      "<b>Đi thẳng</b> theo đường nội bộ bên trái bãi cỏ: <b>Nhà thi đấu</b> bên tay trái, <b>Toà nhà trung tâm (khu A)</b> bên tay phải. Không cần đi vào toà nhà.",
      "Hết dãy khu A thì <b>rẽ phải</b> vào <b>con đường phía sau Toà nhà trung tâm</b>.",
      "Đi theo đường đó là tới <b>Hội trường lớn</b> (khu A, toà mái đỏ) ở bên tay trái. Đứng trước cửa Hội trường là tới điểm hẹn, chừng 3–4 phút."
    ],
    bikeSteps: [
      "Chạy xe vào <b>Cổng chính</b>, số 01 Võ Văn Ngân, rồi <b>rẽ phải</b>.",
      "Chạy thẳng vào <b>nhà xe</b> dọc sân vận động. Gửi xe xong nhớ <b>giữ vé</b> và <b>nhớ số hàng</b> mình để xe để lúc về lấy xe cho nhanh nha.",
      "Đi bộ ra phía <b>cuối nhà xe</b>, chỗ <b>Maker Space</b>.",
      "Từ đó <b>đi thẳng</b> theo đường màu xanh lá tới <b>trước cửa Hội trường lớn</b>. Gặp {i} ở đó nha!"
    ]
  },

  // Hướng dẫn đường đi
  directions: [
    { icon: "🏍️", title: "Xe máy", text: "Vào Cổng chính rồi rẽ phải vào nhà xe dọc sân vận động. Nhớ số hàng để xe nha. Hôm lễ rất đông, nên tới sớm 15–20 phút." },
    { icon: "🚇", title: "Metro số 1 + xe ôm", text: "Đi Metro Bến Thành – Suối Tiên, xuống ga gần trường nhất (xem Google Maps), rồi đi tiếp xe ôm công nghệ hoặc đi bộ." },
    { icon: "🚕", title: "Grab / Taxi", text: "Đặt điểm đến \"Trường Đại học Sư phạm Kỹ thuật TP.HCM\" (Google Maps vẫn dùng tên cũ), xuống ở cổng chính Võ Văn Ngân." },
    { icon: "📍", title: "Vào trong trường", text: "Xem sơ đồ 3D bên dưới để biết đường tới Hội trường lớn và chỗ gửi xe. Lạc đường thì gọi {i} nha." }
  ],

  notes: [
    "Hội trường chỉ dành cho người tốt nghiệp và 1 người thân có thư mời, nên {i} hẹn {you} ở ngoài lúc lễ xong để chụp ảnh nha.",
    "Chụp ảnh xong cả nhóm đi ăn trưa luôn, {you} nhớ chừa bụng nha 😆",
    "Lễ có livestream trên kênh của trường, {you} có thể xem trong lúc chờ.",
    "Hoa và quà là tuỳ tâm, {you} có mặt là {i} vui lắm rồi 💙"
  ],

  contact: {
    phone: "",        // vd: "0901234567"
    zalo: "",         // vd: "https://zalo.me/0901234567"
    messenger: ""     // vd: "https://m.me/ten.facebook"
  }
};
