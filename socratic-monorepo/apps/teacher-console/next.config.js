/** @type {import('next').NextConfig} */
// Trang quản lý giáo viên: ứng dụng riêng, tách khỏi bảng chiếu. Trình duyệt gọi THẲNG máy chủ AI (REST + WebSocket);
// địa chỉ lấy từ NEXT_PUBLIC_BACKEND_URL lúc build, hoặc ô "Địa chỉ máy chủ" trên trang đăng nhập (localStorage).
// Không đặt khóa AI hay bí mật nào bằng biến NEXT_PUBLIC_*: chúng bị nhúng vào mã gửi cho mọi người.
// Chặn lỗi triển khai ngay lúc build: trang quản lý gọi thẳng máy chủ AI, thiếu địa chỉ thì bản web không làm được gì.
if (process.env.VERCEL) {
  if (!process.env.NEXT_PUBLIC_BACKEND_URL && !process.env.BACKEND_URL) {
    throw new Error('Thiếu biến BACKEND_URL: đặt trong Vercel → Settings → Environment Variables = địa chỉ Render (https://....onrender.com).');
  }
  if (Object.keys(process.env).some((k) => k.startsWith('NEXT_PUBLIC_') && /API_KEY|SECRET/.test(k))) {
    throw new Error('Không đặt khóa/bí mật bằng biến NEXT_PUBLIC_* (bị nhúng vào mã gửi cho mọi người). Đặt trên Render.');
  }
}

module.exports = {
  reactStrictMode: true,
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL || process.env.BACKEND_URL || '',
    NEXT_PUBLIC_BOARD_URL: process.env.NEXT_PUBLIC_BOARD_URL || '',
    NEXT_PUBLIC_STUDENT_APP_URL: process.env.NEXT_PUBLIC_STUDENT_APP_URL || '',
  },
};
