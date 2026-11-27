# Voxa — Voice & Chat Desktop App

Ứng dụng thoại & nhắn tin siêu nhẹ dành riêng cho nhóm bạn trên Windows (dựa trên kiến trúc Tauri v2 + WebRTC Opus + AI lọc ồn).

## Điểm nổi bật

- **Chỉ tập trung vào Voice & Chat:** Giao diện Studio tối giản, gọn gàng, không tính năng thừa.
- **Tài nguyên siêu nhẹ (~35–45 MB RAM):** Chạy trên nhân WebView2 gốc của Windows thay vì nhúng Chromium nặng nề.
- **Tách giọng nói rõ nét, chống rè & lọc ồn AI:**
  - Bộ lọc AI **GTCRN** và **RNNoise SIMD** (WebAssembly AudioWorklet) loại bỏ tiếng quạt, gõ phím và tạp âm môi trường.
  - Bộ lọc **High-Pass 85Hz** cắt tiếng ù trầm và rung bàn.
  - **Soft Noise Gate** ngắt tạp âm khi im lặng mà không cắt mất âm đầu/cuối câu.
  - **Anti-Clip Limiter** (DynamicsCompressor) ngăn vỡ tiếng, chống rè khi nói to hoặc tăng âm lượng bạn bè lên 200%.
  - Tinh chỉnh SDP **Opus 48kHz + In-band FEC** giúp giọng nói trong và ổn định.
- **Kết nối ổn định:** Tự động giữ nhịp kết nối Signaling, tự động khôi phục ICE, hiển thị Ping (ms) thực tế và hỗ trợ thêm TURN server tùy chọn.
- **Cài đặt 1 chạm cho bạn bè:** Đóng gói thành file cài đặt Windows (`.exe` NSIS) tích hợp sẵn WebView2 Bootstrapper và VC++ Runtime — bạn bè chỉ cần chạy file cài đặt là dùng ngay, không cần cài thêm phần mềm phụ trợ.

## Tải bản cài đặt cho Windows

Tải trực tiếp bộ cài đặt 1 chạm (tự động cài WebView2 nếu máy thiếu):
- [releases/Voxa_1.0.0_x64-setup.exe](releases/Voxa_1.0.0_x64-setup.exe)

## Build file cài đặt chia sẻ cho bạn bè

```bash
npm install
npm run tauri build
```

File cài đặt `.exe` nằm trong:
`src-tauri/target/release/bundle/nsis/`
