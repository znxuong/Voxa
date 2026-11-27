# Voxa — Voice & Chat Desktop App

Ứng dụng **thoại nhóm (Voice) & nhắn tin P2P** siêu nhẹ cho Windows, xây dựng bằng **Tauri v2 + React + TypeScript + WebRTC + AI Denoise (WASM AudioWorklet)**.

- **Mục tiêu cốt lõi:** Chỉ tập trung vào **Voice & Chat** (không tính năng cồng kềnh), âm thanh trong – rõ – không rè, tiêu tốn rất ít RAM/CPU, và đóng gói thành bộ cài **1 chạm (`.exe`)** tự động cài phần mềm nền còn thiếu cho bạn bè.
- **Repository:** https://github.com/znxuong/Voxa
- **Tác giả / Bản quyền hiển thị trong app:** `© zcwws - Văn Cường`

---

## 1. Tải bản cài đặt Windows cho người dùng cuối

Tải trực tiếp bộ cài NSIS 64-bit (`Voxa_1.0.0_x64-setup.exe`, dung lượng `4,875,096` bytes):
- Trong repo: [releases/Voxa_1.0.0_x64-setup.exe](releases/Voxa_1.0.0_x64-setup.exe)
- Link tải trực tiếp: https://raw.githubusercontent.com/znxuong/Voxa/main/releases/Voxa_1.0.0_x64-setup.exe

Bộ cài cấu hình `installMode: "currentUser"`, tích hợp sẵn:
- **`embedBootstrapper` (`silent: true`)**: Tự tải & cài **Microsoft Edge WebView2 Runtime** âm thầm nếu máy bạn bè chưa có.
- **`bundleVCRuntime: true`**: Đóng gói kèm **Visual C++ Runtime** để chạy ngay không lỗi thiếu DLL.

---

## 2. Thống kê những gì đã hoàn thành (Tính đến hiện tại)

### Các cột mốc commit trên nhánh `main`
| Commit | Nội dung chính |
| --- | --- |
| `e36bc0d` | Khởi tạo Voxa Desktop App (Tauri v2 + PeerJS + WebAudio AI Noise Suppression + bộ cài Windows NSIS). |
| `8787305` | Dọn bỏ các component mẫu/cũ không còn sử dụng. |
| `04be855` | Sửa lỗi `getUserMedia` bật sớm khi mới mở app; thêm fallback cấu hình audio 48kHz; đóng gói font tiếng Việt offline. |
| `42967b3` | Thiết kế lại toàn bộ giao diện theo phong cách **Commercial Obsidian Desktop UI** gọn nhẹ, đổi sang font **Inter**, thêm logo SVG riêng, tinh chỉnh kích thước cửa sổ `1080x680` và build lại `.exe` mới nhất. |
| `489f56c` | Thêm tài liệu `README.md` chi tiết cho dev & AI bàn giao dự án. |
| `6656966` | Vá 4 lỗi WebRTC/VAD thực tế: đo ngưỡng VAD theo dải tần giọng nói (`computeSpeechLevel`), chuyển vòng lặp gate sang `setInterval` 30ms để thu tiếng bình thường khi thu nhỏ app/chơi game, luồng im lặng `createSilentAudioStream` cho máy không có mic vẫn nghe được cả phòng, và chống xung đột gọi chéo khi phòng có từ 3 người trở lên. |
| `1529d58` | Thêm nút **Hủy kết nối** ngay lập tức khi đang tìm/kết nối phòng (giảm timeout tìm kiếm xuống `12s`), tính năng **Đặt tên phòng & đổi tên phòng đồng bộ P2P**, và **Xóa từng phòng / Xóa hết lịch sử phòng gần đây**. |
| `fdbeda8` | Tinh chỉnh độ tương phản & chiều sâu giao diện (nền Slate `#111318`/`#16181F`/`#1A1D26`, nhấn `#3B82F6`, thanh trái `280px`, thanh trên `48px`, tách rõ ô đặt tên & nút Tạo phòng, thêm empty-state cho `Phòng gần đây`). |
| *(Mới nhất)* | Thiết kế lại cửa sổ **Cài đặt (`SettingsModal.tsx`)** dạng 2 cột desktop thương mại (`780x576`, menu trái `200px` chia 4 mục `Thiết bị & Thu giọng`, `Lọc ồn & Âm sắc`, `Kết nối & Mạng`, `Giao diện & Hệ thống`), thay các thẻ xanh kiểu AI bằng bảng dòng gọn với nút gạt `ToggleSwitch` và lưới lọc ồn `2x2` cân đối không cần cuộn. |

### Tổng hợp tính năng & kỹ thuật đã hoàn thiện

#### A. Giao diện Desktop thương mại (`Commercial Slate UI`)
- **Bố cục 2 vùng rõ ràng (`1080x680`, tối thiểu `860x560`):**
  - **Thanh trái cố định `280px` (`LeftSidebar.tsx`):** Thương hiệu Voxa + trạng thái (`Sảnh chờ` / `Đang nối` / `Live`), phần mở phòng với ô đặt tên tùy chọn + nút **Tạo phòng thoại mới** riêng biệt, phần **vào bằng mã 6 ký tự**, thẻ hủy kết nối khi đang chờ, danh sách thành viên đang thoại (chỉ báo vạch xanh đang nói, trạng thái Host, ping `ms`, nút Host **tắt mic từ xa / mời ra khỏi phòng**), quản lý **Duyệt người vào phòng** (`requireApproval`), danh sách **Phòng gần đây** (kèm thẻ trống hướng dẫn trực quan, đổi tên, xóa từng mục / xóa hết), thẻ hồ sơ cá nhân, mức RAM thực tế và dòng bản quyền `© zcwws - Văn Cường`.
  - **Khu vực chính (`VoiceStage.tsx`):**
    - **Thanh công cụ trên `48px`:** Chuyển tab `Thoại & Chat` / `Thành viên (N)` / `Âm thanh` (khi đang trong phòng), nút đổi nhanh chế độ lọc ồn, nút bật/tắt Mic, Deafen, Hủy kết nối / Rời/Đóng phòng.
    - **Sảnh chờ Studio Âm thanh & P2P:** Hiển thị thanh đo mức micro **LED 28 vạch**, nút **Kích hoạt Micro** (khởi tạo theo yêu cầu), **Nghe thử giọng (Loopback)**, chuyển nhanh **VAD / Push-to-Talk**, bảng chọn chế độ tách tạp âm AI và 3 thẻ thông số kết nối/tài nguyên.
    - **Khung phòng thoại & Chat:** Strip người tham gia nhỏ gọn ở trên (click để mở thanh trượt âm lượng riêng `0–200%` + nút tắt tiếng cục bộ), luồng tin nhắn gom nhóm rõ chữ theo tác giả, hỗ trợ **gửi ảnh / dán ảnh từ clipboard (`Ctrl+V`)** và phóng to ảnh lightbox (nhấn `ESC` để đóng).
- **Bảng màu & Typography:**
  - Nền Slate than chì dễ nhìn `#111318` / `#16181F` / `#1A1D26` với viền mảnh `#282D3B` và nhấn sáng cạnh trên (`surface-card`), màu nhấn Steel Blue `#3B82F6`, trạng thái mic `#22C55E` / `#EF4444` / `#F59E0B`, góc bo gọn `4px–8px`.
  - Đóng gói font **Inter** (`@fontsource/inter`, đủ bộ `latin` + `vietnamese` weights `400/500/600/700`) vào bundle offline (`dist/assets/`).
- **Đa ngôn ngữ:** Hỗ trợ Tiếng Việt (`vi`) và Tiếng Anh (`en`) qua `LanguageContext`.

#### B. Pipeline xử lý giọng nói & tách tạp âm (`src/audio/voicePipeline.ts`)
1. **Fallback cấp quyền Micro an toàn:** Không tự hỏi quyền micro khi mới mở app; chỉ khởi tạo khi vào phòng hoặc bấm test micro (`startMicCheck`). Thử theo thứ tự: đúng `deviceId` 48kHz mono -> cấu hình cơ bản -> `{ audio: true }` (tránh lỗi phần cứng không hỗ trợ `48000Hz` hoặc máy không có mic).
2. **Chuỗi AudioContext (`48kHz`, `latencyHint: 'interactive'`):**
   - `High-Pass BiquadFilter` (`85Hz`, `Q=0.707`): cắt ù điện, tiếng gió điều hòa, rung bàn.
   - **Neural Denoiser (WASM AudioWorklet từ `@sapphi-red/web-noise-suppressor`):**
     - `gtcrn`: **AI GTCRN** tách giọng mạnh, lọc tiếng quạt/phím cơ.
     - `rnnoise`: **AI RNNoise SIMD** siêu nhẹ CPU.
     - `webrtc`: Bộ lọc hệ thống trình duyệt/Windows.
     - `off`: Âm thanh thô.
     - *(Nếu thiết bị/WebView2 không nạp được AudioWorklet WASM, tự động fallback về `webrtc` để không mất tiếng.)*
   - `Anti-Clip Limiter` (`DynamicsCompressor`: threshold `-14dB`, knee `12`, ratio `4`, attack `3ms`, release `150ms`).
   - `AnalyserNode` (`fftSize: 256`, `smoothingTimeConstant: 0.45`) đặt trước gate để bắt đầu câu nói tức thì.
   - **Soft Noise Gate:** attack mượt `8ms`, release `45ms` giúp không cắt mất phụ âm đầu/cuối.
   - **Loopback Monitor Gain:** bật/tắt nghe thử giọng chính mình sau khi đã qua bộ lọc AI.
3. **Tinh chỉnh WebRTC SDP (`optimizeOpusSdp`):** Ép ưu tiên codec `opus/48000`, bật `useinbandfec=1`, tắt `usedtx=0`, mono (`stereo=0`, `sprop-stereo=0`), `maxaveragebitrate=64000`, `ptime=20`, `maxptime=20`.

#### C. Cơ chế kết nối P2P & theo dõi hệ thống (`src/hooks/useVoiceEngine.ts` + Rust)
- **PeerJS Mesh P2P:** Mã phòng 6 ký tự (prefix Peer ID `voxa-rm-`, guest prefix `voxa-u-`).
- **Ổn định đường truyền:** Danh sách **6 STUN servers** mặc định (`Google`, `Cloudflare`, `Nextcloud 443`, `Twilio`), tự giữ nhịp heartbeat signaling (`pingInterval: 4000`), đọc ping thực tế (`currentRoundTripTime` ms) & tỷ lệ mất gói (`packetLossPct`) mỗi chu kỳ qua `RTCPeerConnection.getStats()`, tự phục hồi ICE/signaling, hỗ trợ cấu hình thêm **TURN Relay Server** tùy chỉnh.
- **Đo tài nguyên thực tế (`src-tauri/src/lib.rs`):** Lệnh Tauri `get_system_stats` gọi Win32 `K32GetProcessMemoryInfo` (`psapi`) trả về `WorkingSetSize` thực tế (tiến trình chính release đạt khoảng `~13–19 MB` khi khởi chạy; tổng RAM gồm WebView2 rất thấp). Khi cửa sổ `main` đóng (`CloseRequested` / `Destroyed`), backend chủ động thoát sạch tiến trình.

### Số liệu bản build hiện tại
- **Tổng số file theo dõi trên Git:** `101` files (sạch 100%, không sót file tạm).
- **Bundle cài đặt hiện có:** `releases/Voxa_1.0.0_x64-setup.exe` (`4,875,096` bytes / `4.65 MiB`).

---

## 3. Cấu trúc mã nguồn (Code Map cho Dev & AI)

```text
voxa-voice-chat/
├── .github/workflows/ci.yml        # GitHub Actions CI: `npm run build` + `cargo check` trên windows-latest
├── releases/
│   └── Voxa_1.0.0_x64-setup.exe    # Bản cài đặt Windows mới nhất (được exception theo dõi trong .gitignore)
├── index.html                      # Entry HTML nền tối #0C0D0F
├── package.json                    # Scripts & dependencies (React 18, Tailwind, Lucide, PeerJS, Inter font, Noise Suppressor)
├── vite.config.ts                  # ĐẶC BIỆT: assetsInlineLimit: 0 để AudioWorklet JS & WASM xuất thành file rời
├── tailwind.config.js              # Palette tokens `obsidian.*` & font Inter
├── tsconfig.json
├── public/                         # app_icon.png, favicon.ico
├── src/
│   ├── main.tsx                    # Nạp @fontsource/inter (latin + vietnamese) và LanguageProvider
│   ├── index.css                   # Font features, custom scrollbar, custom `.studio-slider`
│   ├── App.tsx                     # Root state: hồ sơ user, messages phiên, RAM stats, kết nối các modal & stage
│   ├── config/appConfig.ts         # Prefix ID phòng/guest/storage & danh sách STUN mặc định
│   ├── types/index.ts              # Kiểu Friend, Message, RecentRoom, AudioDevice, TurnServerConfig...
│   ├── audio/voicePipeline.ts      # AudioContext graph, WASM GTCRN/RNNoise, Compressor, Soft Gate, optimizeOpusSdp
│   ├── hooks/useVoiceEngine.ts     # Lõi WebRTC/PeerJS, audio pipeline, VAD/PTT, Host controls, stats, localStorage
│   ├── utils/avatar.ts             # Sinh avatar SVG nội tuyến (offline 100%) + resize ảnh DataURL
│   ├── i18n/                       # Hệ thống đa ngôn ngữ vi / en
│   └── components/
│       ├── BrandLogo.tsx           # Logo hình học SVG của Voxa
│       ├── LeftSidebar.tsx         # Thanh bên trái 252px (Tạo/Vào phòng, roster, duyệt vào phòng, recent rooms, footer)
│       ├── VoiceStage.tsx          # Toolbar trên, Lobby Workbench (VU LED), Chat gom nhóm, lưới thành viên
│       ├── ProfileModal.tsx        # Hộp thoại đặt tên, trạng thái, avatar
│       └── SettingsModal.tsx       # Cài đặt 3 tab (Âm thanh & DSP, Mạng/TURN, Ngôn ngữ/RAM)
└── src-tauri/
    ├── Cargo.toml & Cargo.lock     # Backend Rust `voxa_voice_chat` v1.0.0 (tauri 2.0, serde, serde_json)
    ├── build.rs                    # Gọi tauri_build::build()
    ├── tauri.conf.json             # Cấu hình cửa sổ (1080x680), icons, NSIS + WebView2 silent embedBootstrapper
    ├── capabilities/default.json   # Quyền Tauri v2
    ├── icons/                      # Bộ icon Windows/App đầy đủ
    └── src/
        ├── main.rs                 # `windows_subsystem = "windows"`, gọi `voxa_voice_chat::run()`
        └── lib.rs                  # Command `get_system_stats` (psapi RAM) & vòng đời đóng cửa sổ
```

---

## 4. Hướng dẫn cài đặt môi trường & chạy lại trên PC mới

### Điều kiện tiên quyết (Windows)
1. **Node.js** (khuyến nghị bản LTS 20+, khớp với `.github/workflows/ci.yml`).
2. **Rust Toolchain** (`rustup` target `x86_64-pc-windows-msvc`).
3. **Microsoft C++ Build Tools** (Desktop development with C++ trong Visual Studio Installer).
4. **WebView2 Runtime** (Windows 10/11 thường có sẵn).

### Các bước clone & chạy phát triển (Dev)
```powershell
git clone https://github.com/znxuong/Voxa.git
cd Voxa
npm install
npx.cmd tsc --noEmit
npx.cmd tauri dev
```
*(Nếu dùng terminal bình thường không bị PowerShell ExecutionPolicy chặn script `.ps1`, có thể dùng `npm` / `npx` bình thường thay cho `npm.cmd` / `npx.cmd`.)*

### Đóng gói lại bộ cài Windows `.exe` (NSIS)
```powershell
npx.cmd tauri build --bundles nsis
```
Sau khi build xong:
- File thực thi app: `src-tauri/target/release/voxa_voice_chat.exe`
- Bộ cài chia sẻ cho bạn bè: `src-tauri/target/release/bundle/nsis/Voxa_1.0.0_x64-setup.exe`
- Khi muốn cập nhật bản phát hành lên GitHub trong repo này, copy bộ cài đè vào `releases/Voxa_1.0.0_x64-setup.exe`, commit và push lên `main`.

---

## 5. Lưu ý kỹ thuật quan trọng cho Dev / AI đọc làm tiếp

1. **KHÔNG bật inline assets trong Vite (`vite.config.ts`):**
   - Bắt buộc giữ `build: { assetsInlineLimit: 0 }`. WebView2 cần URL file `.js` và `.wasm` tách rời trong `dist/assets/` để `audioContext.audioWorklet.addModule(...)` nạp **GTCRN / RNNoise** thành công.
2. **Cẩn thận mạng / shell trên Windows khi build Cargo:**
   - Nếu mới cài Rust trong phiên terminal chưa restart, cần thêm `$env:USERPROFILE\.cargo\bin` vào `PATH`.
   - Tránh set `CARGO_NET_OFFLINE=true` nếu `target/` chưa từng build trên máy đó. Nếu Cargo bị treo do IPv6, có thể thử `$env:CARGO_HTTP_CHECK_REVOKE='false'; $env:CARGO_HTTP_TIMEOUT='20'`.
3. **Không gọi `getUserMedia` ngay lúc vừa mount app:**
   - Giữ cơ chế lazy mic initialization (`startMicCheck` hoặc khi user nhấn Tạo phòng / Vào phòng / Thử Micro) để máy không có micro vật lý vẫn mở app bình thường không văng banner lỗi ngay màn hình chào.
4. **Trạng thái dữ liệu hiện tại (`localStorage` vs Ephemeral):**
   - Các cấu hình lưu bền với prefix `voxa_` (`voxa_user_profile`, `voxa_voice_input_mode`, `voxa_ptt_config`, `voxa_noise_mode`, `voxa_recent_rooms`, `voxa_peer_volumes`, `voxa_peer_mutes`, `voxa_turn_config`, `voxa_show_ram`, v.v.).
   - Tin nhắn chat trong phòng được giữ tạm trong bộ nhớ React (`App.tsx`) suốt phiên kết nối và tự xóa khi rời/đóng phòng.
5. **Dọn dẹp nhỏ còn tồn đọng trong `package.json`:**
   - `@fontsource/plus-jakarta-sans` từ phiên bản UI trước vẫn còn nằm trong `dependencies` của `package.json` (nhưng **không** được import trong `src/main.tsx` nên Vite không đóng gói vào bản build). Có thể chạy `npm uninstall @fontsource/plus-jakarta-sans` để `package.json` gọn hơn.
6. **Gợi ý các hạng mục nâng cấp tiếp theo (nếu phát triển thêm):**
   - **Global Push-to-Talk:** Hiện PTT lắng nghe sự kiện bàn phím trong WebView (`window`), có thể tích hợp thêm `tauri-plugin-global-shortcut` hoặc hook Win32 nhẹ nếu muốn giữ phím nói khi đang alt-tab trong game toàn màn hình.
   - **Self-hosted Signaling Server:** Hiện dùng server PeerJS mặc định; có thể thêm tùy chọn nhập PeerServer Host/Port riêng trong tab *Kết nối & Mạng* để hoàn toàn chủ động hạ tầng.
   - **Lưu danh sách bạn bè / Mã phòng đặt tên:** Mở rộng `RecentRoom` để người dùng đặt biệt danh cho mã phòng hay họp nhóm.
   - **System Tray & Auto-Update:** Thu nhỏ xuống khay hệ thống khi đang treo voice và tích hợp `tauri-plugin-updater` để bạn bè tự nhận bản UI/audio mới mà không cần gửi lại `.exe` thủ công.
