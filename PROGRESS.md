# Tiến độ Dự án: CRIP Smart Guide

**Cẩm nang Thông minh Cảng Quốc tế Cam Ranh (Cam Ranh International Port - Smart Guide)**  
Cập nhật lần cuối: `2026-12-28` | Trạng thái tổng thể: **Hoàn thành 30/30 tác vụ (Phase 1 – Phase 5) • Đã nâng cấp Supabase Cloud + Realtime đa thiết bị, giao diện Hành khách 8 Tab, Bảo mật Mã PIN `/admin`, Đa ngôn ngữ toàn diện VI/EN/ZH/KR, Chatbot AI, Bản đồ POI/Lịch trình/SOS theo tuyến đường quy định & Deploy tự động Vercel**

---

## 1. Tổng quan & Nguyên tắc Kiến trúc

Ứng dụng web PWA đồng bộ đám mây + ngoại tuyến phục vụ hành khách tàu du lịch biển quốc tế và nội địa cập Cảng Quốc tế Cam Ranh, tuân thủ 5 nguyên tắc cốt lõi trong `.specify/memory/constitution.md` (v1.1.0):

- **100% CMS-Driven & Zero Hardcoding**: Toàn bộ nội dung hiển thị đọc từ hạt giống dữ liệu `src/data/defaultConfig.js` / `crip-config.json` và đồng bộ qua `src/utils/storage.js` với **Supabase Cloud (`app_config`, `id = 1`) + Realtime** kèm cache `LocalStorage` dự phòng ngoại tuyến.
- **Mobile-First & Offline PWA**: Tối ưu cho màn hình di động (360px–430px), tích hợp Web App Manifest và Service Worker Cache-First hoạt động khi mất kết nối mạng.
- **Đa ngôn ngữ tức thì (VI / EN / ZH / KR)**: Chuyển đổi ngay không reload trang, tự động lưu lựa chọn vào `LocalStorage` và fallback sang EN/VI khi thiếu bản dịch.
- **Nhận diện thương hiệu CRIP**: Xanh Hải Quân (`#0A2540`), Xanh Ngọc Cam Ranh (`#00A896`), Nền sáng chống chói (`#F8FAFC`), Đỏ Cam Khẩn cấp (`#E63946`), font `Inter` & `Noto Sans` (body tối thiểu `16px`).
- **Vận hành Đồng bộ Từ xa & Khả chuyển Đa máy**: React 18 + Vite 6 + Tailwind CSS 3 + React Router 6 + Lucide React + `@supabase/supabase-js`, đồng bộ qua GitHub + Supabase + Vercel.

---

## 2. Tiến độ Triển khai theo Giai đoạn (`specs/001-crip-smart-guide/tasks.md`)

| Giai đoạn | Phạm vi | Tiến độ | Trạng thái |
|---|---|---|---|
| **Phase 1: Setup & Frameworks** | Khởi tạo React + Vite + Tailwind + Router + tài nguyên đồ họa (`T001`–`T004`) | 4 / 4 | ✅ Hoàn thành |
| **Phase 2: Data & Storage Layer** | `defaultConfig.js`, `storage.js`, `LanguageContext`, `ConfigContext`, `speech.js`, `currency.js` (`T005`–`T008`) | 4 / 4 | ✅ Hoàn thành |
| **Phase 3: Passenger UI (`/`)** | Giao diện hành khách Mobile-First đầy đủ US1–US4 (`T009`–`T017`) | 9 / 9 | ✅ Hoàn thành |
| **Phase 4: Admin CMS (`/admin`)** | Trung tâm quản trị 8 tab toàn phần US5 (`T018`–`T026`) | 9 / 9 | ✅ Hoàn thành |
| **Phase 5: PWA & Verification** | `manifest.json`, `sw.js`, đồng bộ realtime `/admin` ↔ `/`, build production (`T027`–`T030`) | 4 / 4 | ✅ Hoàn thành |

**Tổng tiến độ**: **30 / 30 tác vụ (100%)**

---

## 3. Các Tính năng Đã Hoàn thành

### A. Giao diện Hành khách (`/`)
- **Thanh Header cố định (`Header.jsx`)**: Logo Cảng Quốc tế Cam Ranh, nút chuyển nhanh 4 ngôn ngữ (`VI`, `EN`, `ZH`, `KR`), nút truy cập khẩn cấp **SOS** 1 chạm.
- **Thanh điều hướng Tab cố định (`PassengerTabs.jsx`)**: Ghim ngay dưới Header (`sticky top-16`), cuộn ngang mượt trên di động, tự căn giữa tab đang chọn, hỗ trợ 4 ngôn ngữ (`navShip`–`navSafety`–`navFeedback`) với 8 Tab chức năng độc lập; biểu ngữ cảnh báo khẩn cấp (khi bật từ Admin) hiển thị xuyên suốt trên mọi Tab:
  1. **Tàu & Wi-Fi** (`ShipStatusCard.jsx` + `WifiBanner.jsx`): Trạng thái tàu, cầu bến, thời tiết Cam Ranh, đếm ngược **All Aboard**, nhắc trước 60 phút và sao chép mật khẩu Wi-Fi 1 chạm.
  2. **Di chuyển** (`LogisticsFlow.jsx`): Tab **Đi theo Tour hãng tàu** (bãi đỗ xe bus đoàn) và Tab **Đi tự túc** (lịch xe Shuttle miễn phí & bảng cước Taxi niêm yết kèm hotline).
  3. **Bản đồ** (`TerminalMap.jsx`): Sơ đồ thực tế `/crip-map.png`, bộ lọc điểm tiện ích POI (ATM/Đổi tiền, SIM 4G, Y tế, Miễn thuế, WC, Shuttle Bus) và thẻ chi tiết khi chạm.
  4. **Lịch trình** (`ItineraryList.jsx`): Gợi ý tour tự túc **4 Giờ / 6 Giờ / 8 Giờ** tại Cam Ranh – Nha Trang kèm mốc giờ an toàn bắt buộc quay về cảng.
  5. **Thẻ nói** (`PhraseCards.jsx`): Các câu tiếng Việt khổ lớn kèm phiên âm quốc tế, bản dịch EN/ZH/KR và phát âm mẫu qua **Web Speech API** (`src/utils/speech.js`).
  6. **Đổi tiền** (`CurrencyCalc.jsx`): Quy đổi 2 chiều ngoại tuyến giữa `VND` và `USD`, `CNY`, `KRW` (`src/utils/currency.js`).
  7. **An toàn & SOS** (`SafetySosPanel.jsx`): **Bảng gọi khẩn cấp SOS 24/7** (gọi nhanh `113`/`114`/`115`, hotline cảng từ CMS, mở thẻ hồi cảng) và **Báo cáo an toàn kèm chụp ảnh hiện trường (tự nén Canvas) + định vị GPS tự động** gửi Realtime về `/admin`.
  8. **Khảo sát** (`FeedbackForm.jsx`): Đánh giá nhanh 30 giây bằng biểu tượng cảm xúc theo 3 tiêu chí, góp ý ngắn và lưu cục bộ.
- **Thanh dock đáy & Modal khẩn cấp (`BottomBar.jsx`, `EmergencyModal.jsx`)**: Luôn cố định trên mọi Tab với nút kích hoạt thẻ toàn màn hình *"LÀM ƠN ĐƯA TÔI VỀ CẢNG QUỐC TẾ CAM RANH"* và danh bạ hotline SOS.

### B. Giao diện Quản trị Toàn phần (`/admin`)
- **Xác thực Mã PIN Quản trị (`AdminPinGate.jsx`, `src/utils/adminAuth.js`)**: Khóa truy cập `/admin` bằng mã PIN (băm SHA-256 có salt, không lưu plaintext), hỗ trợ bàn phím số cảm ứng & bàn phím vật lý, ghi nhớ phiên **8 giờ** trên thiết bị (`LocalStorage`, tự thu hồi khi đổi PIN từ thiết bị khác qua Supabase Realtime), nút **Khóa nhanh** trên Header và cơ chế **tạm khóa 30 giây khi nhập sai 5 lần liên tiếp**.
- **Tab 1 (`Tab1Ship.jsx`)**: Cập nhật tên tàu, cầu bến, thời tiết, giờ cập/All Aboard/rời cảng, Wi-Fi và công tắc biểu ngữ cảnh báo khẩn cấp.
- **Tab 2 (`Tab2Logistics.jsx`)**: Quản lý hướng dẫn xe bus đoàn, lịch chạy xe Shuttle và thêm/sửa/xóa bảng giá hãng Taxi.
- **Tab 3 (`Tab3MapPoi.jsx`)**: Quản lý điểm tiện ích POI với cơ chế **click trực tiếp lên ảnh bản đồ `/crip-map.png`** để tự động gán tọa độ `X%`, `Y%` và chọn danh mục/icon.
- **Tab 4 (`Tab4Itinerary.jsx`)**: Biên tập lịch trình khám phá 4h / 6h / 8h, các điểm dừng và cảnh báo giờ quay về cảng.
- **Tab 5 (`Tab5Phrases.jsx`)**: Quản lý bộ thẻ giao tiếp tiếng Việt và cập nhật tỷ giá hối đoái (`USD`, `CNY`, `KRW`).
- **Tab 6 (`Tab6Emergency.jsx`)**: Quản lý (thêm/sửa/xóa) bảng hotline cứu hộ SOS 24/7 và nội dung thẻ *"Đưa tôi về Cảng"*.
- **Tab 7 (`Tab7Dictionary.jsx`)**: Biên tập từ điển giao diện đa ngôn ngữ (key–value cho `VI`, `EN`, `ZH`, `KR`).
- **Tab 8 (`Tab8DataOps.jsx`)**: Tiếp nhận và xử lý **Báo cáo An toàn hiện trường (Ảnh + GPS)** đồng bộ Realtime từ Supabase (phóng to ảnh, mở Google Maps, chuyển trạng thái *Mới / Đang xử lý / Đã xử lý*, huy hiệu đếm trên `AdminTabs.jsx`); **Đổi mã PIN quản trị** (4–8 chữ số, đồng bộ Supabase Cloud); xem phản hồi khảo sát, **Xuất/Nhập file JSON** và **Khôi phục mặc định**.

### C. Supabase Cloud, Realtime Đa thiết bị & PWA Ngoại tuyến
- **Lưu trữ tập trung Supabase (`@supabase/supabase-js`)**: Kết nối bảng `public.app_config` (dòng `id = 1`, cột `data`) tại `src/utils/storage.js`.
  - Khi tải `/` hoặc `/admin`: Ưu tiên đọc dữ liệu từ `app_config (id = 1)`. Nếu bảng đang trống, tự động trộn và đẩy dữ liệu khởi tạo từ `crip-config.json` + `src/data/defaultConfig.js` lên `id = 1`.
  - Khi bấm **Lưu** ở `/admin`: `upsert` trực tiếp lên `app_config (id = 1)`, đồng thời hiển thị thanh trạng thái **Supabase Cloud / Realtime: LIVE** trên `AdminPage.jsx`.
- **Đồng bộ Realtime đa thiết bị**: Lắng nghe `postgres_changes` của Supabase Realtime (`table: app_config`, `filter: id=eq.1`) kết hợp `CustomEvent` + `storage` event để mọi máy tính và điện thoại mở `/` tự động cập nhật ngay lập tức không cần reload.
- **Offline PWA**: Giữ nguyên bộ nhớ đệm `LocalStorage` (`CRIP_CONFIG_V1`) làm lớp fallback ngoại tuyến khi mất mạng; cấu hình `public/manifest.json` và `public/sw.js` (chiến lược Cache-First cho tài nguyên tĩnh bao gồm `/crip-map.png`, bỏ qua cache cho request `supabase.co`).
- **Cấu hình sao lưu mẫu**: Có sẵn tệp `crip-config.json` tại thư mục gốc để kiểm thử nhập/xuất dữ liệu thực tế.

---

## 4. Cấu trúc Dự án Hiện tại

```text
CRIP-Smart-Guide/
├── .specify/                      # Spec Kit: constitution, templates, scripts, workflows
│   ├── memory/constitution.md
│   ├── scripts/powershell/
│   ├── templates/
│   └── workflows/
├── specs/001-crip-smart-guide/    # Bộ đặc tả chi tiết dự án
│   ├── spec.md
│   ├── plan.md
│   ├── tasks.md
│   ├── data-model.md
│   ├── research.md
│   ├── quickstart.md
│   ├── checklists/requirements.md
│   └── contracts/
│       ├── pwa-contract.md
│       └── storage-contract.md
├── public/
│   ├── crip-map.png               # Sơ đồ mặt bằng nhà ga cảng (đang sử dụng)
│   ├── manifest.json              # Web App Manifest (PWA)
│   ├── sw.js                      # Service Worker cache ngoại tuyến
│   └── images/
│       ├── crip-logo.svg
│       └── terminal-map.svg
├── src/
│   ├── main.jsx                   # Entry point & đăng ký Service Worker
│   ├── App.jsx                    # Router chính (/ và /admin)
│   ├── index.css                  # Tailwind directives & global styles
│   ├── context/
│   │   ├── ConfigContext.jsx      # State cấu hình CMS & helper dịch t()
│   │   └── LanguageContext.jsx    # State 4 ngôn ngữ (VI/EN/ZH/KR)
│   ├── data/
│   │   └── defaultConfig.js       # Hạt giống dữ liệu gốc 100% CMS
│   ├── utils/
│   │   ├── storage.js             # Supabase (app_config) + Realtime + LocalStorage fallback & JSON I/O
│   │   ├── adminAuth.js           # Xác thực Mã PIN (SHA-256 + fallback JS), phiên 8h & khóa tạm 30s/5 lần
│   │   ├── speech.js              # Phát âm tiếng Việt (Web Speech API)
│   │   └── currency.js            # Quy đổi tiền tệ ngoại tuyến
│   ├── pages/
│   │   ├── PassengerPage.jsx      # Giao diện Hành khách (/) hiển thị theo 8 Tab chức năng
│   │   └── AdminPage.jsx          # Giao diện Quản trị (/admin) kèm cổng PIN, Khóa nhanh & trạng thái Realtime
│   └── components/
│       ├── common/                # Header, BottomBar, EmergencyModal
│       ├── passenger/             # PassengerTabs, ShipStatusCard, WifiBanner, LogisticsFlow,
│       │                          # TerminalMap, ItineraryList, PhraseCards, CurrencyCalc,
│       │                          # SafetySosPanel, FeedbackForm
│       └── admin/                 # AdminPinGate, AdminTabs, Tab1Ship .. Tab8DataOps
├── crip-config.json               # Tệp cấu hình JSON sao lưu mẫu
├── vercel.json                    # Cấu hình SPA rewrite (/(.*) -> /index.html) cho Vercel
├── .env.example                   # Mẫu biến môi trường tùy chọn cho Supabase
├── README.md                      # Hướng dẫn khởi chạy & đồng bộ đa máy
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── PROGRESS.md                    # Tài liệu tổng hợp tiến độ dự án
```

---

## 5. Hướng dẫn Chạy Cục bộ

```bash
# Cài đặt dependencies (nếu cần)
npm install

# Khởi chạy môi trường phát triển (http://localhost:5173)
npm run dev

# Build bản production (thư mục dist/)
npm run build

# Xem trước bản production cục bộ
npm run preview
```

> Lưu ý trên Windows PowerShell: nếu gặp lỗi ExecutionPolicy khi chạy `npm`, dùng `npm.cmd run dev` hoặc chạy một lần `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser`.

---

## 6. Nhật ký Cập nhật (Changelog)

### 2026-11-25
- **Thiết lập môi trường máy mới & GitHub (`02c8ac3`)**: Cài đặt Node.js LTS v26.13.1, kiểm thử `npm run build` & Vite dev server, khởi tạo Git nhánh `main`, tạo `PROGRESS.md` và đẩy toàn bộ dự án (kèm `.specify/`, `specs/`) lên `https://github.com/namdh2snp/crip-smart-guide`.
- **Nâng cấp lưu trữ Supabase Cloud & Realtime (`a719a1c`)**:
  - Cài `@supabase/supabase-js` và kết nối bảng `public.app_config` (`id = 1`, cột `data`).
  - Tự động đọc từ Supabase khi mở `/` hoặc `/admin`; tự khởi tạo dữ liệu mẫu từ `crip-config.json` + `defaultConfig.js` nếu bảng đang trống.
  - Ghi trực tiếp lên `app_config (id = 1)` khi lưu ở `/admin`, bật Supabase Realtime (`SUBSCRIBED`) đồng bộ tức thời sang mọi thiết bị mở `/`, đồng bộ state 8 tab Admin, thêm thanh trạng thái Cloud/Realtime trên `AdminPage.jsx`, và giữ `LocalStorage` + `sw.js` hoạt động ngoại tuyến.
- **Cấu hình Deploy Vercel (`692dddf`)**: Thêm `vercel.json` cấu hình rewrite mọi đường dẫn về `/index.html` để tránh lỗi 404 khi truy cập trực tiếp `/admin`.
- **Tái cấu trúc giao diện Hành khách theo Tab (`00ddbdf`)**:
  - Tạo thanh Tab cố định `PassengerTabs.jsx` chia các chức năng độc lập, bổ sung khóa từ điển 4 ngôn ngữ (`navShip`–`navFeedback`) trong `defaultConfig.js` và hiển thị cảnh báo khẩn cấp xuyên suốt mọi Tab.
- **Bổ sung Báo cáo An toàn (Chụp ảnh + GPS) & Bảng gọi khẩn cấp SOS 24/7 (`3833b62`)**:
  - Xây dựng `SafetySosPanel.jsx` tích hợp Tab thứ 8 (**An toàn & SOS**): Bảng gọi SOS 24/7 1 chạm (`113`/`114`/`115`, hotline cảng từ CMS, nút thẻ hồi cảng) và biểu mẫu báo cáo an toàn kèm chụp ảnh camera/thư viện (tự nén Canvas), định vị GPS tự động (kèm link Google Maps), phân loại sự cố & mức độ khẩn cấp đa ngôn ngữ VI/EN/ZH/KR.
  - Bổ sung API `submitSafetyReport`, `updateSafetyReportStatus`, `deleteSafetyReport` đồng bộ Realtime qua Supabase `app_config (id = 1)` (có cơ chế dự phòng chống tràn bộ nhớ `LocalStorage`).
  - Nâng cấp `/admin`: thêm bảng quản lý Báo cáo An toàn (phóng to ảnh, mở Google Maps, đổi trạng thái xử lý) ở `Tab8DataOps.jsx`, thêm huy hiệu số báo cáo mới trên `AdminTabs.jsx`, thêm chức năng thêm/xóa Hotline ở `Tab6Emergency.jsx`, và sửa lỗi thiếu import `ShieldAlert` trong `EmergencyModal.jsx`.
- **Hoàn thiện chuyển đổi sang Dự án Remote-Synced đa máy (`9a4de2c`)**:
  - Chuyển nốt dữ liệu **Khảo sát hành khách (`feedbacks`)** từ `LocalStorage` cục bộ lên đồng bộ **Supabase Cloud + Realtime** (`app_config id = 1`), bảo đảm 100% dữ liệu (Cấu hình + Báo cáo An toàn + Khảo sát) đồng bộ mọi máy.
  - Cập nhật Hiến pháp dự án `.specify/memory/constitution.md` lên **v1.1.0** phản ánh kiến trúc Remote-Synced (GitHub + Supabase + Vercel + Offline PWA).
  - Bổ sung `README.md` và `.env.example` hướng dẫn quy trình `git clone` / `git pull` / `git push` để làm việc liền mạch trên nhiều máy tính.
- **Cài đặt Mã PIN truy cập hệ thống quản trị (`/admin`) (`22927fd`)**:
  - Xây dựng tầng xác thực `src/utils/adminAuth.js` (băm SHA-256 có salt kèm fallback thuần JS cho mạng LAN/HTTP, không lưu plaintext PIN) và màn hình khóa `src/components/admin/AdminPinGate.jsx` (bàn phím số cảm ứng + hỗ trợ gõ phím vật lý).
  - Ghi nhớ phiên quản trị **8 giờ** trên thiết bị (`LocalStorage`), tự động thu hồi phiên trên các thiết bị khác khi đổi PIN qua Supabase Realtime, tích hợp nút **Khóa nhanh** trên Header của `AdminPage.jsx`, và khóa tạm **30 giây** khi nhập sai **5 lần liên tiếp**.
  - Bổ sung mục **8.2 Bảo mật & Đổi mã PIN quản trị** trong `Tab8DataOps.jsx` (cho phép đổi PIN 4–8 chữ số đồng bộ Supabase Cloud) và giữ nguyên mã PIN khi khôi phục dữ liệu mặc định hoặc nhập file backup cũ.

### 2026-12-22
- **Chuẩn hóa đa ngôn ngữ toàn diện (`VI` / `EN` / `ZH` / `KR`) (`385142a`)**:
  - Loại bỏ toàn bộ chuỗi tiếng Việt hardcode trên giao diện hành khách (`PassengerPage`, `ShipStatusCard`, `WifiBanner`, `LogisticsFlow`, `TerminalMap`, `ItineraryList`, `PhraseCards`, `CurrencyCalc`, `FeedbackForm`, `SafetySosPanel`, `EmergencyModal`, `BottomBar`, `PassengerTabs`).
  - Bổ sung tiện ích `src/utils/i18n.js` (`pickLocalized`, `localizeBerth`, `localizeTaxiCompany`, `localizeTaxiFare`, `formatDurationLabel`), mở rộng từ điển 4 ngôn ngữ trong `defaultConfig.js`, nâng cấp gộp sâu `dictionary` trong `storage.js` và định dạng tiền tệ theo ngôn ngữ trong `currency.js`.
  - Nâng cấp biểu mẫu nhập đủ 4 ngôn ngữ tại `/admin` (`Tab1Ship`, `Tab2Logistics`, `Tab3MapPoi`, `Tab4Itinerary`, `Tab6Emergency`) và nâng phiên bản cache Service Worker (`public/sw.js` → `crip-smart-guide-v2`).
- **Tích hợp Chatbot Trợ lý AI Hành khách trên Tab 1 & Tab 9 Huấn luyện AI trong `/admin` (`9a571cc`)**:
  - Tạo Vercel Serverless Function `api/chat.js` kết nối **Google Gemini API (`gemini-2.5-flash`) + Google Search Grounding** (trả lời tự động theo thông tin mới nhất trên mạng kèm trích dẫn nguồn, ưu tiên dữ liệu chính thức Cảng & Kho tri thức Admin huấn luyện), cập nhật `vercel.json` loại trừ `/api/` khỏi SPA rewrite và `public/sw.js` (`v3`) bỏ qua cache `/api/`.
  - Xây dựng bộ máy lai `src/utils/chatbot.js` hỗ trợ tự động fallback ngoại tuyến/cục bộ theo Kho tri thức Admin + dữ liệu CMS trực tiếp (tàu, All Aboard, Wi-Fi, Shuttle, Taxi, bản đồ, lịch trình, tỷ giá, SOS).
  - Xây dựng thẻ Chatbot gọn mở rộng mượt `src/components/passenger/PortAiChatbot.jsx` ngay dưới `WifiBanner` trong Tab 1 (câu hỏi gợi ý 1 chạm, gắn huy hiệu nguồn trả lời, 100% đa ngôn ngữ `VI/EN/ZH/KR`).
  - Xây dựng **Tab 9 (`src/components/admin/Tab9Chatbot.jsx`)** trong `/admin`: bật/tắt Chatbot & tra cứu Google Search, chỉnh System Prompt, tên/lời chào 4 ngôn ngữ, CRUD câu hỏi gợi ý, CRUD Kho tri thức Q&A huấn luyện (từ khóa + câu hỏi + câu trả lời 4 ngôn ngữ) và khung kiểm thử trực tiếp.

### 2026-12-24
- **Nâng cấp Sơ đồ POI (Icon tùy chỉnh & Ảnh thực tế), Lịch trình (Bản đồ, Địa chỉ, Bộ ảnh & Tóm tắt) và Bản đồ dẫn đường SOS (`82c5b42`)**:
  - **Sơ đồ nhà ga (`TerminalMap.jsx`, `Tab3MapPoi.jsx`, `src/utils/poiIcons.js`)**: Bổ sung bộ chọn trực quan 18 icon + tùy chọn tải/dán ảnh icon riêng hiển thị ngay trên bản đồ; khi chạm vào icon hiển thị **hình ảnh thực tế của địa điểm** kèm chế độ phóng to toàn màn hình.
  - **Lịch trình gợi ý (`ItineraryList.jsx`, `Tab4Itinerary.jsx`, `src/utils/maps.js`)**: Tích hợp **bản đồ hướng dẫn tuyến tham quan** & nút mở toàn bộ lộ trình Google Maps, hiển thị **địa chỉ cụ thể** & khoảng cách từ cảng cho từng điểm dừng; bấm chọn địa điểm mở hộp chi tiết gồm **thư viện nhiều hình ảnh**, **tóm tắt sơ lược 4 ngôn ngữ**, bản đồ vị trí và nút sao chép địa chỉ / chỉ đường 1 chạm.
  - **Bản đồ dẫn đường SOS (`SafetySosPanel.jsx`, `EmergencyModal.jsx`, `Tab6Emergency.jsx`)**: Bổ sung cấu hình `sosDestination` trong Admin Tab 6 (tên 4 ngôn ngữ, địa chỉ, tọa độ GPS + nút lấy GPS hiện tại, ảnh thực tế, hướng dẫn di chuyển, xem trước bản đồ) hiển thị bản đồ hướng dẫn trực tiếp & nút dẫn đường 1 chạm trên Tab SOS và Modal khẩn cấp.
  - Bổ sung bộ 12 ảnh địa điểm ngoại tuyến trong `public/images/places/`, hỗ trợ nén ảnh tải lên qua `src/utils/imageUpload.js`, gộp tương thích ngược dữ liệu Supabase trong `storage.js` và nâng cache PWA `public/sw.js` lên `v4`.
- **Trình chỉnh sửa trực tiếp Icon & Ảnh thực tế ngay trên trang Quản trị (`/admin`)**:
  - Xây dựng trình chỉnh sửa ảnh tương tác trên Canvas `src/components/admin/AdminImageEditorModal.jsx` (kéo căn khung, thu phóng 100%–300%, xoay trái/phải 90°, lật ngang; khung cắt tròn 1:1 cho Icon bản đồ và khung 16:9 cho Ảnh thực tế).
  - Nâng cấp `Tab3MapPoi.jsx` & `TerminalMap.jsx`: chỉnh trực tiếp **màu nền/viền Icon** (8 màu + bảng màu tự do), **kích thước Icon** (`Nhỏ`/`Vừa`/`Lớn`), **chụp Camera / tải ảnh / cắt tròn Icon**, **quản lý nhiều ảnh thực tế cho mỗi POI** (chụp Camera, tải ảnh + cắt sửa, chọn nhanh từ 12 ảnh mẫu có sẵn, đặt ảnh chính, xóa) cùng **khung xem trước thẻ hành khách trực tiếp** và nút Lưu nhanh ngay đầu trang.
  - Tích hợp chụp Camera & cắt/xoay ảnh trực tiếp bằng `AdminImageEditorModal` vào cả `Tab4Itinerary.jsx` và `Tab6Emergency.jsx` (`643f759`).

### 2026-12-28
- **Rà soát triệt để đa ngôn ngữ (`VI` / `EN` / `ZH` / `KR`) & Chuẩn hóa tuyến đường đi từ ngoài vào Cảng Quốc tế Cam Ranh**:
  - **Đa ngôn ngữ toàn diện không còn chuỗi tiếng Việt sót ở `EN/ZH/KR`**:
    - Bổ sung `localizeAddress` & `romanizeVietnamese` trong `src/utils/i18n.js`, chuyển toàn bộ địa chỉ 6 điểm tham quan và `sosDestination.address` sang đa ngôn ngữ 4 thứ tiếng trong `defaultConfig.js`, `ItineraryList.jsx`, `SafetySosPanel.jsx`, `Tab4Itinerary.jsx` và `Tab6Emergency.jsx`.
    - Chuẩn hóa `EmergencyModal.jsx` hiển thị tiêu đề, địa chỉ cảng và lời nhắc theo đúng ngôn ngữ hành khách đang chọn; tách riêng khung tiếng Việt có gắn nhãn rõ ràng để đưa cho tài xế taxi Việt Nam khi dùng `EN/ZH/KR`.
    - Gắn tham số ngôn ngữ `&hl=` (`vi`, `en`, `zh-CN`, `ko`) cho toàn bộ khung nhúng Google Maps trong `src/utils/maps.js`; bản địa hóa cảnh báo Web Speech API trong `src/utils/speech.js` và nhãn tiếng Việt trong `PhraseCards.jsx`.
  - **Cập nhật tuyến đường quy định từ bên ngoài vào Cảng Quốc tế Cam Ranh**:
    - Chuẩn hóa tọa độ điểm đầu vào Bán đảo (`12.020253, 109.215189`) và tọa độ Cảng Quốc tế Cam Ranh (`11.882204, 109.226772`) cùng đường link tuyến đường chính thức trong `src/utils/maps.js`, `src/data/defaultConfig.js` và tự động nâng cấp dữ liệu tọa độ cũ trong `src/utils/storage.js`.
    - Nâng cấp bản đồ nhúng & nút dẫn đường tại `SafetySosPanel.jsx`, `EmergencyModal.jsx`, `ItineraryList.jsx` (lộ trình đi & về cảng bắt buộc đi qua điểm đầu vào `12.020253, 109.215189`) và hỗ trợ cấu hình đầy đủ điểm đầu vào/điểm đến trên `Tab6Emergency.jsx`.
    - Nâng phiên bản cache PWA `public/sw.js` lên `crip-smart-guide-v5` (`0890fbc`).
- **Hỗ trợ nhiều tàu cập cảng cùng lúc & Tàu cập cảng qua đêm (Tab 1 Hành khách & Admin)**:
  - Xây dựng bộ tiện ích `src/utils/ships.js` (`getActiveShips`, `isShipOvernight`, `getStayNights`, `computeAllAboardCountdown`, `formatShortDate`) và mở rộng schema `ships[]` trong `defaultConfig.js` & `storage.js` (tương thích ngược hoàn toàn với `config.ship` cũ trên Supabase).
  - Nâng cấp `Tab1Ship.jsx`: thêm/xóa/đặt tàu chính cho **nhiều tàu cập cảng đồng thời** (chọn nhanh Cầu Bến 01 / Cầu Bến 02 / Khu neo đậu Tender), bật/tắt **Cập cảng qua đêm (Overnight)** với bộ chọn Ngày + Giờ (Cập cảng / All Aboard / Rời cảng), tự tính số đêm lưu trú, ghi chú qua đêm 4 ngôn ngữ và tách riêng khối Thời tiết chung của Cảng.
  - Nâng cấp `ShipStatusCard.jsx`: tự động hiển thị **bộ chuyển tàu 1 chạm** khi có từ 2 tàu trở lên (lưu lựa chọn theo thiết bị, tự đồng bộ tên tàu vào báo cáo `SafetySosPanel.jsx` và nhắc 60 phút riêng từng tàu), hiển thị huy hiệu **Cập cảng qua đêm**, lịch Cập/Rời kèm ngày, đồng hồ đếm ngược **4 ô (Ngày / Giờ / Phút / Giây)** chuẩn theo ngày giờ All Aboard và hộp lưu ý qua đêm 4 ngôn ngữ.
  - Cập nhật Chatbot (`src/utils/chatbot.js`, `api/chat.js`) trả lời đầy đủ tất cả các tàu đang cập cảng + thông tin qua đêm, mở rộng `localizeBerth` (`i18n.js`) cho Khu neo đậu/Tender và nâng cache PWA `public/sw.js` lên `v6` (`a317cad`).

### 2026-12-30
- **Khắc phục triệt để phát âm Thẻ nói (`PhraseCards`) trên mọi thiết bị & Cập nhật Logo chính thức Cảng Quốc tế Cam Ranh**:
  - **Phát âm Thẻ nói 2 tầng ổn định (`api/tts.js`, `src/utils/speech.js`, `PhraseCards.jsx`)**:
    - Tạo Vercel Serverless Endpoint `api/tts.js` (`GET /api/tts?text=...&lang=vi`) trả về luồng âm thanh MP3 giọng Việt chuẩn (cache 7 ngày), giúp phát âm mượt trên iOS Safari, Android Chrome, Zalo/WeChat/KakaoTalk và máy tính kể cả khi thiết bị khách du lịch chưa cài gói giọng đọc tiếng Việt.
    - Viết lại `src/utils/speech.js` kích hoạt `Audio.play()` đồng bộ trong sự kiện chạm (tương thích chính sách autoplay của iOS Safari), tự động fallback sang Web Speech API đã khắc phục lỗi `cancel()` nuốt âm trên Chrome/Safari, ghim tham chiếu utterance chống GC, thêm bộ hẹn giờ giám sát (`startWatchdog` + `safetyTimer`) chống kẹt trạng thái *"Đang phát..."* và hàm `stopSpeech()`.
    - Nâng cấp `PhraseCards.jsx`: chạm trực tiếp vào toàn bộ thẻ hoặc nút **Nghe / Dừng phát**, bổ sung chế độ **Phóng to toàn màn hình (Full Screen)** khổ lớn kèm nút phát âm để đưa trực tiếp cho tài xế/người bản địa xem, thay `window.alert()` bằng thông báo nội tuyến đa ngôn ngữ `VI/EN/ZH/KR`.
  - **Cập nhật Logo chính thức Cảng Quốc tế Cam Ranh (`TAN CANG - PETRO CAM RANH / CAM RANH INTERNATIONAL PORT`)**:
    - Xuất 2 bản tối ưu từ file gốc `DƯƠNG_BẢN_CHUYỂN_SẮC.png`: logo ngang sắc nét `public/images/crip-logo.png` (`1200×333`) và biểu tượng vuông `public/images/crip-icon.png` (`512×512`).
    - Cập nhật hiển thị đồng bộ trên `Header.jsx` (khung nền trắng bo góc nổi bật trên thanh Navy), `AdminPage.jsx`, `AdminPinGate.jsx`, favicon + `apple-touch-icon` (`index.html`), icon PWA (`public/manifest.json`) và nâng cache `public/sw.js` lên `crip-smart-guide-v7` (`23e174b`).
- **Triển khai Kênh Chat Trực Tiếp SOS 2 chiều (Supabase Realtime + Cảnh báo Telegram tự động + Nút chuyển nhanh WhatsApp/Zalo)**:
  - Tạo schema SQL chuyên biệt `supabase/sos_chat.sql` (`sos_chat_sessions` & `sos_chat_messages`, bật Realtime & RLS) cùng tầng dữ liệu hai chế độ `src/utils/sosChat.js` (tự động dùng bảng riêng khi đã chạy SQL hoặc dự phòng tức thì trên `app_config.sosChatSessions`).
  - Tạo Vercel Serverless Endpoint `api/sos-notify.js`: tự động bắn thông báo SOS kèm tên tàu, ngôn ngữ, GPS, link mở thẳng phiên chat `/admin?tab=dataops&session=...` về Telegram (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) và hỗ trợ tự động dịch 2 chiều 4 ngôn ngữ (khi có `GEMINI_API_KEY`) + nút gửi thử kiểm tra kết nối.
  - Xây dựng giao diện hành khách `src/components/passenger/SosLiveChat.jsx` nhúng ngay trong Tab **An toàn & SOS** (`SafetySosPanel.jsx`): nhắn tin 2 chiều đa ngôn ngữ `VI/EN/ZH/KR`, câu mẫu khẩn cấp 1 chạm, đính kèm tọa độ GPS, và 2 nút mở thẳng **WhatsApp (`wa.me`)** / **Zalo (`zalo.me`)** điền sẵn nội dung + GPS.
  - Bổ sung mục **6.4 Cấu hình Chat SOS, WhatsApp, Zalo & Kiểm tra Telegram** tại `Tab6Emergency.jsx`, **Hộp thư Chat SOS 2 chiều (`AdminSosChatInbox.jsx`)** tại đầu `Tab8DataOps.jsx`, hỗ trợ mở thẳng phiên chat qua query `?tab=dataops&session=...` tại `AdminPage.jsx`, cộng dồn huy hiệu tin nhắn chưa đọc tại `AdminTabs.jsx` và nâng cache PWA `public/sw.js` lên `v8` (`6a02496`, `32e5bc8`).
- **Nâng cấp xử lý nhiều hành khách nhắn SOS đồng thời (Multi-Passenger Concurrency & Triage)**:
  - Mở rộng `supabase/sos_chat.sql` (thêm idempotent `priority`, `assigned_to`, index sắp xếp ưu tiên) kèm cơ chế tương thích ngược an toàn trên `src/utils/sosChat.js` nếu DB chưa chạy lại SQL.
  - Tự động phân loại 3 mức độ ưu tiên 4 ngôn ngữ (`classifySosPriority`: 🚨 Khẩn cấp y tế/an ninh/thất lạc người → 🟠 Ưu tiên cao lỡ xe/taxi/hộ chiếu → 🔵 Thường), chống spam Telegram theo phiên 25 giây (riêng ca khẩn cấp báo ngay) và gắn tiêu đề mức độ ưu tiên trong `api/sos-notify.js`.
  - Nâng cấp `AdminSosChatInbox.jsx`: thanh nhận dạng ca trực nhiều nhân viên, nút **Nhận xử lý / Nhả ca** (`assigned_to`) chống trả lời trùng, thanh lọc nhanh (*Tất cả / 🚨 Khẩn cấp / Chưa đọc / Chưa nhận / Đang mở / Đã xử lý*), lọc theo **Tên tàu**, tìm kiếm nhanh, **6 câu trả lời mẫu 1 chạm soạn sẵn 4 ngôn ngữ (`VI/EN/ZH/KR`)**, và chuông báo Web Audio tự động cho tin mới.
  - Nâng cấp `SosLiveChat.jsx`: hiển thị thông báo tự động xác nhận tiếp nhận (Auto-Acknowledge 4 ngôn ngữ) khi khách đang chờ và huy hiệu trực tiếp khi đã có trực ban nhận xử lý; nâng cache `public/sw.js` lên `v9` (`451d0aa`).
  - Tích hợp đồng bộ khung **Chat hỗ trợ trực tiếp SOS (`<SosLiveChat compact />`)** vào cả **Modal nút SOS đỏ (`EmergencyModal.jsx`)** bên cạnh Tab **An toàn & SOS (`SafetySosPanel.jsx`)**, dùng tên kênh Realtime riêng theo từng phiên mount trong `sosChat.js` để không xung đột khi mở song song và nâng cache `public/sw.js` lên `v10` (`b2426b4`).
- **Chuyển đổi hoàn toàn kênh cảnh báo SOS từ Telegram sang Discord Webhook & Gỡ bỏ toàn bộ mã nguồn/cấu hình Telegram**:
  - Viết lại `api/sos-notify.js` gửi thẻ **Discord Embed** phân màu trực quan theo mức độ ưu tiên (Đỏ `#E63946` + `@here` cho 🚨 Khẩn cấp, Vàng `#F59E0B` cho 🟠 Ưu tiên cao, Xanh ngọc `#00A896` cho 🆘 Thường) qua biến môi trường `DISCORD_WEBHOOK_URL` (hỗ trợ nhiều kênh phân tách bằng dấu phẩy), kèm dịch tiếng Việt tự động, link Google Maps GPS và link bấm 1 chạm mở thẳng phiên chat `/admin?tab=dataops&session=...`.
  - Gỡ bỏ triệt để toàn bộ biến, hàm, giao diện và cấu hình liên quan tới Telegram tại `api/sos-notify.js`, `src/utils/sosChat.js`, `src/data/defaultConfig.js`, `src/utils/storage.js`, `src/components/passenger/SosLiveChat.jsx`, `src/components/passenger/SafetySosPanel.jsx`, `src/components/admin/Tab6Emergency.jsx` (thay bằng nút **Gửi thử tin Discord**) và `.env.example`; nâng cache PWA `public/sw.js` lên `v11` (`825f6ff`).
- **Phân quyền Cổng Trực ban riêng (`/staff`) với 2 tài khoản ca trực & Mã PIN 6 số riêng biệt**:
  - Tạo tầng xác thực `src/utils/staffAuth.js` (băm SHA-256 có salt theo từng tài khoản, bắt buộc PIN 6 chữ số, khóa tạm 30 giây khi sai 5 lần, tự động thu hồi phiên qua Supabase Realtime khi Admin khóa tài khoản hoặc đổi PIN) cùng 2 tài khoản mặc định trong `defaultConfig.js`: **An ninh Cảng** (`staff-security`) và **Trực điều hành** (`staff-ops`).
  - Xây dựng giao diện đăng nhập `src/components/staff/StaffPinGate.jsx` (chọn loại tài khoản ca trực + nhập mã PIN 6 số) và trang riêng `src/pages/StaffPage.jsx` tại đường dẫn `/staff` (`src/App.jsx`): chỉ cấp quyền **nhận xử lý / trả lời Chat trực tiếp SOS** (tự khóa cứng tên tài khoản, không có nút xóa lịch sử) và **xem/cập nhật trạng thái Báo cáo An toàn**, hoàn toàn tách biệt khỏi 9 Tab cấu hình web của `/admin`.
  - Bổ sung mục **8.2B Quản lý Tài khoản Ca trực (`src/components/admin/AdminStaffAccounts.jsx`)** trong `Tab8DataOps.jsx` (sao chép link `/staff`, tạo thêm tài khoản, đổi PIN 6 số riêng, khóa/mở khóa, bật/tắt quyền Báo cáo An toàn), cập nhật link trực tiếp `/staff?session=...` trong thẻ thông báo Discord (`api/sos-notify.js`) và nâng cache `public/sw.js` lên `v12`.







