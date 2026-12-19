/** @type {import('next').NextConfig} */
// Địa chỉ máy chủ AI (FastAPI). Khi triển khai: đặt BACKEND_URL trên Vercel = địa chỉ dịch vụ Render, ví dụ https://socratic-ai-engine.onrender.com
const BACKEND_URL = (process.env.BACKEND_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

// ---- Chặn lỗi triển khai ngay lúc build (thay vì để bản web chạy sai âm thầm)
if (process.env.VERCEL) {
  if (!process.env.BACKEND_URL) {
    throw new Error('Thiếu biến BACKEND_URL: đặt trong Vercel → Settings → Environment Variables = địa chỉ Render (https://....onrender.com).');
  }
  if (process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_API_KEY) {
    // Biến NEXT_PUBLIC_* bị nhúng vào mã gửi cho MỌI người truy cập → lộ khóa. Khóa AI chỉ đặt trên Render.
    throw new Error('Không đặt khóa AI bằng biến NEXT_PUBLIC_* trên Vercel (khóa sẽ lộ cho mọi người). Đặt GEMINI_API_KEYS trên Render.');
  }
}

// Gộp một link: bảng là tên miền chính, /app/* và /console/* chuyển tiếp sang hai project Vercel kia
// (STUDENT_ZONE_URL, CONSOLE_ZONE_URL = địa chỉ .vercel.app của chúng). Không đặt thì mỗi app vẫn ở link riêng.
const STUDENT_ZONE = (process.env.STUDENT_ZONE_URL || '').replace(/\/+$/, '');
const CONSOLE_ZONE = (process.env.CONSOLE_ZONE_URL || '').replace(/\/+$/, '');
const zone = (prefix, url) => (url ? [
  {source: prefix, destination: `${url}${prefix}`},
  {source: `${prefix}/:path*`, destination: `${url}${prefix}/:path*`},
] : []);

const nextConfig = {
  reactStrictMode: false,
  poweredByHeader: false,
  transpilePackages: ['@socratic/types', '@socratic/ui'],
  // phiên bản bảng gắn vào sự kiện chất lượng (so trước / sau một cải tiến): mã commit trên Vercel, 'dev' khi chạy máy
  env: {NEXT_PUBLIC_BOARD_VERSION: (process.env.VERCEL_GIT_COMMIT_SHA || process.env.BOARD_VERSION || 'dev').slice(0, 7)},
  // Trình duyệt gọi THẲNG máy chủ AI (một chặng, không qua proxy của Vercel, không bị giới hạn 30 giây của rewrite);
  // Lớp học BYOD dùng WebSocket nên bắt buộc nối thẳng (Vercel không chuyển tiếp WebSocket).
  // NEXT_PUBLIC_ASSET_V: mã phiên bản gắn vào địa chỉ mô hình 3D (`?v=`) để CDN và trình duyệt giữ mô hình lâu (immutable) mà vẫn lấy bản mới sau mỗi lần deploy.
  env: {
    NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL || process.env.BACKEND_URL || '',
    NEXT_PUBLIC_STUDENT_URL: process.env.NEXT_PUBLIC_STUDENT_URL || (STUDENT_ZONE ? '/app' : ''),
    NEXT_PUBLIC_CONSOLE_URL: process.env.NEXT_PUBLIC_CONSOLE_URL || (CONSOLE_ZONE ? '/console' : ''),
    NEXT_PUBLIC_ASSET_V: (process.env.VERCEL_GIT_COMMIT_SHA || 'dev').slice(0, 8),
  },
  // Rewrite chỉ còn là đường dự phòng khi gọi thẳng thất bại (ví dụ người dùng chặn tên miền lạ).
  async rewrites() {
    return [
      ...zone('/app', STUDENT_ZONE),
      ...zone('/console', CONSOLE_ZONE),
      {
        source: '/api/v1/:path*',
        destination: `${BACKEND_URL}/api/v1/:path*`,
      },
      {
        source: '/health',
        destination: `${BACKEND_URL}/health`,
      },
    ];
  },
};


module.exports = nextConfig;
