'use client';

import React, {useMemo, useState} from 'react';
import * as THREE from 'three';
import {nearestValue} from '../../engines/families/HandControl';
import {Stage3D, type Grab3, type SceneDef} from '../../engines/families/Stage3D';
import {grip} from '../../engines/families/dragKit';
import {glassify, loadModel} from '../../engines/families/labParts';
import type {P, S} from '../presets/types';
import {evaluator, turnOf} from './compile';
import type {UserModelSpec} from './types';

/** Cảnh 3D của một mô hình khai báo bằng dữ liệu: GLB do from_spec.py dựng, các nút co giãn / dời / quay theo biểu thức, vật cầm kéo được. */
export function userScene(spec: UserModelSpec): SceneDef {
  const view = spec.view3d;
  return {
    floor: true,
    dist: view.dist,
    target: view.target,
    orbit: () => [14, 16],
    setup: (k) => {
      const ev = evaluator(spec);
      const nodes = new Map<string, {obj: THREE.Object3D; mats: THREE.MeshStandardMaterial[]}>();
      loadModel(spec.glb ?? `/models/user/${spec.id}.glb`)
        .then((lib) => {
          const root = lib.clone(true);
          for (const a of spec.build.assemblies) {
            const obj = root.getObjectByName(a.name);
            if (!obj) continue;
            const mats: THREE.MeshStandardMaterial[] = [];
            obj.traverse((c) => {
              const m = c as THREE.Mesh;
              if (!m.isMesh) return;
              const mat = (m.material as THREE.MeshStandardMaterial).clone();
              if (mat.transparent) mat.depthWrite = false;
              m.material = mat;
              m.castShadow = !mat.transparent;
              m.receiveShadow = true;
              mats.push(mat);
            });
            glassify(obj, 0.1);
            nodes.set(a.name, {obj, mats});
            if (spec.parts.some((q) => q.node === a.name)) k.pick(obj, a.name, obj.name.startsWith('Glass'));
          }
          k.scene.add(root);
        })
        .catch(() => k.caption('Không tải được mô hình 3D — chuyển sang bản 2D'));
      const arrows = (view.arrows ?? []).map((a) => {
        const arrow = k.arrow(a.color, 0.035);
        k.scene.add(arrow.obj);
        return {a, arrow, label: a.label ? k.label('', a.color) : null};
      });
      const labels = (view.labels ?? []).map((l) => ({l, draw: k.label('', '#6B7080')}));
      const card = k.callout();
      // vật cầm: chấm cam đặt đúng chỗ `at3`; rê tới đâu thì thanh trượt nhận giá trị đưa vật tới gần tia nhìn qua điểm tay nhất
      let now: {p: P; t: number} = {p: {}, t: 0};
      const ray = new THREE.Ray();
      const cand = new THREE.Vector3();
      const grips = (spec.grips ?? []).map((g, i) => {
        const ball = grip(i ? '#2459C9' : '#FF8A4C', i ? 0.12 : 0.15);
        k.scene.add(ball);
        const sl = spec.params.find((q) => q.key === g.key)!;
        k.drag(ball, {
          onMove: (pt) => {
            ray.set(k.camera.position, pt.clone().sub(k.camera.position).normalize());
            k.set(g.key, nearestValue(sl, now.p[g.key], (v) => ray.distanceSqToPoint(cand.set(...ev.vec(g.at3, ev.env({...now.p, [g.key]: v}, now.t))))));
          },
        });
        return {g, ball};
      });
      const from = new THREE.Vector3();
      const to = new THREE.Vector3();
      const at = new THREE.Vector3();
      return ({p, t, s}) => {
        now = {p, t};
        const env = ev.env(p, t);
        for (const {g, ball} of grips) ball.position.set(...ev.vec(g.at3, env));
        for (const b of view.bind) {
          const n = nodes.get(b.node);
          if (!n) continue;
          if (b.position) n.obj.position.set(...ev.vec(b.position, env));
          if (b.scale) n.obj.scale.set(...ev.vec(b.scale, env));
          const [rx, ry, rz] = turnOf(b).map((e) => ev.num(e, env));
          n.obj.rotation.set(rx, ry, rz);
        }
        for (const {a, arrow, label} of arrows) {
          from.set(...ev.vec(a.from, env));
          to.set(...ev.vec(a.to, env));
          arrow.set(from, to);
          // nhãn đặt ở đầu cao hơn của mũi tên
          label?.(from.y > to.y ? from : to, undefined, ev.text(a.label!, env));
        }
        for (const {l, draw} of labels) draw(at.set(...ev.vec(l.at, env)), undefined, ev.text(l.text, env));
        const seen = spec.phenomena.filter((f) => ev.num(f.when, env) > 0);
        for (const [name, n] of nodes) {
          const lit = name === s.part || seen.some((f) => f.node === name);
          for (const m of n.mats) if (m.emissive) m.emissive.set(lit ? '#4A2600' : '#000000');
        }
        const part = spec.parts.find((q) => q.node === s.part);
        const picked = part ? nodes.get(part.node) : undefined;
        if (part && picked) card(new THREE.Box3().setFromObject(picked.obj).getCenter(at), {title: part.label, body: part.body, facts: part.facts});
        else card(null);
        k.caption(seen.map((f) => f.text).join(' · ') || spec.title);
      };
    },
  };
}

const UserScene3D: React.FC<{spec: UserModelSpec; p: P; t: number; s: S; onFail: () => void; onSet: (key: string, value: number | string) => void; grab: React.MutableRefObject<Grab3 | null>}> = ({spec, s, ...rest}) => {
  const def = useMemo(() => userScene(spec), [spec]);
  const [part, setPart] = useState('');
  const withPart = useMemo(() => ({...s, part}), [s, part]);
  return <Stage3D def={def} s={withPart} autoFit onPick={(id) => setPart(id ?? '')} {...rest} />;
};
export default UserScene3D;
