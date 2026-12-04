import * as THREE from 'three';
import {setLine, type Kit} from './Stage3D';

/**
 * Nhãn chú thích kiểu sách giáo khoa: nhãn đặt ở chỗ TRỐNG cạnh vật (`at`), nối về đúng bộ phận (`anchor`) bằng một nét dẫn mảnh.
 * Dùng khi nhãn đặt ngay trên vật sẽ đè lên vật (thanh điều khiển, quỹ đạo hạt α, …). Gọi với anchor = null để ẩn cả nhãn và nét.
 */
export function callout(k: Kit, text: string, color?: string, lineColor?: string) {
  const lab = k.label(text, color, false, undefined, 0.5);
  const ln = k.line(lineColor ?? (k.night ? '#9AA0C8' : '#7A766C'), 1.1, [0, 0, 0, 0, 0, 0]);
  k.scene.add(ln);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  return (anchor: THREE.Vector3 | null, at?: THREE.Vector3, next?: string, parent?: THREE.Object3D) => {
    if (!anchor || !at) {
      ln.visible = false;
      lab(null);
      return;
    }
    a.copy(anchor);
    b.copy(at);
    if (parent) {
      parent.localToWorld(a);
      parent.localToWorld(b);
    }
    ln.visible = true;
    setLine(ln, [a.x, a.y, a.z, b.x, b.y, b.z]);
    lab(b, undefined, next);
  };
}
