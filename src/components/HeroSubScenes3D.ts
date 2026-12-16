import * as THREE from 'three';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';

export interface SubClusterSpec {
  id: string;
  label: string;
  pos: [number, number, number];
  sunSize: number;
  color: string;
  satCount: number;
  ringTiltX: number;
  ringTiltZ: number;
  ringRadiiMul?: [number, number];
  glowOpacity?: number;
  hitRadius?: number;
  isPrimary?: boolean;
}

export interface SubClusterRuntime {
  spec: SubClusterSpec;
  grp: THREE.Group;
  orbitFrame: THREE.Group;
  sunMesh: THREE.Mesh;
  sunMat: THREE.ShaderMaterial;
  sats: Array<{
    mesh: THREE.Mesh;
    mat: THREE.ShaderMaterial;
    radius: number;
    angle0: number;
    speed: number;
  }>;
  ringMats: THREE.LineBasicMaterial[];
  glow: THREE.Sprite;
  color: THREE.Color;
  worldPos: THREE.Vector3;
  localPos: THREE.Vector3;
  sweep: number;
  sx: number;
  sy: number;
  rpx: number;
  vis: boolean;
  dist: number;
  relDepth: number;
  dim: number;
  labEl: HTMLDivElement;
  labW: number;
  labH: number;
  labOn: boolean;
  labHot: boolean;
}

export interface SubSceneBuildContext {
  scene: THREE.Scene;
  labLayer: HTMLDivElement;
  unitSphereGeo: THREE.SphereGeometry;
  unitCylGeo: THREE.CylinderGeometry;
  makeShaderMat: (color: THREE.Color, seed: number, isSun: boolean) => THREE.ShaderMaterial;
  makeSprite: (map: THREE.Texture, color: THREE.Color, opacity: number, additive?: boolean) => THREE.Sprite;
  tx: { glow: THREE.Texture; soft: THREE.Texture; ring: THREE.Texture };
  width: number;
  height: number;
  rnd: () => number;
  reduce: boolean;
  onPickLabel: (id: string, anchor: { x: number; y: number }) => void;
}

export interface SubSceneController {
  root: THREE.Group;
  spinGroup: THREE.Group;
  clusters: SubClusterRuntime[];
  clusterById: Record<string, SubClusterRuntime>;
  pickMeshes: THREE.Mesh[];
  setResolution: (w: number, h: number) => void;
  measureLabels: () => void;
  update: (params: {
    dt: number;
    ts: number;
    autoRotateRamp: number;
    curFlow: boolean;
    wipeStart: number;
    wipeEnd: number;
    ga: number;
    selId: string | null;
    hoverId: string | null;
    showLabels: boolean;
    interactiveHero: boolean;
    width: number;
    height: number;
    cam: THREE.PerspectiveCamera;
    camDir: THREE.Vector3;
    centerWorld: THREE.Vector3;
    projectWorld: (
      wp: THREE.Vector3,
      out: { sx: number; sy: number; vis: boolean; dist: number; relDepth: number },
    ) => void;
  }) => void;
}

const wipeVisibilityAt = (sweep: number, wipeStart: number, wipeEnd: number): number => {
  const band = 0.22;
  const enter = Math.max(0, Math.min(1, (wipeEnd - sweep) / band));
  const exit = wipeStart <= 0 ? 1 : Math.max(0, Math.min(1, (sweep - wipeStart + band) / band));
  return enter * exit;
};

const sweepFromX = (x: number): number => Math.max(0, Math.min(1, (x + 185) / 370));

interface CurvedArc {
  aPos: THREE.Vector3;
  bPos: THREE.Vector3;
  aId: string;
  bId: string;
  ca: THREE.Color;
  cb: THREE.Color;
  pts: THREE.Vector3[];
  sweep: number;
  seed: number;
  baseWeight: number;
}

interface WipeableMeshItem {
  mesh: THREE.Object3D;
  mat: THREE.Material & { opacity: number };
  baseOpacity: number;
  sweep: number;
  baseScale: THREE.Vector3;
}

interface StageBuildOptions {
  showGuideRings?: boolean;
  labelPlacement?: 'radial' | 'below';
  labelBelowPx?: number;
  labelRadiusWorld?: number;
}

function buildStageCommon(
  ctx: SubSceneBuildContext,
  specs: SubClusterSpec[],
  chordPairs: Array<[string, string, number]>,
  extraArcs: Array<{
    p0: [number, number, number];
    p2: [number, number, number];
    ctrlOffset: [number, number, number];
    ca: string;
    cb: string;
    aId?: string;
    bId?: string;
    weight?: number;
  }>,
  buildSculptures: (
    spinGroup: THREE.Group,
    wipeables: WipeableMeshItem[],
    onFrame: (dt: number, ts: number, autoRotateRamp: number) => void,
  ) => void,
  options: StageBuildOptions = {},
): SubSceneController {
  const { showGuideRings = true, labelPlacement = 'radial', labelBelowPx = 68, labelRadiusWorld = 36 } = options;
  const {
    scene,
    labLayer,
    unitSphereGeo,
    makeShaderMat,
    makeSprite,
    tx,
    width,
    height,
    rnd,
    reduce,
    onPickLabel,
  } = ctx;

  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const spinGroup = new THREE.Group();
  root.add(spinGroup);

  const pickMeshes: THREE.Mesh[] = [];
  const wipeables: WipeableMeshItem[] = [];
  const sculptureAnimators: Array<(dt: number, ts: number, autoRotateRamp: number) => void> = [];

  // Subtle ambient orbital guide rings (optional per stage)
  const guideMats: Array<{ mat: THREE.LineBasicMaterial; base: number; sweep: number }> = [];
  if (showGuideRings) {
    [92, 138, 168].forEach((radius, idx) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < 128; i++) {
        const a = (i / 128) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, (idx - 1) * 8, Math.sin(a) * radius));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const baseOp = idx === 1 ? 0.28 : 0.18;
      const mat = new THREE.LineBasicMaterial({
        color: new THREE.Color(idx === 2 ? '#8F91F8' : '#33D2CF'),
        transparent: true,
        opacity: baseOp,
        depthWrite: false,
      });
      const loop = new THREE.LineLoop(geo, mat);
      loop.rotation.x = idx === 0 ? 0.08 : idx === 2 ? -0.1 : 0;
      spinGroup.add(loop);
      guideMats.push({ mat, base: baseOp, sweep: 0.5 });
    });
  }

  // Build planetary clusters (exact Hospital / Indication multi-sphere orbital style)
  const clusters: SubClusterRuntime[] = specs.map((spec) => {
    const localPos = new THREE.Vector3(spec.pos[0], spec.pos[1], spec.pos[2]);
    const grp = new THREE.Group();
    grp.position.copy(localPos);
    spinGroup.add(grp);

    const seed = rnd();
    const color = new THREE.Color(spec.color);

    const sunMat = makeShaderMat(color, seed, true);
    const sunMesh = new THREE.Mesh(unitSphereGeo, sunMat);
    sunMesh.scale.setScalar(spec.sunSize);
    sunMesh.userData.nodeId = spec.id;
    grp.add(sunMesh);
    pickMeshes.push(sunMesh);

    const baseGlowOp = spec.glowOpacity ?? (spec.isPrimary ? 0.34 : 0.24);
    const glow = makeSprite(tx.glow, color, baseGlowOp);
    const glowScale = spec.sunSize * (spec.isPrimary ? 5.8 : 5.1);
    glow.scale.set(glowScale, glowScale, 1);
    grp.add(glow);

    const orbitFrame = new THREE.Group();
    orbitFrame.rotation.set(spec.ringTiltX, rnd() * Math.PI, spec.ringTiltZ);
    grp.add(orbitFrame);

    const ringMats: THREE.LineBasicMaterial[] = [];
    const mul = spec.ringRadiiMul ?? [2.15, 3.15];
    const ringRadii = [spec.sunSize * mul[0], spec.sunSize * mul[1]];
    ringRadii.forEach((rr, ri) => {
      const rPts: THREE.Vector3[] = [];
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        rPts.push(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr));
      }
      const rGeo = new THREE.BufferGeometry().setFromPoints(rPts);
      const rMat = new THREE.LineBasicMaterial({
        color: color.clone().lerp(new THREE.Color('#ffffff'), 0.25),
        transparent: true,
        opacity: ri === 0 ? 0.42 : 0.24,
      });
      ringMats.push(rMat);
      orbitFrame.add(new THREE.LineLoop(rGeo, rMat));
    });

    const sats: SubClusterRuntime['sats'] = [];
    for (let i = 0; i < spec.satCount; i++) {
      const satCol = color
        .clone()
        .lerp(new THREE.Color(i % 2 === 0 ? '#5EEAD4' : '#A8A9FA'), 0.22 + rnd() * 0.22);
      const satMat = makeShaderMat(satCol, rnd(), false);
      const satMesh = new THREE.Mesh(unitSphereGeo, satMat);
      const satSize = Math.min(4.8, spec.sunSize * (0.34 + rnd() * 0.24));
      satMesh.scale.setScalar(satSize);
      satMesh.userData.nodeId = spec.id;
      const rOrbit = ringRadii[i % 2] * (0.9 + rnd() * 0.16);
      const a0 = (i / spec.satCount) * Math.PI * 2 + rnd() * 0.6;
      satMesh.position.set(Math.cos(a0) * rOrbit, (rnd() - 0.5) * 2.2, Math.sin(a0) * rOrbit);
      orbitFrame.add(satMesh);
      pickMeshes.push(satMesh);
      sats.push({
        mesh: satMesh,
        mat: satMat,
        radius: rOrbit,
        angle0: a0,
        speed: (i % 2 === 0 ? 0.18 : -0.12) * (0.8 + rnd() * 0.4),
      });
    }

    // Invisible collider for effortless clicking/hovering
    const hitMesh = new THREE.Mesh(
      unitSphereGeo,
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        colorWrite: false,
      }),
    );
    hitMesh.scale.setScalar(spec.hitRadius ?? Math.max(spec.sunSize * 2.8, 14));
    hitMesh.userData.nodeId = spec.id;
    grp.add(hitMesh);
    pickMeshes.push(hitMesh);

    const labEl = document.createElement('div');
    labEl.className = 's3-lab';
    labEl.textContent = spec.label;
    labEl.title = `查看「${spec.label}」本体详情`;
    labEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const rect = labEl.getBoundingClientRect();
      onPickLabel(spec.id, {
        x: rect.left + rect.width / 2,
        y: rect.bottom,
      });
    });
    labLayer.appendChild(labEl);

    return {
      spec,
      grp,
      orbitFrame,
      sunMesh,
      sunMat,
      sats,
      ringMats,
      glow,
      color,
      worldPos: new THREE.Vector3(),
      localPos,
      sweep: sweepFromX(localPos.x),
      sx: 0,
      sy: 0,
      rpx: 0,
      vis: false,
      dist: 0,
      relDepth: 0,
      dim: 1,
      labEl,
      labW: 0,
      labH: 0,
      labOn: false,
      labHot: false,
    };
  });

  const clusterById: Record<string, SubClusterRuntime> = {};
  clusters.forEach((c) => {
    if (!clusterById[c.spec.id]) clusterById[c.spec.id] = c;
  });

  // Build bespoke domain 3D sculptures
  buildSculptures(spinGroup, wipeables, (dt, ts, autoRotateRamp) => {
    sculptureAnimators.forEach((fn) => fn(dt, ts, autoRotateRamp));
  });

  // Curved Bezier Arcs + Flowing Sparks
  const ARC_SEGS = 24;
  const curvedArcs: CurvedArc[] = [];

  chordPairs.forEach(([idA, idB, weight], idx) => {
    const a = clusters.find((c) => c.spec.id === idA || c.spec.label === idA);
    const b = clusters.find((c) => c.spec.id === idB || c.spec.label === idB);
    if (!a || !b) return;
    const mid = new THREE.Vector3().addVectors(a.localPos, b.localPos).multiplyScalar(0.5);
    const len = a.localPos.distanceTo(b.localPos);
    const tang = new THREE.Vector3(-(b.localPos.z - a.localPos.z), 0, b.localPos.x - a.localPos.x);
    if (tang.lengthSq() > 0.001) tang.normalize();
    const ctrl = mid
      .clone()
      .addScaledVector(tang, (idx % 2 === 0 ? 1 : -1) * Math.min(22, len * 0.12))
      .add(new THREE.Vector3(0, 12 + Math.min(24, len * 0.14), 0));
    const curve = new THREE.QuadraticBezierCurve3(a.localPos.clone(), ctrl, b.localPos.clone());
    curvedArcs.push({
      aPos: a.localPos,
      bPos: b.localPos,
      aId: a.spec.id,
      bId: b.spec.id,
      ca: a.color,
      cb: b.color,
      pts: curve.getPoints(ARC_SEGS),
      sweep: sweepFromX(mid.x),
      seed: rnd(),
      baseWeight: weight,
    });
  });

  extraArcs.forEach((ea) => {
    const p0 = new THREE.Vector3(...ea.p0);
    const p2 = new THREE.Vector3(...ea.p2);
    const ctrl = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5).add(new THREE.Vector3(...ea.ctrlOffset));
    const curve = new THREE.QuadraticBezierCurve3(p0, ctrl, p2);
    const midX = (p0.x + p2.x) * 0.5;
    curvedArcs.push({
      aPos: p0,
      bPos: p2,
      aId: ea.aId ?? '',
      bId: ea.bId ?? '',
      ca: new THREE.Color(ea.ca),
      cb: new THREE.Color(ea.cb),
      pts: curve.getPoints(ARC_SEGS),
      sweep: sweepFromX(midX),
      seed: rnd(),
      baseWeight: ea.weight ?? 0.56,
    });
  });

  const totalSegs = curvedArcs.length * ARC_SEGS;
  const posArr = new Float32Array(totalSegs * 6);
  const colArr = new Float32Array(totalSegs * 6);
  curvedArcs.forEach((arc, ai) => {
    for (let s = 0; s < ARC_SEGS; s++) {
      const idx = (ai * ARC_SEGS + s) * 6;
      posArr[idx] = arc.pts[s].x;
      posArr[idx + 1] = arc.pts[s].y;
      posArr[idx + 2] = arc.pts[s].z;
      posArr[idx + 3] = arc.pts[s + 1].x;
      posArr[idx + 4] = arc.pts[s + 1].y;
      posArr[idx + 5] = arc.pts[s + 1].z;
    }
  });

  const linksGeo = new LineSegmentsGeometry();
  linksGeo.setPositions(posArr);
  linksGeo.setColors(colArr);
  const linksColBuf = (linksGeo.attributes.instanceColorStart as THREE.InterleavedBufferAttribute).data;
  const liveColArr = linksColBuf.array as Float32Array;

  const linksMat = new LineMaterial({
    linewidth: 1.9,
    vertexColors: true,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    resolution: new THREE.Vector2(width, height),
  });
  const linksMesh = new LineSegments2(linksGeo, linksMat);
  linksMesh.frustumCulled = false;
  spinGroup.add(linksMesh);

  // Flowing Sparks
  const sparksPerArc = 2;
  const sparkTotal = curvedArcs.length * sparksPerArc;
  const sparksGeo = new THREE.BufferGeometry();
  sparksGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sparkTotal * 3), 3));
  sparksGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sparkTotal * 3), 3));
  const sparksMat = new THREE.PointsMaterial({
    map: tx.glow,
    size: 16,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparks = new THREE.Points(sparksGeo, sparksMat);
  sparks.frustumCulled = false;
  spinGroup.add(sparks);

  const selRing = makeSprite(tx.ring, new THREE.Color('#ffffff'), 0.85, false);
  selRing.visible = false;
  selRing.material.depthTest = false;
  spinGroup.add(selRing);

  const tmp = new THREE.Vector3();
  const measureLabels = () => {
    clusters.forEach((c) => {
      c.labW = c.labEl.offsetWidth;
      c.labH = c.labEl.offsetHeight;
    });
  };
  requestAnimationFrame(measureLabels);

  return {
    root,
    spinGroup,
    clusters,
    clusterById,
    pickMeshes,
    setResolution: (w, h) => linksMat.resolution.set(w, h),
    measureLabels,
    update: ({
      dt,
      ts,
      autoRotateRamp,
      curFlow,
      wipeStart,
      wipeEnd,
      ga,
      selId,
      hoverId,
      showLabels,
      interactiveHero,
      width: W,
      height: H,
      cam,
      camDir,
      centerWorld,
      projectWorld,
    }) => {
      const stageVisible = wipeEnd > 0.01 && wipeStart < 1.24 && ga > 0.01;
      root.visible = stageVisible;

      if (!stageVisible) {
        clusters.forEach((c) => {
          c.labEl.style.opacity = '0';
          if (c.labOn) {
            c.labOn = false;
            c.labEl.classList.remove('on');
          }
        });
        return;
      }

      if (!reduce) {
        if (autoRotateRamp > 0.005) {
          spinGroup.rotation.y += dt * 0.085 * autoRotateRamp;
        }
        clusters.forEach((c) => {
          c.sats.forEach((sat) => {
            const a = sat.angle0 + ts * 0.00085 * sat.speed;
            sat.mesh.position.x = Math.cos(a) * sat.radius;
            sat.mesh.position.z = Math.sin(a) * sat.radius;
          });
        });
        sculptureAnimators.forEach((fn) => fn(dt, ts, autoRotateRamp));
      }

      // Guide rings fade with overall wipe
      const stageSweepAvg = wipeVisibilityAt(0.5, wipeStart, wipeEnd);
      guideMats.forEach((gm) => {
        gm.mat.opacity = gm.base * stageSweepAvg * ga;
      });

      // Bespoke 3D sculptures wipe-in / wipe-out per X-sweep
      wipeables.forEach((w) => {
        const v = wipeVisibilityAt(w.sweep, wipeStart, wipeEnd);
        w.mesh.visible = v > 0.02;
        if (w.mesh.visible) {
          w.mat.opacity = w.baseOpacity * v * ga;
          const sc = 0.2 + 0.8 * v;
          w.mesh.scale.set(w.baseScale.x * sc, w.baseScale.y * sc, w.baseScale.z * sc);
        }
      });

      const act = selId || hoverId;
      const lerpA = 1 - Math.exp(-dt * 6);

      // Update Clusters
      clusters.forEach((c) => {
        const wv = wipeVisibilityAt(c.sweep, wipeStart, wipeEnd);
        const targetDim = act ? (c.spec.id === act ? 1 : 0.36) : 1;
        c.dim += (targetDim - c.dim) * lerpA;
        const isHot = c.spec.id === selId || c.spec.id === hoverId ? 1 : 0;
        const alpha = wv * ga;

        c.grp.visible = alpha > 0.015;
        c.grp.scale.setScalar(0.25 + 0.75 * wv);

        c.sunMat.uniforms.uDim.value = c.dim;
        c.sunMat.uniforms.uHi.value = isHot;
        c.sunMat.uniforms.uGlobalAlpha.value = alpha;
        c.sats.forEach((s) => {
          s.mat.uniforms.uDim.value = c.dim;
          s.mat.uniforms.uHi.value = isHot;
          s.mat.uniforms.uGlobalAlpha.value = alpha;
        });
        c.ringMats.forEach((rm, ri) => {
          rm.opacity = (ri === 0 ? 0.42 : 0.24) * c.dim * alpha;
        });
        const baseGlow = c.spec.glowOpacity ?? (c.spec.isPrimary ? 0.34 : 0.24);
        c.glow.material.opacity = baseGlow * c.dim * (1 + isHot * 0.85) * alpha;
        const gs = c.spec.sunSize * (c.spec.isPrimary ? 5.8 : 5.1) * (1 + isHot * 0.3);
        c.glow.scale.set(gs, gs, 1);
      });

      // Update Bezier Arcs with L-to-R wipe
      curvedArcs.forEach((arc, ai) => {
        const wv = wipeVisibilityAt(arc.sweep, wipeStart, wipeEnd);
        const hot = act && (arc.aId === act || arc.bId === act);
        const k = (act ? (hot ? 0.98 : 0.14) : arc.baseWeight) * wv * ga;
        for (let s = 0; s < ARC_SEGS; s++) {
          const t0 = s / ARC_SEGS;
          const t1 = (s + 1) / ARC_SEGS;
          const baseIdx = (ai * ARC_SEGS + s) * 6;
          liveColArr[baseIdx] = (arc.ca.r + (arc.cb.r - arc.ca.r) * t0) * k;
          liveColArr[baseIdx + 1] = (arc.ca.g + (arc.cb.g - arc.ca.g) * t0) * k;
          liveColArr[baseIdx + 2] = (arc.ca.b + (arc.cb.b - arc.ca.b) * t0) * k;
          liveColArr[baseIdx + 3] = (arc.ca.r + (arc.cb.r - arc.ca.r) * t1) * k;
          liveColArr[baseIdx + 4] = (arc.ca.g + (arc.cb.g - arc.ca.g) * t1) * k;
          liveColArr[baseIdx + 5] = (arc.ca.b + (arc.cb.b - arc.ca.b) * t1) * k;
        }
      });
      linksColBuf.needsUpdate = true;

      // Update Flowing Sparks
      const spPos = sparksGeo.attributes.position.array as Float32Array;
      const spCol = sparksGeo.attributes.color.array as Float32Array;
      let spIdx = 0;
      if (curFlow && !reduce) {
        curvedArcs.forEach((arc) => {
          const wv = wipeVisibilityAt(arc.sweep, wipeStart, wipeEnd);
          if (wv < 0.08) return;
          const hot = act && (arc.aId === act || arc.bId === act);
          if (act && !hot) return;
          const baseFade = (hot ? 1.15 : 0.85) * wv * ga;
          for (let j = 0; j < sparksPerArc; j++) {
            const speed = hot ? 0.00032 : 0.0002;
            const t = (ts * speed + arc.seed + j * 0.5) % 1;
            const segF = t * ARC_SEGS;
            const si = Math.min(ARC_SEGS - 1, Math.floor(segF));
            const frac = segF - si;
            tmp.lerpVectors(arc.pts[si], arc.pts[si + 1], frac);
            const fade = Math.sin(Math.PI * t) * baseFade;
            const cr = arc.ca.r + (arc.cb.r - arc.ca.r) * t;
            const cg = arc.ca.g + (arc.cb.g - arc.ca.g) * t;
            const cb = arc.ca.b + (arc.cb.b - arc.ca.b) * t;
            spPos[spIdx * 3] = tmp.x;
            spPos[spIdx * 3 + 1] = tmp.y;
            spPos[spIdx * 3 + 2] = tmp.z;
            spCol[spIdx * 3] = (cr * 0.7 + 0.3) * fade;
            spCol[spIdx * 3 + 1] = (cg * 0.7 + 0.3) * fade;
            spCol[spIdx * 3 + 2] = (cb * 0.7 + 0.3) * fade;
            spIdx++;
          }
        });
      }
      sparksGeo.setDrawRange(0, spIdx);
      sparksGeo.attributes.position.needsUpdate = true;
      sparksGeo.attributes.color.needsUpdate = true;
      sparksMat.opacity = ga;

      if (selId && clusterById[selId]) {
        const c = clusterById[selId];
        selRing.visible = true;
        selRing.position.copy(c.localPos);
        const pulse = c.spec.sunSize * (3.9 + 0.25 * Math.sin(ts * 0.0045));
        selRing.scale.set(pulse, pulse, 1);
        selRing.material.opacity = 0.85 * ga;
      } else {
        selRing.visible = false;
      }

      // Layout Labels with Hospital/Indication-style enlarged bold .s3-lab + L-to-R wipe
      centerWorld.set(0, 6, 0).applyMatrix4(root.matrixWorld);
      const centerProj = { sx: 0, sy: 0, vis: false, dist: 0, relDepth: 0 };
      projectWorld(centerWorld, centerProj);

      cam.getWorldDirection(camDir);
      const kProj = H / 2 / Math.tan((cam.fov * Math.PI) / 360);

      clusters.forEach((c) => {
        c.grp.getWorldPosition(c.worldPos);
        projectWorld(c.worldPos, c);
        c.rpx = (c.spec.sunSize * kProj) / Math.max(1, c.dist);
        const wv = wipeVisibilityAt(c.sweep, wipeStart, wipeEnd);

        if (!showLabels || !c.vis || wv < 0.05 || ga < 0.05) {
          c.labEl.style.opacity = '0';
          if (c.labOn) {
            c.labOn = false;
            c.labEl.classList.remove('on');
          }
          return;
        }

        const isHot = c.spec.id === selId || c.spec.id === hoverId;
        if (isHot !== c.labHot) {
          c.labHot = isHot;
          c.labEl.classList.toggle('hot', isHot);
          c.labW = c.labEl.offsetWidth || 72;
          c.labH = c.labEl.offsetHeight || 20;
        }
        const lw = c.labW || c.labEl.offsetWidth || 72;
        const lh = c.labH || c.labEl.offsetHeight || 20;

        const depthNorm = Math.max(0, Math.min(1, c.relDepth / 155));
        const backFade = isHot ? 1 : 1 - depthNorm * 0.68;
        const labelAlpha = Math.max(0, Math.min(1, wv * ga * backFade * (act && !isHot ? 0.52 : 1)));

        let px: number;
        let py: number;
        if (labelPlacement === 'below') {
          const belowOffset = Math.max(labelBelowPx, (labelRadiusWorld * kProj) / Math.max(1, c.dist));
          px = c.sx - lw * 0.5;
          py = c.sy + belowOffset;
        } else {
          const dx = c.sx - centerProj.sx;
          const dy = c.sy - centerProj.sy;
          const len = Math.hypot(dx, dy) || 1;
          const ux = dx / len;
          const uy = dy / len;
          const gap = Math.max(12, c.rpx + 10);
          px = c.sx + ux * (gap + lw * 0.45) - lw * 0.5;
          py = c.sy + uy * (gap + lh * 0.45) - lh * 0.5;
        }
        const minX = W >= 1024 && interactiveHero ? W * 0.45 : 10;
        px = Math.max(minX, Math.min(W - lw - 14, px));
        py = Math.max(76, Math.min(H - lh - 18, py));

        c.labEl.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0)`;
        c.labEl.style.opacity = labelAlpha.toFixed(3);
        const interactive = labelAlpha > 0.32;
        if (interactive !== c.labOn) {
          c.labOn = interactive;
          c.labEl.classList.toggle('on', interactive);
        }
      });
    },
  };
}

// =========================================================================
// STAGE 1: 全周期医药业务解决方案 (仅 3 个核心节点：研发立项 · 出海FTO · 商业化)
//   - 节点样式对齐第一屏右侧节点 (Fresnel 核心 + 双倾角轨道环 + 绕行卫星球 + 粗体白字标签)
//   - 节点图形参考图二：玻璃分子球棍模型 / 测地线专利网络球 / 多面体水晶簇 + 各自星盘底座
//   - 三者之间采用现有 LineSegments2 + 流光粒子曲线相互连接
// =========================================================================
export function createSolutionsStage(ctx: SubSceneBuildContext): SubSceneController {
  const posRd: [number, number, number] = [-124, -20, 48];
  const posFto: [number, number, number] = [0, 10, 0];
  const posComm: [number, number, number] = [124, 34, -44];

  const specs: SubClusterSpec[] = [
    {
      id: 'Pipeline',
      label: '研发立项',
      pos: posRd,
      sunSize: 10.6,
      color: '#33D2CF',
      satCount: 4,
      ringTiltX: 0.44,
      ringTiltZ: -0.26,
      ringRadiiMul: [3.25, 4.35],
      glowOpacity: 0.28,
      hitRadius: 46,
      isPrimary: true,
    },
    {
      id: 'FtoOpinion',
      label: '出海FTO',
      pos: posFto,
      sunSize: 9.2,
      color: '#7CE7E5',
      satCount: 4,
      ringTiltX: 0.34,
      ringTiltZ: 0.24,
      ringRadiiMul: [4.25, 5.35],
      glowOpacity: 0.14,
      hitRadius: 48,
      isPrimary: true,
    },
    {
      id: 'Approval',
      label: '商业化',
      pos: posComm,
      sunSize: 8.4,
      color: '#A8A9FA',
      satCount: 4,
      ringTiltX: -0.36,
      ringTiltZ: 0.3,
      ringRadiiMul: [4.35, 5.55],
      glowOpacity: 0.22,
      hitRadius: 48,
      isPrimary: true,
    },
  ];

  // Primary direct chords between the 3 nodes
  const chords: Array<[string, string, number]> = [
    ['Pipeline', 'FtoOpinion', 0.94],
    ['FtoOpinion', 'Approval', 0.94],
    ['Pipeline', 'Approval', 0.48],
  ];

  // Multi-strand sweeping curved Bezier ribbons matching Image 2's glowing arcs
  const extraArcs = [
    {
      p0: posRd,
      p2: posFto,
      ctrlOffset: [-8, 52, -34] as [number, number, number],
      ca: '#33D2CF',
      cb: '#7CE7E5',
      aId: 'Pipeline',
      bId: 'FtoOpinion',
      weight: 0.78,
    },
    {
      p0: posRd,
      p2: posFto,
      ctrlOffset: [10, -40, 36] as [number, number, number],
      ca: '#5EEAD4',
      cb: '#9698FA',
      aId: 'Pipeline',
      bId: 'FtoOpinion',
      weight: 0.72,
    },
    {
      p0: posFto,
      p2: posComm,
      ctrlOffset: [-6, 54, -30] as [number, number, number],
      ca: '#7CE7E5',
      cb: '#A8A9FA',
      aId: 'FtoOpinion',
      bId: 'Approval',
      weight: 0.78,
    },
    {
      p0: posFto,
      p2: posComm,
      ctrlOffset: [10, -38, 34] as [number, number, number],
      ca: '#8F91F8',
      cb: '#C4C5FF',
      aId: 'FtoOpinion',
      bId: 'Approval',
      weight: 0.72,
    },
    {
      p0: posRd,
      p2: posComm,
      ctrlOffset: [0, -68, 58] as [number, number, number],
      ca: '#33D2CF',
      cb: '#A8A9FA',
      aId: 'Pipeline',
      bId: 'Approval',
      weight: 0.44,
    },
  ];

  let animTick: ((dt: number, ts: number, ramp: number) => void) | null = null;

  const ctrl = buildStageCommon(
    ctx,
    specs,
    chords,
    extraArcs,
    (spinGroup, wipeables) => {
      const registerWipe = (
        mesh: THREE.Object3D,
        mat: THREE.Material & { opacity: number },
        baseOpacity: number,
        xWorld: number,
      ) => {
        wipeables.push({
          mesh,
          mat,
          baseOpacity,
          sweep: sweepFromX(xWorld),
          baseScale: mesh.scale.clone(),
        });
      };

      // Shared precision astrolabe tick-ring pedestal builder (Image 2 dials)
      const addAstrolabePedestal = (
        center: [number, number, number],
        radius: number,
        primaryHex: string,
        secondaryHex: string,
      ) => {
        const dial = new THREE.Group();
        dial.position.set(center[0], center[1] - 28, center[2]);
        spinGroup.add(dial);

        const outerMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
        });
        const outerTorus = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.52, 8, 96), outerMat);
        outerTorus.rotation.x = Math.PI / 2;
        dial.add(outerTorus);
        registerWipe(outerTorus, outerMat, 0.56, center[0]);

        const midMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color(secondaryHex),
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
        });
        const midTorus = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, 0.36, 8, 84), midMat);
        midTorus.rotation.x = Math.PI / 2;
        dial.add(midTorus);
        registerWipe(midTorus, midMat, 0.4, center[0]);

        const innerRingPts: THREE.Vector3[] = [];
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          innerRingPts.push(new THREE.Vector3(Math.cos(a) * radius * 0.56, 0, Math.sin(a) * radius * 0.56));
        }
        const innerMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        });
        const innerLoop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(innerRingPts), innerMat);
        dial.add(innerLoop);
        registerWipe(innerLoop, innerMat, 0.34, center[0]);

        // 48 radial dial tick marks + 4 outer reticle ticks
        const tickPts: number[] = [];
        for (let i = 0; i < 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          const r0 = i % 4 === 0 ? radius * 0.8 : radius * 0.85;
          const r1 = radius * 0.96;
          tickPts.push(Math.cos(a) * r0, 0, Math.sin(a) * r0, Math.cos(a) * r1, 0, Math.sin(a) * r1);
        }
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          const r0 = radius * 1.03;
          const r1 = radius * 1.24;
          tickPts.push(Math.cos(a) * r0, 0, Math.sin(a) * r0, Math.cos(a) * r1, 0, Math.sin(a) * r1);
        }
        const ticksGeo = new THREE.BufferGeometry();
        ticksGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPts, 3));
        const ticksMat = new THREE.LineBasicMaterial({
          color: new THREE.Color(primaryHex),
          transparent: true,
          opacity: 0.52,
          depthWrite: false,
        });
        const ticksMesh = new THREE.LineSegments(ticksGeo, ticksMat);
        dial.add(ticksMesh);
        registerWipe(ticksMesh, ticksMat, 0.52, center[0]);

        return dial;
      };

      const dialRd = addAstrolabePedestal(posRd, 54, '#33D2CF', '#60A5FA');
      const dialFto = addAstrolabePedestal(posFto, 57, '#5EEAD4', '#8F91F8');
      const dialComm = addAstrolabePedestal(posComm, 57, '#7CE7E5', '#A8A9FA');

      // ---------------------------------------------------------------------
      // NODE 1 (研发立项): Glass Molecular Ball-and-Stick Sculpture (Image 2 left)
      // ---------------------------------------------------------------------
      const molGroup = new THREE.Group();
      molGroup.position.set(...posRd);
      spinGroup.add(molGroup);

      const up = new THREE.Vector3(0, 1, 0);
      const branchDirs: Array<{ dir: [number, number, number]; len: number; rSphere: number }> = [
        { dir: [-0.78, 0.56, 0.28], len: 27.5, rSphere: 6.4 },
        { dir: [0.82, 0.44, -0.35], len: 26.8, rSphere: 6.1 },
        { dir: [-0.62, -0.54, 0.56], len: 25.5, rSphere: 6.5 },
        { dir: [0.76, -0.44, 0.48], len: 28.5, rSphere: 6.8 },
        { dir: [0.08, 0.88, -0.42], len: 23.2, rSphere: 5.2 },
        { dir: [-0.22, -0.78, -0.58], len: 22.6, rSphere: 5.0 },
      ];

      branchDirs.forEach((b) => {
        const vDir = new THREE.Vector3(...b.dir).normalize();
        const endPt = vDir.clone().multiplyScalar(b.len);

        const strutMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#8BF7F3'),
          emissive: new THREE.Color('#13A9A6'),
          emissiveIntensity: 0.45,
          roughness: 0.14,
          metalness: 0.12,
          clearcoat: 1,
          transparent: true,
          opacity: 0.82,
        });
        const strut = new THREE.Mesh(ctx.unitCylGeo, strutMat);
        strut.position.copy(endPt).multiplyScalar(0.5);
        strut.quaternion.setFromUnitVectors(up, vDir);
        strut.scale.set(1.95, b.len, 1.95);
        molGroup.add(strut);
        registerWipe(strut, strutMat, 0.82, posRd[0] + endPt.x * 0.5);

        const orbMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#7DF6F1'),
          emissive: new THREE.Color('#14B8A6'),
          emissiveIntensity: 0.44,
          roughness: 0.1,
          metalness: 0.08,
          clearcoat: 1,
          transparent: true,
          opacity: 0.84,
        });
        const orb = new THREE.Mesh(ctx.unitSphereGeo, orbMat);
        orb.position.copy(endPt);
        orb.scale.setScalar(b.rSphere);
        molGroup.add(orb);
        registerWipe(orb, orbMat, 0.84, posRd[0] + endPt.x);

        // Luminous inner core pearl inside each glass atom
        const coreMat = new THREE.MeshBasicMaterial({
          color: new THREE.Color('#D4FFFD'),
          transparent: true,
          opacity: 0.65,
        });
        const core = new THREE.Mesh(ctx.unitSphereGeo, coreMat);
        core.position.copy(endPt);
        core.scale.setScalar(b.rSphere * 0.44);
        molGroup.add(core);
        registerWipe(core, coreMat, 0.65, posRd[0] + endPt.x);
      });

      // ---------------------------------------------------------------------
      // NODE 2 (出海FTO): Geodesic Triangulated Network Sphere (Image 2 center)
      // ---------------------------------------------------------------------
      const geoGroup = new THREE.Group();
      geoGroup.position.set(...posFto);
      spinGroup.add(geoGroup);

      const icoGeo = new THREE.IcosahedronGeometry(30.5, 1);
      const icoPos = icoGeo.attributes.position;
      const uniqueVerts: THREE.Vector3[] = [];
      const vertIndexMap = new Map<string, number>();

      const getVertIndex = (v: THREE.Vector3): number => {
        const k = `${v.x.toFixed(2)}_${v.y.toFixed(2)}_${v.z.toFixed(2)}`;
        const found = vertIndexMap.get(k);
        if (found !== undefined) return found;
        const idx = uniqueVerts.length;
        uniqueVerts.push(v.clone());
        vertIndexMap.set(k, idx);
        return idx;
      };

      const uniqueEdges: Array<[number, number]> = [];
      const edgeSeen = new Set<string>();
      const pushEdge = (ia: number, ib: number) => {
        if (ia === ib) return;
        const k = ia < ib ? `${ia}_${ib}` : `${ib}_${ia}`;
        if (edgeSeen.has(k)) return;
        edgeSeen.add(k);
        uniqueEdges.push([ia, ib]);
      };

      for (let i = 0; i < icoPos.count; i += 3) {
        const ia = getVertIndex(new THREE.Vector3().fromBufferAttribute(icoPos, i));
        const ib = getVertIndex(new THREE.Vector3().fromBufferAttribute(icoPos, i + 1));
        const ic = getVertIndex(new THREE.Vector3().fromBufferAttribute(icoPos, i + 2));
        pushEdge(ia, ib);
        pushEdge(ib, ic);
        pushEdge(ic, ia);
      }

      const cyanSide = new THREE.Color('#5EEAD4');
      const violetSide = new THREE.Color('#B5B8FA');

      // Vertex-colored geodesic edge lines (clean volumetric gradient cyan -> violet)
      const edgePositions = new Float32Array(uniqueEdges.length * 6);
      const edgeColors = new Float32Array(uniqueEdges.length * 6);
      uniqueEdges.forEach(([ia, ib], ei) => {
        const va = uniqueVerts[ia];
        const vb = uniqueVerts[ib];
        const ta = Math.max(0, Math.min(1, (va.x + 31) / 62));
        const tb = Math.max(0, Math.min(1, (vb.x + 31) / 62));
        const ca = cyanSide.clone().lerp(violetSide, ta);
        const cb = cyanSide.clone().lerp(violetSide, tb);
        const o = ei * 6;
        edgePositions[o] = va.x;
        edgePositions[o + 1] = va.y;
        edgePositions[o + 2] = va.z;
        edgePositions[o + 3] = vb.x;
        edgePositions[o + 4] = vb.y;
        edgePositions[o + 5] = vb.z;
        edgeColors[o] = ca.r;
        edgeColors[o + 1] = ca.g;
        edgeColors[o + 2] = ca.b;
        edgeColors[o + 3] = cb.r;
        edgeColors[o + 4] = cb.g;
        edgeColors[o + 5] = cb.b;
      });
      const geoNetBuf = new THREE.BufferGeometry();
      geoNetBuf.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
      geoNetBuf.setAttribute('color', new THREE.BufferAttribute(edgeColors, 3));
      const geoNetMat = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
      });
      const geoNetMesh = new THREE.LineSegments(geoNetBuf, geoNetMat);
      geoGroup.add(geoNetMesh);
      registerWipe(geoNetMesh, geoNetMat, 0.85, posFto[0]);

      // Translucent geodesic faceted inner shell for subtle crystalline volume
      const geoShellMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#6D7EF5'),
        emissive: new THREE.Color('#1B4B72'),
        emissiveIntensity: 0.35,
        roughness: 0.2,
        metalness: 0.1,
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      });
      const geoShell = new THREE.Mesh(icoGeo, geoShellMat);
      geoGroup.add(geoShell);
      registerWipe(geoShell, geoShellMat, 0.12, posFto[0]);

      // Glowing vertex beads on every geodesic intersection
      uniqueVerts.forEach((v) => {
        const t = Math.max(0, Math.min(1, (v.x + 31) / 62));
        const col = cyanSide.clone().lerp(violetSide, t);
        const beadMat = new THREE.MeshPhysicalMaterial({
          color: col,
          emissive: col.clone().multiplyScalar(0.75),
          emissiveIntensity: 0.78,
          roughness: 0.14,
          transparent: true,
          opacity: 0.94,
        });
        const bead = new THREE.Mesh(ctx.unitSphereGeo, beadMat);
        bead.position.copy(v);
        bead.scale.setScalar(1.75);
        geoGroup.add(bead);
        registerWipe(bead, beadMat, 0.94, posFto[0] + v.x);
      });

      // ---------------------------------------------------------------------
      // NODE 3 (商业化): Faceted Translucent Crystal Prism Cluster (Image 2 right)
      // ---------------------------------------------------------------------
      const crystalGroup = new THREE.Group();
      crystalGroup.position.set(...posComm);
      spinGroup.add(crystalGroup);

      const addCrystalPrism = (
        radius: number,
        bodyH: number,
        tipH: number,
        pos: [number, number, number],
        rot: [number, number, number],
        bodyHex: string,
        emHex: string,
        edgeHex: string,
      ) => {
        const shard = new THREE.Group();
        shard.position.set(...pos);
        shard.rotation.set(...rot);
        crystalGroup.add(shard);

        const bodyGeo = new THREE.CylinderGeometry(radius, radius * 0.92, bodyH, 6, 1);
        const topGeo = new THREE.ConeGeometry(radius, tipH, 6, 1);
        topGeo.translate(0, bodyH * 0.5 + tipH * 0.5, 0);
        const botGeo = new THREE.ConeGeometry(radius * 0.92, tipH * 0.85, 6, 1);
        botGeo.rotateX(Math.PI);
        botGeo.translate(0, -(bodyH * 0.5 + tipH * 0.425), 0);

        const mat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(bodyHex),
          emissive: new THREE.Color(emHex),
          emissiveIntensity: 0.52,
          roughness: 0.1,
          metalness: 0.16,
          clearcoat: 1,
          flatShading: true,
          transparent: true,
          opacity: 0.72,
        });

        const parts = [bodyGeo, topGeo, botGeo];
        parts.forEach((g) => {
          const m = new THREE.Mesh(g, mat);
          shard.add(m);
          registerWipe(m, mat, 0.72, posComm[0] + pos[0]);

          const edgeMat = new THREE.LineBasicMaterial({
            color: new THREE.Color(edgeHex),
            transparent: true,
            opacity: 0.78,
          });
          const edges = new THREE.LineSegments(new THREE.EdgesGeometry(g, 18), edgeMat);
          shard.add(edges);
          registerWipe(edges, edgeMat, 0.78, posComm[0] + pos[0]);
        });
      };

      // Tall central faceted crystal + flanking left/right/front crystal shards
      addCrystalPrism(10.8, 26, 16, [0, 4.5, 0], [0.06, 0.25, 0], '#A8A9FA', '#5B57D9', '#D6F8FF');
      addCrystalPrism(7.8, 19, 12.5, [-14, -2, 3], [0.14, 0.5, 0.42], '#7CE7E5', '#20B2AF', '#C9FFFC');
      addCrystalPrism(8.0, 20.5, 13, [14, -1.5, -3], [-0.14, -0.4, -0.44], '#B5B8FA', '#6D68F5', '#E2DCFF');
      addCrystalPrism(6.2, 14, 9.5, [2.2, -5.8, 11], [0.34, 0.1, -0.2], '#8F91F8', '#3B82F6', '#D4EEFF');

      animTick = (dt, ts) => {
        dialRd.rotation.y += dt * 0.14;
        dialFto.rotation.y -= dt * 0.12;
        dialComm.rotation.y += dt * 0.15;

        molGroup.rotation.y += dt * 0.26;
        molGroup.position.y = posRd[1] + Math.sin(ts * 0.0014) * 2.0;

        geoGroup.rotation.y -= dt * 0.2;
        geoGroup.rotation.x = Math.sin(ts * 0.0009) * 0.12;
        geoGroup.position.y = posFto[1] + Math.sin(ts * 0.0014 + 1.4) * 2.0;

        crystalGroup.rotation.y += dt * 0.22;
        crystalGroup.position.y = posComm[1] + Math.sin(ts * 0.0014 + 2.8) * 2.0;
      };
    },
    { showGuideRings: false, labelPlacement: 'below', labelBelowPx: 88, labelRadiusWorld: 56 },
  );

  const origUpdate = ctrl.update;
  ctrl.update = (params) => {
    if (!ctx.reduce && animTick && params.ga > 0.01 && params.wipeEnd > 0.01) {
      animTick(params.dt, params.ts, params.autoRotateRamp);
    }
    origUpdate(params);
  };
  return ctrl;
}

// =========================================================================
// STAGE 2: 医药数据治理与本体算法 (千万级实数治理 · 毫秒级图谱推演)
// =========================================================================
export function createGovernanceStage(ctx: SubSceneBuildContext): SubSceneController {
  const specs: SubClusterSpec[] = [
    // Upper Core Hub + Ontology Algorithm Neighbors
    { id: 'Target', label: '毫秒级图谱推演', pos: [0, 34, 0], sunSize: 6.4, color: '#33D2CF', satCount: 5, ringTiltX: 0.28, ringTiltZ: -0.22, isPrimary: true },
    { id: 'Standard', label: '102 类医药本体', pos: [-114, 18, 28], sunSize: 5.4, color: '#5EEAD4', satCount: 4, ringTiltX: -0.34, ringTiltZ: 0.26, isPrimary: true },
    { id: 'DrugLabel', label: '自动化清洗质控', pos: [-88, -32, -74], sunSize: 4.8, color: '#38DFDC', satCount: 3, ringTiltX: 0.38, ringTiltZ: -0.2 },
    { id: 'Drug', label: '千万级实数沉淀', pos: [114, -18, 44], sunSize: 5.4, color: '#A8A9FA', satCount: 4, ringTiltX: -0.32, ringTiltZ: 0.3, isPrimary: true },
    { id: 'Endpoint', label: '领域推理算法', pos: [54, 62, 34], sunSize: 4.6, color: '#7CE7E5', satCount: 3, ringTiltX: 0.3, ringTiltZ: 0.24 },
    { id: 'Patent', label: '全球专利数据', pos: [98, 24, -68], sunSize: 4.7, color: '#8F91F8', satCount: 4, ringTiltX: -0.36, ringTiltZ: -0.22 },
    { id: 'ClinicalTrial', label: '临床试验数据', pos: [-118, -24, 62], sunSize: 4.7, color: '#2DD4BF', satCount: 4, ringTiltX: 0.4, ringTiltZ: 0.16 },
    { id: 'Approval', label: '监管与审评', pos: [34, -44, 108], sunSize: 4.5, color: '#B5B8FA', satCount: 3, ringTiltX: -0.28, ringTiltZ: 0.34 },
    { id: 'Literature', label: '文献原稿溯源', pos: [-34, -46, 98], sunSize: 4.4, color: '#5CCDF6', satCount: 3, ringTiltX: 0.34, ringTiltZ: -0.26 },
    { id: 'SafetySignal', label: '安全警戒信号', pos: [-44, 64, -44], sunSize: 4.3, color: '#9D9FF9', satCount: 3, ringTiltX: -0.3, ringTiltZ: 0.22 },
  ];

  const chords: Array<[string, string, number]> = [
    ['Target', 'Standard', 0.85],
    ['Target', 'Drug', 0.85],
    ['Target', 'Endpoint', 0.72],
    ['Target', 'Patent', 0.62],
    ['Target', 'SafetySignal', 0.62],
    ['Standard', 'ClinicalTrial', 0.68],
    ['Standard', 'DrugLabel', 0.68],
    ['Drug', 'Approval', 0.64],
    ['Drug', 'Patent', 0.58],
    ['ClinicalTrial', 'Literature', 0.56],
    ['Literature', 'Approval', 0.54],
    ['DrugLabel', 'SafetySignal', 0.5],
  ];

  // 14 upward hyperbolic data-stream curves funneling from bottom governance tier (-48) into geodesic core (+34)
  const streamArcs: Array<{
    p0: [number, number, number];
    p2: [number, number, number];
    ctrlOffset: [number, number, number];
    ca: string;
    cb: string;
    aId?: string;
    bId?: string;
    weight?: number;
  }> = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const r0 = 92;
    const r1 = 18;
    const isCyan = i % 2 === 0;
    streamArcs.push({
      p0: [Math.cos(a) * r0, -48, Math.sin(a) * r0],
      p2: [Math.cos(a + 0.55) * r1, 26, Math.sin(a + 0.55) * r1],
      ctrlOffset: [-Math.cos(a) * 28, 12, -Math.sin(a) * 28],
      ca: isCyan ? '#33D2CF' : '#8F91F8',
      cb: isCyan ? '#7CE7E5' : '#C4C5FF',
      aId: 'Target',
      bId: isCyan ? 'Standard' : 'Drug',
      weight: 0.62,
    });
  }

  let animTick: ((dt: number) => void) | null = null;

  const ctrl = buildStageCommon(ctx, specs, chords, streamArcs, (spinGroup, wipeables) => {
    const registerWipe = (
      mesh: THREE.Object3D,
      mat: THREE.Material & { opacity: number },
      baseOpacity: number,
      xWorld: number,
    ) => {
      wipeables.push({
        mesh,
        mat,
        baseOpacity,
        sweep: sweepFromX(xWorld),
        baseScale: mesh.scale.clone(),
      });
    };

    // 1. Three Stacked Counter-Rotating 3D Data Governance Filter Rings (y = -48, -24, 0)
    const tierSpecs = [
      { y: -48, r: 96, tube: 1.05, col: '#8F91F8', em: '#5B57D9', ticks: 36 },
      { y: -24, r: 74, tube: 0.9, col: '#5EEAD4', em: '#0E9F9C', ticks: 28 },
      { y: -2, r: 52, tube: 0.8, col: '#33D2CF', em: '#19B8B4', ticks: 20 },
    ];
    const tierGroups: THREE.Group[] = [];

    tierSpecs.forEach((ts, idx) => {
      const tg = new THREE.Group();
      tg.position.y = ts.y;
      spinGroup.add(tg);
      tierGroups.push(tg);

      const tMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(ts.col),
        emissive: new THREE.Color(ts.em),
        emissiveIntensity: 0.55,
        metalness: 0.35,
        roughness: 0.22,
        transparent: true,
        opacity: 0.85,
      });
      const torus = new THREE.Mesh(new THREE.TorusGeometry(ts.r, ts.tube, 12, 96), tMat);
      torus.rotation.x = Math.PI / 2;
      tg.add(torus);
      registerWipe(torus, tMat, 0.85, idx === 0 ? -40 : 0);

      // 3D radial tick pillars representing structured governance verification
      for (let i = 0; i < ts.ticks; i++) {
        const a = (i / ts.ticks) * Math.PI * 2;
        const tickMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(ts.col),
          emissive: new THREE.Color(ts.em),
          emissiveIntensity: 0.48,
          transparent: true,
          opacity: i % 3 === 0 ? 0.82 : 0.45,
        });
        const tick = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 2.2, i % 3 === 0 ? 5.2 : 2.8),
          tickMat,
        );
        const rx = Math.cos(a) * (ts.r - 3.2);
        const rz = Math.sin(a) * (ts.r - 3.2);
        tick.position.set(rx, 0, rz);
        tick.rotation.y = -a + Math.PI / 2;
        tg.add(tick);
        registerWipe(tick, tickMat, i % 3 === 0 ? 0.82 : 0.45, rx);
      }
    });

    // 2. Upper Central Geodesic Knowledge-Graph Crystal Core (y = 34)
    const graphCore = new THREE.Group();
    graphCore.position.set(0, 34, 0);
    spinGroup.add(graphCore);

    const geoWireMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#7CE7E5'),
      transparent: true,
      opacity: 0.55,
    });
    const geoWire = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(26, 1)),
      geoWireMat,
    );
    graphCore.add(geoWire);
    registerWipe(geoWire, geoWireMat, 0.55, 0);

    // Twin high-speed telemetry gyroscope rings around the graph core
    const teleMat1 = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#33D2CF'),
      emissive: new THREE.Color('#0E9F9C'),
      emissiveIntensity: 0.6,
      metalness: 0.35,
      roughness: 0.2,
      transparent: true,
      opacity: 0.88,
    });
    const teleRing1 = new THREE.Mesh(new THREE.TorusGeometry(35, 0.72, 10, 72), teleMat1);
    teleRing1.rotation.set(0.55, 0.2, 0);
    graphCore.add(teleRing1);
    registerWipe(teleRing1, teleMat1, 0.88, 0);

    const teleMat2 = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#B5B8FA'),
      emissive: new THREE.Color('#6D68F5'),
      emissiveIntensity: 0.6,
      metalness: 0.35,
      roughness: 0.2,
      transparent: true,
      opacity: 0.86,
    });
    const teleRing2 = new THREE.Mesh(new THREE.TorusGeometry(42, 0.68, 10, 72), teleMat2);
    teleRing2.rotation.set(-0.6, 0.35, 0.4);
    graphCore.add(teleRing2);
    registerWipe(teleRing2, teleMat2, 0.86, 0);

    // 12 glowing geodesic vertex beads
    const icoPos = new THREE.IcosahedronGeometry(26, 0).attributes.position;
    const seenV = new Set<string>();
    for (let i = 0; i < icoPos.count; i++) {
      const vx = icoPos.getX(i);
      const vy = icoPos.getY(i);
      const vz = icoPos.getZ(i);
      const key = `${vx.toFixed(1)}_${vy.toFixed(1)}_${vz.toFixed(1)}`;
      if (seenV.has(key)) continue;
      seenV.add(key);
      const bMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(vy >= 0 ? '#5EEAD4' : '#A8A9FA'),
        emissive: new THREE.Color(vy >= 0 ? '#2DD4BF' : '#7C79F2'),
        emissiveIntensity: 0.75,
        roughness: 0.16,
        transparent: true,
        opacity: 0.94,
      });
      const bead = new THREE.Mesh(ctx.unitSphereGeo, bMat);
      bead.position.set(vx, vy, vz);
      bead.scale.setScalar(1.45);
      graphCore.add(bead);
      registerWipe(bead, bMat, 0.94, vx);
    }

    animTick = (dt) => {
      tierGroups[0].rotation.y += dt * 0.12;
      tierGroups[1].rotation.y -= dt * 0.16;
      tierGroups[2].rotation.y += dt * 0.2;
      geoWire.rotation.y -= dt * 0.22;
      teleRing1.rotation.z += dt * 0.32;
      teleRing2.rotation.x -= dt * 0.26;
    };
  });

  const origUpdate = ctrl.update;
  ctrl.update = (params) => {
    if (!ctx.reduce && animTick && params.ga > 0.01 && params.wipeEnd > 0.01) {
      animTick(params.dt);
    }
    origUpdate(params);
  };
  return ctrl;
}
