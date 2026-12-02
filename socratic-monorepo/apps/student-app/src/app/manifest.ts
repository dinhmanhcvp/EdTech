import type {MetadataRoute} from 'next';

/** Cài app học sinh lên màn hình điện thoại (PWA): mở thẳng "Lớp của em", không thanh địa chỉ. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'AXIOMA · Học sinh',
    short_name: 'AXIOMA',
    description: 'Làm bài thầy cô giao, xem lại bài đã chấm, luyện tập theo phần còn yếu.',
    start_url: '/?tab=MY_CLASS',
    display: 'standalone',
    background_color: '#FAF7F0',
    theme_color: '#FAF7F0',
    lang: 'vi',
    icons: [
      {src: '/icon-192.png', sizes: '192x192', type: 'image/png'},
      {src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any'},
    ],
  };
}
