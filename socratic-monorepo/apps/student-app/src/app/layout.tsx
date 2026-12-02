import type { Metadata, Viewport } from 'next';
import './globals.css';

/** Địa chỉ Render (rỗng khi chạy cục bộ). Nối sớm + gọi /ping ngay khi HTML được phân tích: máy chủ ngủ bắt đầu thức dậy SONG SONG với việc tải gói JS thay vì sau đó. */
const BACKEND = (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, '');
const WARM = BACKEND && `fetch(${JSON.stringify(`${BACKEND}/ping`)},{mode:'no-cors',keepalive:true}).catch(function(){})`;

export const metadata: Metadata = {
  title: 'AXIOMA · Học sinh',
  description: 'Làm bài thầy cô giao, xem lại bài đã chấm, học lại với gia sư Socratic và học theo sách giáo khoa.',
  icons: {icon: '/icon-192.png', apple: '/icon-192.png'},
  appleWebApp: {capable: true, title: 'AXIOMA', statusBarStyle: 'default'},
};

export const viewport: Viewport = {width: 'device-width', initialScale: 1, themeColor: '#FAF7F0'};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <head>
        {BACKEND ? (
          <>
            <link rel="preconnect" href={BACKEND} crossOrigin="anonymous" />
            <link rel="dns-prefetch" href={BACKEND} />
            <script dangerouslySetInnerHTML={{__html: WARM}} />
          </>
        ) : null}
      </head>
      <body className="bg-paper text-ink min-h-screen antialiased selection:bg-sunk selection:text-ink">
        {children}
      </body>
    </html>
  );
}
