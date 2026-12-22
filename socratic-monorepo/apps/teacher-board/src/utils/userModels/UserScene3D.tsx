'use client';

import React, {useMemo, useState} from 'react';
import * as THREE from 'three';
import {Stage3D, type SceneDef} from '../../engines/families/Stage3D';
import {glassify, loadModel} from '../../engines/families/labParts';
import type {P, S} from '../presets/types';
import {evaluator} from './compile';
import type {UserModelSpec} from './types';

/** Cảnh 3D của một mô hình khai báo bằng dữ liệu: GLB do from_spec.py dựng, các nút co giãn / dời / quay theo biểu thức. */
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
      const from = new THREE.Vector3();
      const to = new THREE.Vector3();
      const at = new THREE.Vector3();
      return ({p, s}) => {
        const env = ev.env(p);
        for (const b of view.bind) {
          const n = nodes.get(b.node);
          if (!n) continue;
          if (b.position) n.obj.position.set(...ev.vec(b.position, env));
          if (b.scale) n.obj.scale.set(...ev.vec(b.scale, env));
          if (b.rotationZ !== undefined) n.obj.rotation.z = ev.num(b.rotationZ, env);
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

const UserScene3D: React.FC<{spec: UserModelSpec; p: P; t: number; s: S; onFail: () => void}> = ({spec, s, ...rest}) => {
  const def = useMemo(() => userScene(spec), [spec]);
  const [part, setPart] = useState('');
  const withPart = useMemo(() => ({...s, part}), [s, part]);
  return <Stage3D def={def} s={withPart} autoFit onPick={(id) => setPart(id ?? '')} {...rest} />;
};
export default UserScene3D;
