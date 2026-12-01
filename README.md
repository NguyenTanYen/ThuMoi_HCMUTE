# 🎓 Thiệp mời Lễ tốt nghiệp · Nguyễn Tấn Yên · HCM-UTE

Web thiệp mời giao diện kiểu code editor (tông sáng). Mỗi khách có một tài khoản riêng, còn bạn có trang admin để quản lý mọi thứ.
Chạy **miễn phí**: web trên **GitHub Pages**, dữ liệu trên **Google Sheets**, ảnh trên **Google Drive**, xử lý bằng **Google Apps Script**.

- Trang khách: `https://<ten-github>.github.io/thiep-tot-nghiep/`
- Trang admin: `https://<ten-github>.github.io/thiep-tot-nghiep/admin.html`

---

## 1. Chức năng cho KHÁCH

| # | Chức năng | Mô tả |
|---|-----------|-------|
| 1 | **Đăng nhập** | Bằng username / password riêng. Có nút hiện/ẩn mật khẩu và thông báo khi nhập sai. Lần sau mở lại không cần đăng nhập lại. |
| 2 | **Thư mở đầu** | Tự gõ từng chữ như trong editor, có tên người nhận và **xưng hô riêng** (vd “Em mời anh Long…”). Có nút bỏ qua. |
| 3 | **Phần đầu: Pull Request #2028** | Thiệp được trình bày như một PR “merge 4 năm đại học vào main”: sơ đồ git các mốc từ 2023 tới ngày lễ (điểm merge là **ảnh đầu thiệp** của bạn), khách là **reviewer** (xác nhận = approve), thẻ sự kiện có ngày, giờ, địa điểm, đếm ngược, nút thêm vào lịch. |
| 4 | **Thiệp mời (thiep-moi.json)** | Thiệp riêng dạng diff JSON (các dòng `+` hiện dần): tên khách, ngày, giờ hẹn theo lịch của người đó, địa điểm, điểm hẹn. |
| 5 | **Lịch trình (lich-trinh.log)** | **Lịch riêng theo từng khách**: khách bình thường gặp sau lễ (10:30) rồi đi **tiệc trưa**; người **đi sớm / trợ lý** có mặt từ 06:00. Vé mời, thẻ sự kiện, đếm ngược và nút **thêm vào Google Calendar** đều theo đúng giờ của người đó. |
| 6 | **Đường đến trường (duong-di.md)** | Google Maps, nút chỉ đường, cách đi xe máy / Metro / Grab, các lưu ý. |
| 7 | **Sơ đồ 3D trong trường** | Vẽ theo sơ đồ chính thức (đủ các khu, đường nội bộ, nhà xe H1–H4, đài phun nước, cổng có bảng tên). Xoay, phóng to, nhìn từ trên, bật/tắt tên toà nhà, **bấm vào từng bước để camera bay tới**. Hai tuyến có hình người / xe chạy theo đường:<br>• **Đi bộ / Grab**: Cổng chính → đi thẳng đường nội bộ bên trái bãi cỏ → rẽ phải vào đường phía sau Toà nhà trung tâm → Hội trường lớn (khu A)<br>• **Xe máy**: Cổng chính → rẽ phải → nhà xe dọc sân vận động → cuối nhà xe (Maker Space) → đi thẳng tới Hội trường lớn. Có nhắc **nhớ số hàng để xe**. |
| 8 | **Ảnh (anh/)** | Ảnh **chung** và ảnh **riêng cho từng khách** (chỉ người đó thấy). Bấm để xem lớn, vuốt hoặc dùng phím ← → để chuyển ảnh, mở ảnh gốc.<br>**Album khoá tới sau lễ**: trước giờ mở, khách chỉ thấy ô khoá kèm giờ mở và số ảnh đang chờ. Ảnh đầu thiệp luôn hiện. |
| 9 | **Xác nhận tham dự** | Sẽ đến / Chưa chắc / Không đến được, **số người đi cùng** (0–5), ghi chú. Sửa lại được bất cứ lúc nào. |
| 10 | **Gửi lời chúc** | Kiểm duyệt **tự động ngay khi gõ** (6 tiêu chí). Không đạt thì tô đỏ chỗ sai và yêu cầu viết lại. Có từ dễ hiểu lầm thì chờ Yên duyệt. Sửa hoặc **xoá** lời chúc của mình được. Không đến được vẫn gửi lời chúc được. |
| 11 | **Xem góp ý và trả lời của Yên** | Nếu Yên yêu cầu viết lại, khách thấy góp ý ngay trên form. Nếu Yên trả lời lời chúc, khách thấy câu trả lời. |
| 12 | **Lời chúc từ mọi người (loi-chuc.log)** | Tường lời chúc đã duyệt, kèm câu trả lời của Yên. **Thả tim ♥** lời chúc của người khác, lời chúc của mình được đánh dấu. |
| 13 | **Tài khoản** | Đăng xuất. Khách **không tự đổi mật khẩu được**, chỉ admin đổi giúp trong mục Khách mời. |
| 14 | **Thanh trạng thái** | Đếm ngược tới giờ lễ, số lỗi của lời chúc đang gõ. |
| 15 | **Điện thoại** | Giao diện tự co lại, mục lục chuyển thành thanh tab trên cùng. |

## 2. Chức năng cho ADMIN (chủ thiệp)

| Mục | Chức năng |
|-----|-----------|
| **Đăng nhập** | Mật khẩu admin riêng, đổi được trong mục Cài đặt. |
| **tong-quan.md** (Tổng quan) | Số khách, **bao nhiêu người đã mở thiệp**, số sẽ đến / chưa chắc / không đến / chưa trả lời, **tổng số người sẽ đến (cộng cả người đi cùng)**, lời chúc chờ duyệt.<br>**Hoạt động gần đây**: ai vừa mở thiệp (lần thứ mấy), xác nhận, gửi lời chúc.<br>Danh sách **sẽ đến** kèm số người đi cùng và ghi chú.<br>Danh sách **chưa mở thiệp**: bấm tên để copy lại tin nhắn mời, gửi nhắc nhẹ. |
| **khach-moi.csv** (Khách mời) | Thêm, sửa, xoá khách. Chọn **lịch hẹn**: *khách* (gặp sau lễ → tiệc trưa) hoặc *đi sớm / trợ lý* (06:00). **Đổi mật khẩu khách** (khách không tự đổi được). Đặt **gọi khách là / xưng là** (gõ “anh” thì tự gợi ý “em”), có xem trước câu chào. Username tự tạo từ tên, mật khẩu ngẫu nhiên.<br>**Thêm nhiều khách một lúc**: mỗi dòng `Tên \| gọi là \| xưng là \| sớm` (cột cuối ghi “sớm” cho trợ lý).<br>**Copy tin nhắn mời** soạn sẵn (link, username, mật khẩu, đúng xưng hô).<br>**Tìm kiếm**, lọc: chưa mở thiệp / đã mở / sẽ đến / chưa trả lời.<br>Xem số lần mở thiệp, lần cuối mở, xác nhận, số người đi cùng, trạng thái lời chúc, số ảnh riêng.<br>**Xuất CSV** (mở bằng Excel / Google Sheets). |
| **loi-chuc/** (Lời chúc) | Lọc theo trạng thái. **Duyệt**, **Ẩn**, **Xoá**, **Yêu cầu viết lại** (bắt buộc kèm góp ý, khách sẽ thấy). **Trả lời** từng lời chúc (khách và mọi người thấy). Xem lý do bộ lọc gắn cờ và số tim. |
| **anh/** (Ảnh) | Kéo thả nhiều ảnh, tự thu nhỏ trước khi tải. Chú thích. **Đặt làm ảnh đầu thiệp**. Chọn **mọi người** hoặc **chỉ một số khách** được xem. Xoá ảnh.<br>**Khi nào khách thấy album**: *tự mở sau lễ* (mặc định, giờ mở = giờ kết thúc buổi lễ, chỉnh được), *hiện ngay*, hoặc *ẩn*. Khoá được kiểm tra trên máy chủ nên khách không xem lén được. Đổi giờ lễ trong cài đặt thì giờ mở album dời theo. |
| **cai-dat.json** (Cài đặt) | Sửa ngay trên web, **không cần sửa code**: họ tên, tên ngắn, ngành, khoa, khoá; ngày, buổi, giờ bắt đầu/kết thúc (giờ kết thúc tự dời theo), điểm hẹn, địa điểm; **2 lịch trình** (cho khách và cho người đi sớm, thêm / xoá mốc); các mốc 4 năm trên sơ đồ git; **thư mở đầu**; lưu ý; hướng dẫn đi bộ / xe máy; số điện thoại, Zalo, Messenger; bật / tắt tường lời chúc; link trang thiệp; **đổi mật khẩu admin**; khôi phục mặc định. |
| **bo-loc.test.js** (Thử bộ lọc) | Gõ thử một lời chúc để xem bộ kiểm duyệt xử lý thế nào. |

### Bộ kiểm duyệt lời chúc (chạy cả trên trình duyệt lẫn máy chủ, không lách được)
- ✗ **Từ chối, bắt viết lại**: từ tục có dấu, không dấu, teencode (`d.m`, `vcl`, `đ1t`…), chèn link, số điện thoại, viết HOA cả câu, spam ký tự, quá ngắn hoặc quá dài.
- ! **Chờ duyệt**: từ dễ hiểu lầm (chết, rớt, thất nghiệp, ế…).
- ✓ **Đạt**: đăng lên tường ngay.

Muốn thêm hoặc bớt từ thì sửa `js/moderation.js`, rồi chép y hệt sang `Moderation.gs` trên Apps Script.

---

## 3. Xem thử ngay (bản demo, chưa cần Google)

Khi `apiUrl` trong `js/config.js` để trống, web chạy bản demo với dữ liệu mẫu, lưu ngay trong trình duyệt.

```bash
cd thiep-tot-nghiep
python3 -m http.server 8000
```
- Khách: http://localhost:8000 → `minhanh / 123456` (gọi bà, xưng tui), `anhlong / 123456` (gọi anh, xưng em), `chimai / mai2027`, `tuan / tuan2027`
- Admin: http://localhost:8000/admin.html → mật khẩu `admin`

> Cần mở qua `http://` như trên. Mở file trực tiếp bằng `file://` thì sơ đồ 3D không chạy.

## 4. Tạo backend miễn phí (Google Sheets + Apps Script), khoảng 5 phút

1. Vào <https://sheets.new> để tạo Google Sheet mới, đặt tên ví dụ `Thiep Tot Nghiep DB`.
2. Chọn menu **Tiện ích mở rộng → Apps Script**.
3. Tạo **3 file** trong Apps Script (bấm **+ → Tập lệnh**), dán nội dung tương ứng:
   - `Code.gs` ← `apps-script/Code.gs` (**đổi `ADMIN_PASSWORD`** ở đầu file)
   - `Core.gs` ← `apps-script/Core.gs`
   - `Moderation.gs` ← `apps-script/Moderation.gs`
4. Chọn hàm **`setup`** rồi bấm **Chạy**. Google xin quyền Sheets và Drive (Drive dùng để lưu ảnh). Chọn *Advanced → Go to … (unsafe)*, đây là script của chính bạn nên an toàn.
   Sheet sẽ có các tab `Accounts`, `Wishes`, `RSVP`, `Photos`, `Settings`. Trên Drive có thư mục **“Thiep Tot Nghiep - Anh”**.
5. **Triển khai → Tùy chọn triển khai mới → Ứng dụng web**: *Execute as* **Me**, *Who has access* **Anyone** → **Deploy**, rồi copy **Web app URL**.
6. Dán URL vào `apiUrl` trong `js/config.js`.

> Sửa code Apps Script sau này: **Triển khai → Quản lý triển khai → ✏️ → Phiên bản: Mới → Triển khai** (URL giữ nguyên).
> Quên mật khẩu admin: sửa `ADMIN_PASSWORD` trong `Code.gs`, chạy hàm `resetAdminPassword`.

## 5. Deploy lên GitHub Pages (miễn phí)

1. Tạo repo **Public** trên GitHub, ví dụ `thiep-tot-nghiep`.
2. Upload toàn bộ file (giữ nguyên thư mục), hoặc dùng lệnh:
   ```bash
   git init && git add . && git commit -m "Graduation invitation"
   git branch -M main
   git remote add origin https://github.com/<ten-ban>/thiep-tot-nghiep.git
   git push -u origin main
   ```
3. **Settings → Pages** → *Deploy from a branch* → **main / (root)** → **Save**.
4. Khoảng 1 phút sau, web chạy ở `https://<ten-ban>.github.io/thiep-tot-nghiep/`.
5. Vào **admin → Cài đặt → link trang thiệp**, dán link này vào để tin nhắn mời có đúng link.

## 6. Quy trình dùng thực tế

1. Admin → **Cài đặt**: điền ngày giờ lễ chính thức, lịch trình, số điện thoại / Zalo.
2. Admin → **Ảnh**: tải ảnh, chọn ảnh đầu thiệp, gán ảnh riêng cho từng người.
3. Admin → **Khách mời**: thêm khách (từng người hoặc **Thêm nhiều**), chọn xưng hô và lịch hẹn (khách / đi sớm).
4. Bấm **Copy lời mời** rồi gửi qua Zalo / Messenger.
5. Theo dõi ở **Tổng quan**: ai đã mở thiệp, ai sẽ đến. Nhắc người chưa mở thiệp.
6. Vào **Lời chúc** để duyệt và trả lời.
7. Trước ngày lễ, **Xuất CSV** để có danh sách người sẽ đến.

## 7. Bảo mật và lưu ý

- Repo public thì ai cũng xem được code, nhưng **tài khoản, lời chúc và mật khẩu admin nằm trong Google Sheet / Apps Script** của bạn, không có trong repo.
- Token đăng nhập được ký HMAC bằng khoá bí mật trong Apps Script, nên không giả mạo được quyền admin.
- Mật khẩu khách lưu dạng chữ trong Sheet để bạn gửi lại khi khách quên, nên **đừng chia sẻ Sheet**.
- Ảnh trên Drive ở chế độ *ai có link mới xem được*. Link khó đoán và chỉ hiện cho người được chọn.
- Bản demo lưu trong trình duyệt nên dung lượng ảnh có hạn. Bản thật dùng Drive thì không bị giới hạn này.

## 8. Cấu trúc thư mục

```
index.html             trang khách
admin.html             trang admin
css/style.css          giao diện (kiểu code editor, tông sáng)
fonts/                 JetBrains Mono & Be Vietnam Pro (tự host, đủ dấu tiếng Việt)
js/config.js           giá trị mặc định + apiUrl (phần lớn sửa được trong admin → Cài đặt)
js/core.js             ⭐ toàn bộ nghiệp vụ (dùng chung cho demo và Apps Script)
js/moderation.js       bộ kiểm duyệt lời chúc
js/api.js              gọi Apps Script hoặc chạy demo
js/app.js              logic trang khách
js/admin.js            logic trang admin
js/campus3d.js         sơ đồ 3D khuôn viên (Three.js trong js/vendor)
apps-script/Code.gs    đọc/ghi Google Sheets + Drive
apps-script/Core.gs    = js/core.js
apps-script/Moderation.gs = js/moderation.js
```
