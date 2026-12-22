import * as THREE from 'three';

/** Tay nắm: chấm cam phát sáng báo "kéo được" (vẽ xuyên vật khác, to đủ cho đầu bút trên bảng tương tác). */
export function grip(color = '#FF8A4C', r = 0.24): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.6, depthTest: false}));
  m.renderOrder = 20;
  m.add(new THREE.Mesh(new THREE.TorusGeometry(r * 1.45, r * 0.12, 8, 28), new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0.85, depthTest: false})));
  (m.children[0] as THREE.Mesh).renderOrder = 20;
  return m;
}
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const _d = new THREE.Vector3();
/**
 * Mặt phẳng kéo cho vật trượt dọc một trục (lõi sắt, pít-tông): chứa đường thẳng qua `through` theo `axis` và quay về phía máy quay nhiều nhất.
 * Mặt phẳng mặc định (vuông góc hướng nhìn) làm vật trượt lệch khi máy quay nhìn xiên; gọi lại mỗi khung hình để theo máy quay.
 */
export function alongAxisPlane(plane: THREE.Plane, camera: THREE.Camera, axis: THREE.Vector3, through: THREE.Vector3): THREE.Plane {
  camera.getWorldDirection(_d);
  _d.addScaledVector(axis, -_d.dot(axis));
  if (_d.lengthSq() < 1e-8) _d.set(0, 1, 0).addScaledVector(axis, -axis.y);
  return plane.setFromNormalAndCoplanarPoint(_d.normalize().negate(), through);
}
