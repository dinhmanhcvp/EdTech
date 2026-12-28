// apps/teacher-board/src/__tests__/setup.ts
import '@testing-library/jest-dom';
import {preloadEngines} from '../engines/lazyEngines';
import {loadGlyphs} from '../utils/inkRecognizer';

// engine mô phỏng nạp theo nhu cầu: nạp trước để các bài kiểm thử dựng đồng bộ như trước
await preloadEngines();
// bảng mẫu nét viết nạp theo nhu cầu trong trình duyệt: nạp sẵn để kiểm thử nhận dạng chạy đồng bộ như trước
await loadGlyphs();

// bài kiểm không gọi mạng thật: máy chủ AI đang chạy trên máy thì lời gọi sẽ tiêu khóa AI. Bài nào cần thì tự giả lập fetch.
globalThis.fetch = () => Promise.reject(new TypeError('fetch failed'));

// Polyfill HTMLCanvasElement.prototype.getContext for jsdom
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, contextType: string) {
    if (contextType === '2d') {
      return {
        canvas: this,
        clearRect: () => {},
        fillRect: () => {},
        strokeRect: () => {},
        beginPath: () => {},
        closePath: () => {},
        moveTo: () => {},
        lineTo: () => {},
        arc: () => {},
        ellipse: () => {},
        roundRect: () => {},
        bezierCurveTo: () => {},
        quadraticCurveTo: () => {},
        setTransform: () => {},
        drawImage: () => {},
        stroke: () => {},
        fill: () => {},
        save: () => {},
        restore: () => {},
        translate: () => {},
        rotate: () => {},
        scale: () => {},
        fillText: () => {},
        strokeText: () => {},
        createLinearGradient: () => ({ addColorStop: () => {} }),
        createRadialGradient: () => ({ addColorStop: () => {} }),
        measureText: (text: string) => ({ width: text.length * 8 }),
        setLineDash: () => {},
        getLineDash: () => [],
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        lineCap: 'butt',
        lineJoin: 'miter',
        font: '10px sans-serif',
        textAlign: 'start',
        textBaseline: 'alphabetic',
        shadowColor: '',
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      } as unknown as CanvasRenderingContext2D;
    }
    return null;
  } as any;

  HTMLCanvasElement.prototype.toDataURL = function () {
    return 'data:image/webp;base64,mockWebpData';
  };

  HTMLCanvasElement.prototype.toBlob = function (callback: BlobCallback) {
    callback(new Blob(['mockWebpBytes'], { type: 'image/webp' }));
  };
}

// Polyfill requestAnimationFrame & cancelAnimationFrame
if (typeof window !== 'undefined') {
  window.requestAnimationFrame = (cb: FrameRequestCallback) => {
    return setTimeout(() => cb(performance.now()), 16) as unknown as number;
  };
  window.cancelAnimationFrame = (id: number) => {
    clearTimeout(id);
  };
}
