import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AccessoryKey,
  ActionType,
  BgType,
  CameraTarget,
  GiftKey,
  MoodType,
  PhotoAdjust,
  RouteId,
} from '../types/game';

export interface ThreeHeroStageHandle {
  captureSafeCanvas: () => HTMLCanvasElement | null;
  triggerGiftDrop: (gift: GiftKey) => void;
  resetCamera: (cam?: CameraTarget) => void;
  setDanceVideoElement: (videoEl: HTMLVideoElement | null, open: boolean) => void;
}

interface ThreeHeroStageProps {
  selectedRoute: RouteId;
  bgKey: BgType;
  mood: MoodType;
  action: ActionType;
  cameraTarget: CameraTarget;
  cameraTilt: number;
  autoOrbit: boolean;
  isHorrorMode: boolean;
  isOmenMode: boolean;
  isStudioMode: boolean;
  studioAccessories: Record<AccessoryKey, boolean>;
  photoUrl: string | null;
  usePhotoFace: boolean;
  photoAdjust: PhotoAdjust;
  dizzyTrigger: number;
  spicyTrigger: number;
  onTapPart: (part: 'antenna' | 'belly' | 'face' | 'body', xPct: number, yPct: number) => void;
}

const SCENE_LIGHTS: Record<
  BgType,
  { hemiSky: number; hemiGnd: number; key: number; keyInt: number; glow: number; glowInt: number; rim: number }
> = {
  sakura: { hemiSky: 0xfff5fa, hemiGnd: 0xffd1e8, key: 0xfffaf2, keyInt: 1.05, glow: 0xf472b6, glowInt: 0.85, rim: 0xffe0f2 },
  yoyo: { hemiSky: 0xffffff, hemiGnd: 0xfef08a, key: 0xfffbeb, keyInt: 1.18, glow: 0x38bdf8, glowInt: 0.88, rim: 0xf472b6 },
  infirmary: { hemiSky: 0xffffff, hemiGnd: 0xffeef6, key: 0xfff8e1, keyInt: 1.15, glow: 0xffc8dd, glowInt: 0.58, rim: 0xe0f2fe },
  sunset: { hemiSky: 0xffd6b3, hemiGnd: 0x6d28d9, key: 0xff9e64, keyInt: 1.22, glow: 0xf43f5e, glowInt: 0.9, rim: 0xfbbf24 },
  rain: { hemiSky: 0xcbd5e1, hemiGnd: 0x334155, key: 0xdbeafe, keyInt: 0.82, glow: 0x60a5fa, glowInt: 0.72, rim: 0x93c5fd },
  starry: { hemiSky: 0x818cf8, hemiGnd: 0x1e1b4b, key: 0xe0e7ff, keyInt: 0.88, glow: 0xf472b6, glowInt: 1.15, rim: 0xc084fc },
  magic: { hemiSky: 0xe9d5ff, hemiGnd: 0x3b0764, key: 0xf5d0fe, keyInt: 1.06, glow: 0xa855f7, glowInt: 1.15, rim: 0x38bdf8 },
  castle: { hemiSky: 0xfecdd3, hemiGnd: 0x3b0764, key: 0xfde047, keyInt: 0.96, glow: 0xe11d48, glowInt: 1.05, rim: 0xc084fc },
  office: { hemiSky: 0xe2e8f0, hemiGnd: 0x0f172a, key: 0xfef3c7, keyInt: 1.12, glow: 0xe2c28b, glowInt: 0.85, rim: 0x93c5fd },
  meta: { hemiSky: 0xa7f3d0, hemiGnd: 0x064e3b, key: 0xd1fae5, keyInt: 1.02, glow: 0x10b981, glowInt: 1.15, rim: 0x34d399 },
  horror: { hemiSky: 0x1b1210, hemiGnd: 0x040203, key: 0xffb86c, keyInt: 0.92, glow: 0xb91c1c, glowInt: 1.25, rim: 0x6b1010 },
};

const _lookTarget = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createPhotoReliefGeometry(radius: number): THREE.BufferGeometry {
  const radialSegs = 48;
  const ringSegs = 32;
  const positions: number[] = [0, 0, 0];
  const uvs: number[] = [0.5, 0.5];
  const indices: number[] = [];

  for (let r = 1; r <= ringSegs; r++) {
    const dist = (r / ringSegs) * radius;
    for (let s = 0; s < radialSegs; s++) {
      const angle = (s / radialSegs) * Math.PI * 2;
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      positions.push(x, y, 0);
      uvs.push(0.5 + x / (radius * 2), 0.5 + y / (radius * 2));
    }
  }
  for (let s = 0; s < radialSegs; s++) {
    indices.push(0, 1 + s, 1 + ((s + 1) % radialSegs));
  }
  for (let r = 1; r < ringSegs; r++) {
    const row = 1 + (r - 1) * radialSegs;
    const nextRow = 1 + r * radialSegs;
    for (let s = 0; s < radialSegs; s++) {
      const next = (s + 1) % radialSegs;
      indices.push(row + s, nextRow + s, row + next, row + next, nextRow + s, nextRow + next);
    }
  }

  const g2 = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) =>
    Math.exp(-0.5 * (((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
  const yaw = 0.65;
  for (let i = 0; i < positions.length / 3; i++) {
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    const nx = x / radius;
    const ny = y / radius;
    const dome = Math.sqrt(Math.max(0, 1.0 - Math.min(1.0, (nx - yaw * 0.1) ** 2 + ny * ny))) * 0.42;
    const nose =
      g2(nx, ny, yaw * 0.34, 0.04, 0.14, 0.18) * 0.15 +
      g2(nx, ny, yaw * 0.38, -0.08, 0.14, 0.12) * 0.2;
    const cheek = g2(nx, ny, -0.3, -0.18, 0.34, 0.28) * 0.1;
    const edge = Math.max(0, 1.0 - (nx * nx + ny * ny));
    positions[i * 3 + 2] = (dome + (nose + cheek) * edge) * 0.72;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function markHitPart(group: THREE.Object3D, partName: string) {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.userData.hitPart = partName;
    }
  });
}

function createHorrorVeinTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Gaunt pale-shadowed base (uncanny monster skin rather than gore)
    ctx.fillStyle = '#c4a6b0';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle dark crevice shading
    for (let i = 0; i < 24; i++) {
      const bx = (Math.sin(i * 53.7) * 0.5 + 0.5) * 512;
      const by = (Math.cos(i * 37.3) * 0.5 + 0.5) * 512;
      const br = 30 + (i % 5) * 16;
      const bg = ctx.createRadialGradient(bx, by, 4, bx, by, br);
      bg.addColorStop(0, 'rgba(30, 12, 18, 0.28)');
      bg.addColorStop(1, 'rgba(196, 166, 176, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fine delicate dark-crimson hairline veins
    const drawBranch = (x: number, y: number, ang: number, len: number, width: number, depth: number) => {
      if (depth <= 0 || len < 6) return;
      const nx = x + Math.cos(ang) * len;
      const ny = y + Math.sin(ang) * len;
      ctx.strokeStyle = 'rgba(153, 27, 27, 0.36)';
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      drawBranch(nx, ny, ang + 0.42, len * 0.72, width * 0.68, depth - 1);
      drawBranch(nx, ny, ang - 0.44, len * 0.68, width * 0.65, depth - 1);
    };

    for (let s = 0; s < 16; s++) {
      drawBranch((s * 97) % 512, (s * 149) % 512, (s * 1.7) % (Math.PI * 2), 42, 1.8, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createFaceVeinOverlayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    // Deep hollow shadow vignette + sunken eye socket shadows
    const edgeGrad = ctx.createRadialGradient(256, 256, 130, 256, 256, 256);
    edgeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeGrad.addColorStop(0.72, 'rgba(12, 4, 8, 0.32)');
    edgeGrad.addColorStop(1, 'rgba(5, 0, 4, 0.78)');
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle hollow dark shadows around eyes & fine hairline veins
    [168, 344].forEach((ex) => {
      const eg = ctx.createRadialGradient(ex, 206, 8, ex, 206, 52);
      eg.addColorStop(0, 'rgba(10, 4, 6, 0.45)');
      eg.addColorStop(1, 'rgba(10, 4, 6, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, 206, 52, 0, Math.PI * 2);
      ctx.fill();
    });

    const drawFaceVein = (x: number, y: number, ang: number, len: number, w: number, depth: number) => {
      if (depth <= 0 || len < 5) return;
      const nx = x + Math.cos(ang) * len;
      const ny = y + Math.sin(ang) * len;
      ctx.strokeStyle = 'rgba(140, 15, 28, 0.42)';
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      drawFaceVein(nx, ny, ang + 0.36, len * 0.72, w * 0.68, depth - 1);
      drawFaceVein(nx, ny, ang - 0.38, len * 0.7, w * 0.66, depth - 1);
    };

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      drawFaceVein(256 + Math.cos(a) * 238, 256 + Math.sin(a) * 238, a + Math.PI, 32, 1.6, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMiniGarbageTruckMesh(): THREE.Group {
  const truck = new THREE.Group();
  const yellowBodyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.28, metalness: 0.1 });
  const greenBinMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.35 });
  const cabMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.22), cabMat);
  cab.position.set(0.2, 0.15, 0);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.11, 0.19), glassMat);
  windshield.position.set(0.315, 0.18, 0);

  const hopper = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.25, 0.23), yellowBodyMat);
  hopper.position.set(-0.08, 0.165, 0);
  const recycleBin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.045, 0.14, 12), greenBinMat);
  recycleBin.position.set(-0.28, 0.12, 0.05);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xff4500,
    emissiveIntensity: 1.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), beaconMat);
  beacon.position.set(0.2, 0.28, 0);
  truck.userData.beaconMat = beaconMat;

  const wheelCoords: [number, number, number][] = [
    [0.2, 0.05, 0.11],
    [0.2, 0.05, -0.11],
    [-0.14, 0.05, 0.11],
    [-0.14, 0.05, -0.11],
  ];
  wheelCoords.forEach((wp) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14), wheelMat);
    w.rotation.x = Math.PI / 2;
    w.position.set(wp[0], wp[1], wp[2]);
    truck.add(w);
  });

  truck.add(cab, windshield, hopper, recycleBin, beacon);
  return truck;
}

function drawDanceStageVisual(
  ctx2d: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  const bg = ctx2d.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.5, '#581c87');
  bg.addColorStop(1, '#be185d');
  ctx2d.fillStyle = bg;
  ctx2d.fillRect(0, 0, w, h);

  // Volumetric spotlights
  ctx2d.save();
  ctx2d.globalCompositeOperation = 'screen';
  for (let i = 0; i < 3; i++) {
    const x = w * (0.2 + i * 0.3) + Math.sin(t * 2.2 + i) * 18;
    const beam = ctx2d.createLinearGradient(x, 0, x, h);
    beam.addColorStop(0, i % 2 === 0 ? 'rgba(253,224,71,0.38)' : 'rgba(244,114,182,0.38)');
    beam.addColorStop(1, 'rgba(255,255,255,0)');
    ctx2d.fillStyle = beam;
    ctx2d.beginPath();
    ctx2d.moveTo(x - 10, 0);
    ctx2d.lineTo(x + 10, 0);
    ctx2d.lineTo(x + 56, h);
    ctx2d.lineTo(x - 56, h);
    ctx2d.closePath();
    ctx2d.fill();
  }
  ctx2d.restore();

  // Animated dancing idol silhouette emblem
  const bob = Math.abs(Math.sin(t * 6.8)) * 14;
  const tilt = Math.sin(t * 3.4) * 0.14;
  ctx2d.save();
  ctx2d.translate(w / 2, h * 0.46 - bob);
  ctx2d.rotate(tilt);

  // Glow ring
  ctx2d.strokeStyle = 'rgba(253, 224, 71, 0.72)';
  ctx2d.lineWidth = 4;
  ctx2d.beginPath();
  ctx2d.arc(0, 0, 62 + Math.sin(t * 6) * 4, 0, Math.PI * 2);
  ctx2d.stroke();

  // Pink hood + antennas
  ctx2d.strokeStyle = '#ffffff';
  ctx2d.lineWidth = 4;
  ctx2d.beginPath();
  ctx2d.moveTo(-18, -32);
  ctx2d.lineTo(-34, -56);
  ctx2d.moveTo(18, -32);
  ctx2d.lineTo(34, -56);
  ctx2d.stroke();
  ctx2d.fillStyle = '#fde047';
  ctx2d.beginPath();
  ctx2d.arc(-34, -56, 7, 0, Math.PI * 2);
  ctx2d.arc(34, -56, 7, 0, Math.PI * 2);
  ctx2d.fill();

  ctx2d.fillStyle = '#ff1688';
  ctx2d.beginPath();
  ctx2d.arc(0, 0, 42, 0, Math.PI * 2);
  ctx2d.fill();
  ctx2d.fillStyle = '#d49b7b';
  ctx2d.beginPath();
  ctx2d.arc(0, 2, 29, 0, Math.PI * 2);
  ctx2d.fill();
  // Glasses
  ctx2d.strokeStyle = '#18181b';
  ctx2d.lineWidth = 3;
  ctx2d.strokeRect(-22, -7, 18, 12);
  ctx2d.strokeRect(4, -7, 18, 12);
  ctx2d.beginPath();
  ctx2d.moveTo(-4, -1);
  ctx2d.lineTo(4, -1);
  ctx2d.stroke();
  ctx2d.restore();

  // Equalizer bars at bottom
  const barCount = 14;
  const bw = (w - 32) / barCount;
  for (let b = 0; b < barCount; b++) {
    const bh = 12 + Math.abs(Math.sin(t * 7.5 + b * 0.7)) * 46;
    ctx2d.fillStyle = b % 2 === 0 ? '#fde047' : '#f472b6';
    ctx2d.fillRect(16 + b * bw + 2, h - 22 - bh, bw - 4, bh);
  }

  // LIVE badge
  ctx2d.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx2d.fillRect(16, 16, 118, 28);
  ctx2d.fillStyle = Math.sin(t * 5) > 0 ? '#ef4444' : '#fb7185';
  ctx2d.beginPath();
  ctx2d.arc(32, 30, 5, 0, Math.PI * 2);
  ctx2d.fill();
  ctx2d.fillStyle = '#fef08a';
  ctx2d.font = 'bold 13px sans-serif';
  ctx2d.textAlign = 'left';
  ctx2d.fillText('LIVE · 熱舞頻道', 44, 35);
}

export const ThreeHeroStage = forwardRef<ThreeHeroStageHandle, ThreeHeroStageProps>((props, ref) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);
  const stateRef = useRef(props);
  stateRef.current = props;

  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    hemiLight: THREE.HemisphereLight;
    keyLight: THREE.DirectionalLight;
    pinkGlowLight: THREE.PointLight;
    rimLight: THREE.DirectionalLight;
    caterpillarGroup: THREE.Group;
    headAssembly: THREE.Group;
    sculptedFaceGroup: THREE.Group;
    photoFaceMesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    leftAntennaGroup: THREE.Group;
    rightAntennaGroup: THREE.Group;
    tailGroup: THREE.Group;
    tongueMesh: THREE.Mesh;
    leftCheekMesh: THREE.Mesh;
    rightCheekMesh: THREE.Mesh;
    pinkMat: THREE.MeshStandardMaterial;
    pinkDeepMat: THREE.MeshStandardMaterial;
    yellowMat: THREE.MeshStandardMaterial;
    creamMat: THREE.MeshStandardMaterial;
    skinMat: THREE.MeshStandardMaterial;
    whiteEyeMat: THREE.MeshStandardMaterial;
    sculptedPupils: THREE.Mesh[];
    faceVeinOverlay: THREE.Mesh;
    horrorVeinTex: THREE.CanvasTexture;
    faceVeinTex: THREE.CanvasTexture;
    bodySegments: THREE.Group[];
    armMeshes: THREE.Mesh[];
    legMeshes: THREE.Mesh[];
    accGroups: Partial<Record<AccessoryKey, THREE.Group>>;
    horrorEyesList: THREE.Group[];
    propellerBladesGroup: THREE.Group | null;
    garbageTruckOrbitGroup: THREE.Group | null;
    garbageTruckBeaconMat: THREE.MeshStandardMaterial | null;
    giftTrayGroup: THREE.Group;
    giftItemHolder: THREE.Group;
    stageRingOuter: THREE.Mesh;
    stageRingInner: THREE.Mesh;
    stageBeams: THREE.Mesh[];
    stageScreenGroup: THREE.Group;
    stageScreenMat: THREE.MeshBasicMaterial;
    danceVideoTexture: THREE.VideoTexture | null;
    danceFallbackCanvas: HTMLCanvasElement;
    danceFallbackCtx: CanvasRenderingContext2D | null;
    danceFallbackTex: THREE.CanvasTexture;
    danceVideoEl: HTMLVideoElement | null;
    isDanceVideoOpen: boolean;
    contextLost: boolean;
    camState: {
      theta: number;
      phi: number;
      radius: number;
      lookY: number;
      targetTheta: number;
      targetPhi: number;
      targetRadius: number;
      targetLookY: number;
      userZoom: number;
      tilt: number;
    };
    pointerTrack: { x: number; y: number };
    giftTrayTimer: number;
    dizzyTimer: number;
    spicyRedTimer: number;
    photoTexture: THREE.Texture | null;
    photoImgAspect: number;
    updateEnvironment: () => void;
    updateAccessories: () => void;
    applyPhotoTexTransform: () => void;
  } | null>(null);

  useImperativeHandle(ref, () => ({
    captureSafeCanvas: () => {
      const ctx = sceneRef.current;
      if (!ctx || ctx.contextLost) return null;
      try {
        ctx.renderer.render(ctx.scene, ctx.camera);
        try {
          ctx.renderer.domElement.toDataURL('image/png');
          return ctx.renderer.domElement;
        } catch {
          const prevPhoto = ctx.photoFaceMesh.visible;
          const prevSculpt = ctx.sculptedFaceGroup.visible;
          ctx.photoFaceMesh.visible = false;
          ctx.sculptedFaceGroup.visible = true;
          ctx.renderer.render(ctx.scene, ctx.camera);
          const off = document.createElement('canvas');
          off.width = ctx.renderer.domElement.width;
          off.height = ctx.renderer.domElement.height;
          off.getContext('2d')?.drawImage(ctx.renderer.domElement, 0, 0);
          ctx.photoFaceMesh.visible = prevPhoto;
          ctx.sculptedFaceGroup.visible = prevSculpt;
          ctx.renderer.render(ctx.scene, ctx.camera);
          return off;
        }
      } catch {
        return null;
      }
    },
    triggerGiftDrop: (gift: GiftKey) => {
      const ctx = sceneRef.current;
      if (!ctx) return;
      while (ctx.giftItemHolder.children.length > 0) {
        ctx.giftItemHolder.remove(ctx.giftItemHolder.children[0]);
      }
      if (gift === 'truck') {
        const m = createMiniGarbageTruckMesh();
        m.scale.setScalar(1.15);
        ctx.giftItemHolder.add(m);
      } else if (gift === 'cake') {
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.26, 0.26, 0.16, 24),
          new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.45 })
        );
        base.position.y = 0.08;
        const icing = new THREE.Mesh(
          new THREE.CylinderGeometry(0.265, 0.265, 0.05, 24),
          new THREE.MeshStandardMaterial({ color: 0xff75b5, roughness: 0.3 })
        );
        icing.position.y = 0.16;
        ctx.giftItemHolder.add(base, icing);
        for (let i = 0; i < 3; i++) {
          const ang = (i / 3) * Math.PI * 2;
          const berry = new THREE.Mesh(
            new THREE.ConeGeometry(0.055, 0.1, 12),
            new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.25 })
          );
          berry.position.set(Math.cos(ang) * 0.11, 0.23, Math.sin(ang) * 0.11);
          ctx.giftItemHolder.add(berry);
        }
      } else if (gift === 'latte') {
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.15, 0.12, 0.26, 20),
          new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
        );
        cup.position.y = 0.13;
        const coffee = new THREE.Mesh(
          new THREE.CylinderGeometry(0.142, 0.142, 0.02, 20),
          new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.3 })
        );
        coffee.position.y = 0.255;
        ctx.giftItemHolder.add(cup, coffee);
      } else if (gift === 'glasses') {
        const fMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.25 });
        [-0.14, 0.14].forEach((gx) => {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 20), fMat);
          ring.scale.set(1.2, 0.85, 1);
          ring.position.set(gx, 0.12, 0);
          ctx.giftItemHolder.add(ring);
        });
      } else if (gift === 'garlic') {
        const bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 18, 14),
          new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.5 })
        );
        bulb.scale.set(1.1, 0.9, 1.1);
        bulb.position.y = 0.14;
        ctx.giftItemHolder.add(bulb);
      } else if (gift === 'chili') {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.18, 0.14, 0),
          new THREE.Vector3(0, 0.09, 0.04),
          new THREE.Vector3(0.2, 0.18, 0),
        ]);
        const pod = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 16, 0.048, 10, false),
          new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x450a0a, roughness: 0.2 })
        );
        ctx.giftItemHolder.add(pod);
      }
      ctx.giftItemHolder.scale.setScalar(1);
      ctx.giftItemHolder.position.set(0, 0.04, 0);
      ctx.giftTrayGroup.visible = true;
      ctx.giftTrayTimer = 2.6;
    },
    resetCamera: (cam?: CameraTarget) => {
      const ctx = sceneRef.current;
      if (!ctx) return;
      ctx.camState.userZoom = 1.0;
      ctx.camState.targetPhi = cam?.phi ?? 1.46;
      ctx.camState.targetTheta = cam?.theta ?? -0.22;
      ctx.camState.targetRadius = cam?.radius ?? 6.2;
      ctx.camState.targetLookY = cam?.lookY ?? 0.12;
    },
    setDanceVideoElement: (videoEl, open) => {
      const ctx = sceneRef.current;
      if (!ctx) return;
      ctx.danceVideoEl = videoEl;
      ctx.isDanceVideoOpen = open;
      if (open) {
        const videoReady =
          !!videoEl && !videoEl.error && videoEl.readyState >= 2 && videoEl.videoWidth > 0;
        if (videoReady) {
          try {
            if (!ctx.danceVideoTexture) {
              ctx.danceVideoTexture = new THREE.VideoTexture(videoEl);
              ctx.danceVideoTexture.colorSpace = THREE.SRGBColorSpace;
              ctx.danceVideoTexture.minFilter = THREE.LinearFilter;
              ctx.danceVideoTexture.magFilter = THREE.LinearFilter;
            }
            ctx.stageScreenMat.map = ctx.danceVideoTexture;
            ctx.stageScreenMat.needsUpdate = true;
            ctx.stageScreenGroup.visible = true;
            return;
          } catch {
            // Fall through to animated procedural canvas texture
          }
        }
        if (ctx.danceFallbackCtx) {
          drawDanceStageVisual(ctx.danceFallbackCtx, ctx.danceFallbackCanvas.width, ctx.danceFallbackCanvas.height, 0);
          ctx.danceFallbackTex.needsUpdate = true;
        }
        ctx.stageScreenMat.map = ctx.danceFallbackTex;
        ctx.stageScreenMat.needsUpdate = true;
        ctx.stageScreenGroup.visible = true;
      } else {
        ctx.stageScreenGroup.visible = false;
      }
    },
  }));

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);

    let renderer: THREE.WebGLRenderer;
    let envTex: THREE.Texture | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      container.appendChild(renderer.domElement);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmremGenerator.dispose();
    } catch {
      setWebglError(true);
      return;
    }

    const hemiLight = new THREE.HemisphereLight(0xfff5fa, 0xffd1e8, 0.92);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.0);
    keyLight.position.set(4.5, 7.5, 6.5);
    scene.add(keyLight);
    const pinkGlowLight = new THREE.PointLight(0xff66b2, 0.75, 14);
    pinkGlowLight.position.set(-3, 2, 4);
    scene.add(pinkGlowLight);
    const rimLight = new THREE.DirectionalLight(0xffe0f2, 0.55);
    rimLight.position.set(-2, 4, -6);
    scene.add(rimLight);

    const caterpillarGroup = new THREE.Group();
    caterpillarGroup.position.y = 0.35;
    scene.add(caterpillarGroup);

    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff1688, roughness: 0.34, metalness: 0.04 });
    const pinkDeepMat = new THREE.MeshStandardMaterial({ color: 0xe60c7a, roughness: 0.38, metalness: 0.04 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffd62e, roughness: 0.28, metalness: 0.05 });
    const redCheekMat = new THREE.MeshStandardMaterial({ color: 0xf4130a, roughness: 0.28, emissive: 0x220004 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfbe5d5, roughness: 0.48 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });

    const headAssembly = new THREE.Group();
    headAssembly.position.set(0.18, 0.98, 0.14);
    caterpillarGroup.add(headAssembly);

    const hoodRing = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.38, 32, 56), pinkMat);
    hoodRing.scale.set(1.03, 0.98, 1.15);
    hoodRing.userData.hitPart = 'body';
    headAssembly.add(hoodRing);

    const hoodBack = new THREE.Mesh(
      new THREE.SphereGeometry(1.68, 40, 30, 0, Math.PI * 2, 0, Math.PI * 0.62),
      pinkMat
    );
    hoodBack.rotation.x = -Math.PI / 2;
    hoodBack.position.set(0, 0, -0.05);
    hoodBack.userData.hitPart = 'body';
    headAssembly.add(hoodBack);

    const innerBack = new THREE.Mesh(
      new THREE.CircleGeometry(1.16, 36),
      new THREE.MeshStandardMaterial({ color: 0xd99e78, roughness: 0.85 })
    );
    innerBack.position.set(0, 0, -0.52);
    headAssembly.add(innerBack);

    const leftCheekMesh = new THREE.Mesh(new THREE.SphereGeometry(0.37, 24, 20), redCheekMat);
    leftCheekMesh.scale.set(0.95, 1.05, 0.38);
    leftCheekMesh.position.set(-0.98, -0.78, 0.42);
    leftCheekMesh.rotation.set(0.18, -0.35, 0.32);
    leftCheekMesh.userData.hitPart = 'body';
    headAssembly.add(leftCheekMesh);

    const rightCheekMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 20), redCheekMat);
    rightCheekMesh.scale.set(0.88, 1.08, 0.38);
    rightCheekMesh.position.set(1.22, -0.32, 0.36);
    rightCheekMesh.rotation.set(0.08, 0.48, -0.15);
    rightCheekMesh.userData.hitPart = 'body';
    headAssembly.add(rightCheekMesh);

    const buildAntenna = (isRight: boolean) => {
      const g = new THREE.Group();
      const dir = isRight ? 1 : -1;
      const base = isRight ? new THREE.Vector3(0.88, 1.32, -0.05) : new THREE.Vector3(-1.32, 0.72, -0.02);
      const mid = isRight ? new THREE.Vector3(1.18, 1.56, 0.02) : new THREE.Vector3(-1.66, 0.85, 0.02);
      const tip = isRight ? new THREE.Vector3(1.48, 1.72, 0.06) : new THREE.Vector3(-1.98, 0.84, 0.05);
      g.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3([base, mid, tip]), 16, 0.052, 10, false),
          whiteMat
        )
      );
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 22), yellowMat);
      ball.position.copy(tip).add(new THREE.Vector3(dir * 0.14, 0.08, 0));
      g.add(ball);
      markHitPart(g, 'antenna');
      return g;
    };
    const leftAntennaGroup = buildAntenna(false);
    const rightAntennaGroup = buildAntenna(true);
    headAssembly.add(leftAntennaGroup, rightAntennaGroup);

    // Build sculpted 3/4 face with silver-trim glasses
    const sculptedFaceGroup = new THREE.Group();
    sculptedFaceGroup.position.set(-0.08, -0.02, 0.16);
    sculptedFaceGroup.rotation.set(-0.04, 0.56, 0.05);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd49b7b, roughness: 0.6 });
    const headGeo = new THREE.SphereGeometry(0.92, 48, 38);
    const pos = headGeo.attributes.position;
    const g2 = (x: number, y: number, cx: number, cy: number, sx: number, sy: number) =>
      Math.exp(-0.5 * (((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) * 0.94;
      const y = pos.getY(i) * 1.05;
      let z = pos.getZ(i);
      if (z > 0.1) {
        const w = Math.min(1, (z - 0.1) / 0.55);
        z += (g2(x, y, 0, -0.1, 0.13, 0.11) * 0.2 + g2(x, y, -0.34, -0.16, 0.22, 0.19) * 0.09) * w;
      }
      pos.setXYZ(i, x, y, z);
    }
    headGeo.computeVertexNormals();
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.userData.hitPart = 'face';
    sculptedFaceGroup.add(headMesh);

    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a110d, roughness: 0.15 });
    const whiteEyeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
    const sculptedPupils: THREE.Mesh[] = [];
    [-0.27, 0.27].forEach((ex) => {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), whiteEyeMat);
      sclera.position.set(ex, 0.13, 0.81);
      sculptedFaceGroup.add(sclera);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), eyeMat);
      pupil.position.set(ex - 0.03, 0.13, 0.89);
      sculptedPupils.push(pupil);
      sculptedFaceGroup.add(pupil);
    });

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.26, metalness: 0.18 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.92 });
    const glassesGroup = new THREE.Group();
    glassesGroup.position.set(0, 0.135, 0.97);
    sculptedFaceGroup.add(glassesGroup);

    [-0.29, 0.29].forEach((cx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.024, 10, 28), frameMat);
      ring.scale.set(1.25, 0.85, 1);
      ring.position.set(cx, 0, 0);
      ring.userData.hitPart = 'face';
      glassesGroup.add(ring);
    });
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.15, 10), frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.055, 0.01);
    glassesGroup.add(bridge);

    [-1, 1].forEach((side) => {
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.048, 0.85), frameMat);
      temple.position.set(side * 0.53, 0.045, -0.4);
      glassesGroup.add(temple);
      const accent = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.052, 0.024), silverMat);
      accent.position.set(side * 0.528, 0.045, -0.14);
      glassesGroup.add(accent);
    });

    const lipMat = new THREE.MeshStandardMaterial({ color: 0xb86a69, roughness: 0.48 });
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.038, 10, 20, Math.PI), lipMat);
    lip.position.set(0, -0.41, 0.84);
    sculptedFaceGroup.add(lip);

    const tongueMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.125, 20, 16),
      new THREE.MeshStandardMaterial({ color: 0xde828a, roughness: 0.35 })
    );
    tongueMesh.scale.set(1.18, 0.42, 1.25);
    tongueMesh.position.set(-0.045, -0.415, 0.925);
    tongueMesh.rotation.set(0.24, -0.22, -0.14);
    sculptedFaceGroup.add(tongueMesh);

    const hairMat = new THREE.MeshStandardMaterial({ color: 0x161517, roughness: 0.78 });
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.955, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.48),
      hairMat
    );
    hairCap.position.set(0, 0.05, -0.04);
    hairCap.rotation.x = -0.16;
    sculptedFaceGroup.add(hairCap);
    headAssembly.add(sculptedFaceGroup);

    const photoFaceMesh = new THREE.Mesh(
      createPhotoReliefGeometry(1.1),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 })
    );
    photoFaceMesh.position.set(0, 0, 0.02);
    photoFaceMesh.visible = false;
    photoFaceMesh.userData.hitPart = 'face';
    headAssembly.add(photoFaceMesh);

    // Bloodshot capillary vein textures & Face Vein Overlay (for Horror transformation!)
    const horrorVeinTex = createHorrorVeinTexture();
    const faceVeinTex = createFaceVeinOverlayTexture();
    const faceVeinOverlay = new THREE.Mesh(
      createPhotoReliefGeometry(1.115),
      new THREE.MeshBasicMaterial({
        map: faceVeinTex,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      })
    );
    faceVeinOverlay.position.set(0, 0, 0.032);
    faceVeinOverlay.visible = false;
    headAssembly.add(faceVeinOverlay);

    // Body segments
    const bodyGroup = new THREE.Group();
    caterpillarGroup.add(bodyGroup);
    const bodySegments: THREE.Group[] = [];
    const segDefs = [
      { pos: [0.46, -0.58, 0.08], r: 0.48, scale: [1.05, 0.78, 1.05], belly: true, bs: [0.68, 0.56, 0.35], bp: [0.28, 0, 0.36] },
      { pos: [0.48, -1.04, 0.1], r: 0.5, scale: [1.06, 0.86, 1.08], belly: true, bs: [0.74, 0.66, 0.36], bp: [0.3, -0.02, 0.38] },
      { pos: [0.32, -1.46, 0.04], r: 0.54, scale: [1.08, 0.94, 1.08], belly: true, bs: [0.78, 0.74, 0.36], bp: [0.34, -0.08, 0.36] },
      { pos: [-0.26, -1.44, -0.14], r: 0.45, scale: [1.04, 0.96, 1.0], belly: false },
      { pos: [-0.74, -1.36, -0.28], r: 0.37, scale: [1.02, 0.96, 0.98], belly: false },
    ];
    segDefs.forEach((seg, idx) => {
      const sg = new THREE.Group();
      sg.position.set(seg.pos[0], seg.pos[1], seg.pos[2]);
      sg.userData.basePos = new THREE.Vector3(seg.pos[0], seg.pos[1], seg.pos[2]);
      const sp = new THREE.Mesh(new THREE.SphereGeometry(seg.r, 28, 20), idx % 2 === 0 ? pinkMat : pinkDeepMat);
      sp.scale.set(seg.scale[0], seg.scale[1], seg.scale[2]);
      sp.userData.hitPart = 'body';
      sg.add(sp);
      if (seg.belly && seg.bs && seg.bp) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(seg.r * 0.92, 20, 16), creamMat);
        b.scale.set(seg.bs[0], seg.bs[1], seg.bs[2]);
        b.position.set(seg.bp[0], seg.bp[1], seg.bp[2]);
        b.rotation.y = 0.62;
        b.userData.hitPart = 'belly';
        sg.add(b);
      }
      bodySegments.push(sg);
      bodyGroup.add(sg);
    });

    const armMeshes: THREE.Mesh[] = [];
    const legMeshes: THREE.Mesh[] = [];
    const limbDefs = [
      [0.32, -0.58, 0.56, 0.25, 0.4, -0.55, 1.45, 0.72, 0.78],
      [0.95, -0.52, 0.22, 0.1, -0.3, 0.45, 1.35, 0.68, 0.74],
      [0.14, -0.96, 0.48, 0.1, 0.3, 0.65, 1.32, 0.76, 0.78],
      [1.0, -0.88, 0.16, 0.05, -0.2, 0.42, 1.32, 0.72, 0.75],
      [0.14, -1.68, 0.42, 0.18, 0.2, 0.12, 0.92, 1.52, 0.92],
      [0.84, -1.66, 0.14, 0.1, -0.2, -0.15, 0.86, 1.32, 0.86],
      [-0.56, -1.66, 0.08, 0.08, 0.2, -0.35, 0.84, 1.38, 0.84],
    ];
    limbDefs.forEach((l, idx) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), yellowMat);
      m.position.set(l[0], l[1], l[2]);
      m.rotation.set(l[3], l[4], l[5]);
      m.scale.set(l[6], l[7], l[8]);
      m.userData.basePos = new THREE.Vector3(l[0], l[1], l[2]);
      m.userData.baseRot = new THREE.Euler(l[3], l[4], l[5]);
      m.userData.baseScale = new THREE.Vector3(l[6], l[7], l[8]);
      m.userData.hitPart = 'body';
      if (idx < 4) armMeshes.push(m);
      else legMeshes.push(m);
      bodyGroup.add(m);
    });

    const tailGroup = new THREE.Group();
    tailGroup.position.set(-0.96, -1.24, -0.34);
    bodyGroup.add(tailGroup);
    tailGroup.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(-0.18, 0.14, -0.02),
            new THREE.Vector3(-0.34, 0.26, -0.04),
          ]),
          10,
          0.045,
          8,
          false
        ),
        whiteMat
      )
    );
    const tailBall = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 18), yellowMat);
    tailBall.position.set(-0.46, 0.36, -0.05);
    tailGroup.add(tailBall);
    markHitPart(tailGroup, 'antenna');

    // Accessories
    const accGroups: Partial<Record<AccessoryKey, THREE.Group>> = {};
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.88, emissive: 0x331f00 });
    const gemMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.15, emissive: 0x500724 });

    // 1. Butterfly
    const bf = new THREE.Group();
    bf.position.set(0.75, 1.62, 0.25);
    bf.rotation.z = -0.25;
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0x713f12, roughness: 0.3, side: THREE.DoubleSide });
    const lw = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), wingMat);
    lw.position.set(-0.15, 0.08, 0);
    lw.scale.set(1.1, 0.75, 1);
    lw.name = 'leftWing';
    const rw = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), wingMat);
    rw.position.set(0.15, 0.08, 0);
    rw.scale.set(1.1, 0.75, 1);
    rw.name = 'rightWing';
    const bfBody = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    bf.add(lw, rw, bfBody);
    headAssembly.add(bf);
    accGroups.butterfly = bf;

    // 2. Umbrella
    const umb = new THREE.Group();
    umb.position.set(-0.35, 1.45, 0.25);
    umb.rotation.z = 0.24;
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.42),
      new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.56, roughness: 0.12, side: THREE.DoubleSide })
    );
    canopy.position.y = 0.45;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.35, 10), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    pole.position.y = 1.05;
    umb.add(canopy, pole);
    headAssembly.add(umb);
    accGroups.umbrella = umb;

    // 3. Crown
    const crown = new THREE.Group();
    crown.position.set(0, 1.66, 0.08);
    crown.add(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.38, 0.22, 24, 1, true), goldMat));
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), goldMat);
      spike.position.set(Math.cos(ang) * 0.42, 0.22, Math.sin(ang) * 0.42);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), gemMat);
      gem.position.set(Math.cos(ang) * 0.44, 0.02, Math.sin(ang) * 0.44);
      crown.add(spike, gem);
    }
    headAssembly.add(crown);
    accGroups.crown = crown;

    // 4. Sword
    const sword = new THREE.Group();
    sword.position.set(1.42, -0.58, 0.38);
    sword.rotation.set(0.15, -0.2, -0.32);
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 1.48, 0.035),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.55, roughness: 0.15, metalness: 0.9 })
    );
    blade.position.y = 0.78;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.09), goldMat);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.32, 10), new THREE.MeshStandardMaterial({ color: 0x7f1d1d }));
    grip.position.y = -0.18;
    sword.add(blade, guard, grip);
    caterpillarGroup.add(sword);
    accGroups.sword = sword;

    // 5. Magic Circle
    const circle = new THREE.Group();
    circle.position.set(0.1, -1.78, 0);
    circle.rotation.x = -Math.PI / 2;
    const magicMat = new THREE.MeshBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    circle.add(
      new THREE.Mesh(new THREE.RingGeometry(1.42, 1.54, 48), magicMat),
      new THREE.Mesh(new THREE.RingGeometry(0.95, 1.03, 36), magicMat),
      new THREE.Mesh(new THREE.RingGeometry(1.18, 1.24, 3), magicMat)
    );
    caterpillarGroup.add(circle);
    accGroups.circle = circle;

    // 6. Red Tie
    const tie = new THREE.Group();
    tie.position.set(0.76, -0.45, 0.42);
    tie.rotation.set(0.12, 0.58, 0);
    const tieMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), tieMat);
    const bodyTie = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.52, 4), tieMat);
    bodyTie.rotation.x = Math.PI;
    bodyTie.position.y = -0.28;
    tie.add(knot, bodyTie);
    caterpillarGroup.add(tie);
    accGroups.tie = tie;

    // 7. Office coffee & contract
    const office = new THREE.Group();
    const cupGroup = new THREE.Group();
    cupGroup.position.set(1.22, -0.46, 0.36);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.24, 18), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }));
    const coffeeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 18), new THREE.MeshStandardMaterial({ color: 0x451a03 }));
    coffeeTop.position.y = 0.115;
    cupGroup.add(cup, coffeeTop);
    const contract = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.02), new THREE.MeshStandardMaterial({ color: 0xfce7f3, roughness: 0.5 }));
    contract.position.set(-0.22, -0.86, 0.62);
    contract.rotation.set(-0.2, 0.35, 0.15);
    office.add(cupGroup, contract);
    caterpillarGroup.add(office);
    accGroups.office = office;

    // 8. Propeller Hat
    const propHat = new THREE.Group();
    propHat.position.set(0.05, 1.66, 0.12);
    propHat.rotation.z = -0.14;
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.46, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3 })
    );
    const capBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.54, 0.05, 24),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 })
    );
    const propStick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e })
    );
    propStick.position.y = 0.52;
    const propellerBladesGroup = new THREE.Group();
    propellerBladesGroup.position.y = 0.64;
    propellerBladesGroup.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.02, 0.11), new THREE.MeshStandardMaterial({ color: 0xfef08a })),
      new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.02, 0.68), new THREE.MeshStandardMaterial({ color: 0xf472b6 }))
    );
    propHat.add(capDome, capBrim, propStick, propellerBladesGroup);
    headAssembly.add(propHat);
    accGroups.propeller = propHat;

    // 9. Garbage Truck Orbit
    const garbageTruckOrbitGroup = new THREE.Group();
    garbageTruckOrbitGroup.position.set(0.1, -1.78, 0);
    const miniTruck = createMiniGarbageTruckMesh();
    miniTruck.position.set(1.58, 0, 0);
    miniTruck.rotation.y = -Math.PI / 2;
    miniTruck.scale.setScalar(1.25);
    const garbageTruckBeaconMat = miniTruck.userData.beaconMat as THREE.MeshStandardMaterial;
    garbageTruckOrbitGroup.add(miniTruck);
    caterpillarGroup.add(garbageTruckOrbitGroup);
    accGroups.truck = garbageTruckOrbitGroup;

    // 10. Horror Eyes
    const horrorEyesGroup = new THREE.Group();
    const horrorEyesList: THREE.Group[] = [];
    const scleraRedMat = new THREE.MeshStandardMaterial({ color: 0xfee2e2, emissive: 0x450a0a, roughness: 0.2 });
    const irisRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, roughness: 0.15 });
    const pupilDarkMat = new THREE.MeshBasicMaterial({ color: 0x050000 });
    for (let i = 0; i < 6; i++) {
      const eg = new THREE.Group();
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 14), scleraRedMat);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 12), irisRedMat);
      iris.position.z = 0.15;
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), pupilDarkMat);
      pupil.position.z = 0.22;
      eg.add(ball, iris, pupil);
      eg.userData = {
        baseAngle: (i / 6) * Math.PI * 2,
        dist: 1.95 + (i % 2) * 0.38,
        baseY: -0.2 + (i % 3) * 0.85,
        phase: i * 1.1,
      };
      horrorEyesList.push(eg);
      horrorEyesGroup.add(eg);
    }
    caterpillarGroup.add(horrorEyesGroup);
    accGroups.eyes = horrorEyesGroup;

    // Gift Tray
    const giftTrayGroup = new THREE.Group();
    giftTrayGroup.position.set(0.32, -0.28, 1.38);
    giftTrayGroup.visible = false;
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.38, 0.045, 32),
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, roughness: 0.12 })
    );
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.48, 0.018, 12, 32),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.25, metalness: 0.4 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.022;
    const giftItemHolder = new THREE.Group();
    giftItemHolder.position.y = 0.04;
    giftTrayGroup.add(plate, rim, giftItemHolder);
    caterpillarGroup.add(giftTrayGroup);

    // Deepspace Luminous Stage
    const worldStageGroup = new THREE.Group();
    worldStageGroup.position.set(0.1, -1.44, 0);
    scene.add(worldStageGroup);

    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.55, 0.16, 48),
      new THREE.MeshStandardMaterial({ color: 0x151b33, roughness: 0.25, metalness: 0.55 })
    );
    baseDisc.position.y = -0.08;
    worldStageGroup.add(baseDisc);

    const stageRingOuter = new THREE.Mesh(
      new THREE.RingGeometry(2.15, 2.32, 48),
      new THREE.MeshBasicMaterial({ color: 0xf4a6b8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    stageRingOuter.rotation.x = -Math.PI / 2;
    stageRingOuter.position.y = 0.014;

    const stageRingInner = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.62, 48),
      new THREE.MeshBasicMaterial({ color: 0xe2c28b, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    stageRingInner.rotation.x = -Math.PI / 2;
    stageRingInner.position.y = 0.02;
    worldStageGroup.add(stageRingOuter, stageRingInner);

    const stageBeams: THREE.Mesh[] = [];
    const beamColors = [0xf4a6b8, 0xa5b4fc, 0xe2c28b, 0xc084fc];
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.4;
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(0.95, 5.4, 24, 1, true),
        new THREE.MeshBasicMaterial({
          color: beamColors[i],
          transparent: true,
          opacity: 0.06,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      beam.position.set(Math.cos(ang) * 1.9, 2.6, Math.sin(ang) * 1.9);
      beam.rotation.z = Math.cos(ang) * 0.24;
      beam.rotation.x = -Math.sin(ang) * 0.24;
      worldStageGroup.add(beam);
      stageBeams.push(beam);
    }

    const stageScreenGroup = new THREE.Group();
    stageScreenGroup.position.set(-1.65, 2.15, -1.95);
    stageScreenGroup.rotation.y = 0.34;
    stageScreenGroup.visible = false;
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(2.15, 3.45, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.25, metalness: 0.75, emissive: 0x220818 })
    );
    const stageScreenMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 3.22), stageScreenMat);
    screenPlane.position.z = 0.08;
    stageScreenGroup.add(bezel, screenPlane);
    worldStageGroup.add(stageScreenGroup);

    const camState = {
      theta: -0.22,
      phi: 1.46,
      radius: 6.2,
      lookY: 0.12,
      targetTheta: -0.22,
      targetPhi: 1.46,
      targetRadius: 6.2,
      targetLookY: 0.12,
      userZoom: 1.0,
      tilt: 0,
    };

    const pointerTrack = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();

    const updateEnvironment = () => {
      const s = stateRef.current;
      const cfg = SCENE_LIGHTS[s.bgKey] || SCENE_LIGHTS.starry;
      hemiLight.color.setHex(cfg.hemiSky);
      hemiLight.groundColor.setHex(cfg.hemiGnd);
      keyLight.color.setHex(cfg.key);
      keyLight.intensity = cfg.keyInt;
      pinkGlowLight.color.setHex(cfg.glow);
      pinkGlowLight.intensity = cfg.glowInt;
      rimLight.color.setHex(cfg.rim);
    };

    const updateAccessories = () => {
      const s = stateRef.current;
      if (s.isStudioMode) {
        (Object.keys(accGroups) as AccessoryKey[]).forEach((k) => {
          const g = accGroups[k];
          if (g) g.visible = !!s.studioAccessories[k];
        });
      } else {
        const horror = s.isHorrorMode;
        if (accGroups.butterfly) accGroups.butterfly.visible = !horror && s.selectedRoute === 'campus';
        if (accGroups.umbrella) accGroups.umbrella.visible = !horror && s.selectedRoute === 'campus' && s.bgKey === 'rain';
        if (accGroups.crown) accGroups.crown.visible = !horror && (s.selectedRoute === 'fantasy' || s.selectedRoute === 'meta');
        if (accGroups.sword) accGroups.sword.visible = !horror && s.selectedRoute === 'fantasy';
        if (accGroups.circle) accGroups.circle.visible = !horror && (s.selectedRoute === 'fantasy' || s.selectedRoute === 'meta');
        if (accGroups.tie) accGroups.tie.visible = !horror && s.selectedRoute === 'office';
        if (accGroups.office) accGroups.office.visible = !horror && s.selectedRoute === 'office';
        if (accGroups.propeller) accGroups.propeller.visible = !horror && s.selectedRoute === 'yoyo';
        if (accGroups.truck) accGroups.truck.visible = !horror && s.selectedRoute === 'yoyo';
        if (accGroups.eyes) accGroups.eyes.visible = horror;
      }

      const horror = s.isHorrorMode;
      faceVeinOverlay.visible = horror && photoFaceMesh.visible;
      scleraRedMat.color.setHex(horror ? 0xfca5a5 : 0xfee2e2);
      whiteEyeMat.color.setHex(horror ? 0xfee2e2 : 0xf8fafc);
      whiteEyeMat.emissive.setHex(horror ? 0x330000 : 0x000000);
      sculptedPupils.forEach((p) => p.scale.setScalar(horror ? 0.46 : 1.0));

      if (horror) {
        pinkMat.map = horrorVeinTex;
        pinkDeepMat.map = horrorVeinTex;
        creamMat.map = horrorVeinTex;
        yellowMat.map = horrorVeinTex;
        skinMat.map = horrorVeinTex;
        pinkMat.roughness = 0.48;
        pinkDeepMat.roughness = 0.52;
        creamMat.roughness = 0.55;
        yellowMat.roughness = 0.45;
      } else {
        pinkMat.map = null;
        pinkDeepMat.map = null;
        creamMat.map = null;
        yellowMat.map = null;
        skinMat.map = null;
        pinkMat.roughness = 0.34;
        pinkDeepMat.roughness = 0.38;
        creamMat.roughness = 0.48;
        yellowMat.roughness = 0.28;
      }
      pinkMat.needsUpdate = true;
      pinkDeepMat.needsUpdate = true;
      creamMat.needsUpdate = true;
      yellowMat.needsUpdate = true;
      skinMat.needsUpdate = true;

      if (sceneRef.current && sceneRef.current.spicyRedTimer <= 0) {
        if (horror) {
          // Pale gaunt horror monster tint matching giant doorway horror vibe
          pinkMat.color.setHex(0xb86b86);
          pinkMat.emissive.setHex(0x1e050a);
          pinkDeepMat.color.setHex(0x9c526b);
          pinkDeepMat.emissive.setHex(0x160308);
          creamMat.color.setHex(0xd6c7be);
          creamMat.emissive.setHex(0x120808);
          yellowMat.color.setHex(0xd6c4a0);
          yellowMat.emissive.setHex(0x181004);
        } else {
          pinkMat.color.setHex(0xff1688);
          pinkMat.emissive.setHex(0x000000);
          pinkDeepMat.color.setHex(0xe60c7a);
          pinkDeepMat.emissive.setHex(0x000000);
          creamMat.color.setHex(0xfbe5d5);
          creamMat.emissive.setHex(0x000000);
          yellowMat.color.setHex(0xffd62e);
          yellowMat.emissive.setHex(0x000000);
        }
      }
    };

    const applyPhotoTexTransform = () => {
      const ctx = sceneRef.current;
      if (!ctx || !ctx.photoTexture) return;
      const { scale, ox, oy } = stateRef.current.photoAdjust;
      ctx.photoTexture.center.set(0.5, 0.5);
      const rx = (ctx.photoImgAspect > 1 ? 1 / ctx.photoImgAspect : 1) / scale;
      const ry = (ctx.photoImgAspect > 1 ? 1 : ctx.photoImgAspect) / scale;
      ctx.photoTexture.repeat.set(rx, ry);
      ctx.photoTexture.offset.set(-ox, -oy);
      ctx.photoTexture.needsUpdate = true;
    };

    const danceFallbackCanvas = document.createElement('canvas');
    danceFallbackCanvas.width = 256;
    danceFallbackCanvas.height = 420;
    const danceFallbackCtx = danceFallbackCanvas.getContext('2d');
    if (danceFallbackCtx) {
      drawDanceStageVisual(danceFallbackCtx, danceFallbackCanvas.width, danceFallbackCanvas.height, 0);
    }
    const danceFallbackTex = new THREE.CanvasTexture(danceFallbackCanvas);
    danceFallbackTex.colorSpace = THREE.SRGBColorSpace;

    sceneRef.current = {
      scene,
      camera,
      renderer,
      hemiLight,
      keyLight,
      pinkGlowLight,
      rimLight,
      caterpillarGroup,
      headAssembly,
      sculptedFaceGroup,
      photoFaceMesh,
      leftAntennaGroup,
      rightAntennaGroup,
      tailGroup,
      tongueMesh,
      leftCheekMesh,
      rightCheekMesh,
      pinkMat,
      pinkDeepMat,
      yellowMat,
      creamMat,
      skinMat,
      whiteEyeMat,
      sculptedPupils,
      faceVeinOverlay,
      horrorVeinTex,
      faceVeinTex,
      bodySegments,
      armMeshes,
      legMeshes,
      accGroups,
      horrorEyesList,
      propellerBladesGroup,
      garbageTruckOrbitGroup,
      garbageTruckBeaconMat,
      giftTrayGroup,
      giftItemHolder,
      stageRingOuter,
      stageRingInner,
      stageBeams,
      stageScreenGroup,
      stageScreenMat,
      danceVideoTexture: null,
      danceFallbackCanvas,
      danceFallbackCtx,
      danceFallbackTex,
      danceVideoEl: null,
      isDanceVideoOpen: false,
      contextLost: false,
      camState,
      pointerTrack,
      giftTrayTimer: 0,
      dizzyTimer: 0,
      spicyRedTimer: 0,
      photoTexture: null,
      photoImgAspect: 1,
      updateEnvironment,
      updateAccessories,
      applyPhotoTexTransform,
    };

    updateEnvironment();
    updateAccessories();

    // Pointer / Touch Controls
    let isDragging = false;
    let movedDist = 0;
    let prevX = 0;
    let prevY = 0;
    let pinchStartDist = 0;
    let pinchStartZoom = 1.0;
    let lastTapAt = 0;

    const handleTap = (clientX: number, clientY: number) => {
      const now = Date.now();
      if (now - lastTapAt < 650) return;
      lastTapAt = now;
      pointerTrack.x = (clientX / window.innerWidth) * 2 - 1;
      pointerTrack.y = -((clientY / window.innerHeight) * 2 - 1);
      pointerNDC.set(pointerTrack.x, pointerTrack.y);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(caterpillarGroup.children, true);
      let part: 'antenna' | 'belly' | 'face' | 'body' = 'body';
      for (const h of hits) {
        const hp = h.object?.userData?.hitPart;
        if (hp === 'antenna' || hp === 'belly' || hp === 'face' || hp === 'body') {
          part = hp;
          break;
        }
      }
      stateRef.current.onTapPart(part, (clientX / window.innerWidth) * 100, (clientY / window.innerHeight) * 100);
    };

    const dom = renderer.domElement;
    const onMouseDown = (e: MouseEvent) => {
      isDragging = true;
      movedDist = 0;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onMouseMove = (e: MouseEvent) => {
      pointerTrack.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerTrack.y = -((e.clientY / window.innerHeight) * 2 - 1);
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      movedDist += Math.hypot(dx, dy);
      prevX = e.clientX;
      prevY = e.clientY;
      camState.targetTheta -= dx * 0.008;
      camState.targetPhi = Math.max(0.45, Math.min(Math.PI - 0.45, camState.targetPhi - dy * 0.006));
    };
    const onMouseUp = (e: MouseEvent) => {
      if (isDragging && movedDist < 8) handleTap(e.clientX, e.clientY);
      isDragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camState.userZoom = Math.max(0.65, Math.min(1.8, camState.userZoom + e.deltaY * 0.001));
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging = true;
        movedDist = 0;
        prevX = e.touches[0].clientX;
        prevY = e.touches[0].clientY;
        pointerTrack.x = (prevX / window.innerWidth) * 2 - 1;
        pointerTrack.y = -((prevY / window.innerHeight) * 2 - 1);
      } else if (e.touches.length === 2) {
        isDragging = false;
        pinchStartDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchStartZoom = camState.userZoom;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && isDragging) {
        const dx = e.touches[0].clientX - prevX;
        const dy = e.touches[0].clientY - prevY;
        movedDist += Math.hypot(dx, dy);
        prevX = e.touches[0].clientX;
        prevY = e.touches[0].clientY;
        camState.targetTheta -= dx * 0.0095;
        camState.targetPhi = Math.max(0.45, Math.min(Math.PI - 0.45, camState.targetPhi - dy * 0.0075));
      } else if (e.touches.length === 2 && pinchStartDist > 0) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        camState.userZoom = Math.max(0.65, Math.min(1.8, pinchStartZoom * (pinchStartDist / Math.max(10, dist))));
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (isDragging && movedDist < 10 && e.changedTouches[0]) {
        handleTap(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
      isDragging = false;
      pinchStartDist = 0;
    };

    dom.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('touchstart', onTouchStart, { passive: true });
    dom.addEventListener('touchmove', onTouchMove, { passive: true });
    dom.addEventListener('touchend', onTouchEnd);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onContextLost = (e: Event) => {
      e.preventDefault();
      if (sceneRef.current) sceneRef.current.contextLost = true;
    };
    const onContextRestored = () => {
      if (sceneRef.current) sceneRef.current.contextLost = false;
    };
    dom.addEventListener('webglcontextlost', onContextLost);
    dom.addEventListener('webglcontextrestored', onContextRestored);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      if (sceneRef.current?.contextLost) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const s = stateRef.current;
      const ctx = sceneRef.current;

      if (ctx) {
        if (ctx.spicyRedTimer > 0) {
          ctx.spicyRedTimer = Math.max(0, ctx.spicyRedTimer - dt);
          pinkMat.color.setHex(0xff1e00);
          pinkMat.emissive.setHex(0x660000);
          pinkDeepMat.color.setHex(0xcc1100);
          if (ctx.spicyRedTimer === 0) updateAccessories();
        }
        if (ctx.dizzyTimer > 0) ctx.dizzyTimer = Math.max(0, ctx.dizzyTimer - dt);

        if (ctx.giftTrayTimer > 0) {
          ctx.giftTrayTimer = Math.max(0, ctx.giftTrayTimer - dt);
          giftItemHolder.rotation.y += dt * 2.5;
          if (ctx.giftTrayTimer < 0.85) {
            const p = Math.max(0.01, ctx.giftTrayTimer / 0.85);
            giftItemHolder.scale.setScalar(p);
            giftItemHolder.position.y = 0.04 + (1 - p) * 0.65;
            giftItemHolder.position.z = -(1 - p) * 0.55;
          } else {
            giftItemHolder.position.y = 0.04 + Math.sin(t * 5) * 0.03;
          }
          if (ctx.giftTrayTimer === 0) giftTrayGroup.visible = false;
        }

        if (s.autoOrbit) camState.targetTheta += dt * 0.48;
        const dampFactor = 1 - Math.exp(-6.5 * dt);
        camState.theta += (camState.targetTheta - camState.theta) * dampFactor;
        camState.phi += (camState.targetPhi - camState.phi) * dampFactor;
        camState.radius += (camState.targetRadius - camState.radius) * dampFactor;
        camState.lookY += (camState.targetLookY - camState.lookY) * dampFactor;
        camState.tilt += (s.cameraTilt - camState.tilt) * dampFactor;

        const w = container.clientWidth || 400;
        const h = container.clientHeight || 800;
        const aspect = w / h;
        const isPortrait = aspect < 0.85;
        const respZoom = aspect < 1 ? Math.max(1.0, Math.min(1.72, 1.08 / Math.max(0.45, aspect))) : 1.0;
        const portraitOffsetY = isPortrait ? -0.06 : 0;
        const effectiveLookY = camState.lookY + portraitOffsetY;
        const r = camState.radius * respZoom * camState.userZoom;
        const sinPhi = Math.sin(camState.phi);
        const horrorShakeX = s.isHorrorMode ? (Math.sin(t * 29.0) * 0.032 + (Math.random() - 0.5) * 0.025) : 0;
        const horrorShakeY = s.isHorrorMode ? (Math.cos(t * 23.0) * 0.028 + (Math.random() - 0.5) * 0.025) : 0;
        const breathCamY = Math.sin(t * 1.45) * 0.022;
        camera.position.set(
          r * sinPhi * Math.sin(camState.theta) + horrorShakeX,
          effectiveLookY + r * Math.cos(camState.phi) + breathCamY + horrorShakeY,
          r * sinPhi * Math.cos(camState.theta)
        );
        camera.lookAt(horrorShakeX * 0.35, effectiveLookY + breathCamY * 0.4, 0);
        camera.rotation.z += camState.tilt + (s.isHorrorMode ? Math.sin(t * 1.7) * 0.045 : 0);

        if (s.isHorrorMode) {
          const strobe = Math.sin(t * 13.0) * Math.sin(t * 5.7) > 0.45 ? 3.4 : 1.7;
          pinkGlowLight.intensity = strobe + Math.sin(t * 8.0) * 0.35;
        }

        stageRingOuter.rotation.z = t * (s.isHorrorMode ? -0.85 : 0.45);
        stageRingInner.rotation.z = -t * (s.isHorrorMode ? 1.2 : 0.75);
        stageBeams.forEach((b, idx) => {
          (b.material as THREE.MeshBasicMaterial).opacity = ctx.isDanceVideoOpen
            ? 0.14 + Math.sin(t * 5 + idx * 1.5) * 0.06
            : 0.05 + Math.sin(t * 2 + idx) * 0.02;
        });
        if (ctx.isDanceVideoOpen) {
          const videoReady =
            !!ctx.danceVideoEl &&
            !ctx.danceVideoEl.error &&
            ctx.danceVideoEl.readyState >= 2 &&
            ctx.danceVideoEl.videoWidth > 0;
          if (videoReady) {
            if (!ctx.danceVideoTexture) {
              try {
                ctx.danceVideoTexture = new THREE.VideoTexture(ctx.danceVideoEl!);
                ctx.danceVideoTexture.colorSpace = THREE.SRGBColorSpace;
                ctx.danceVideoTexture.minFilter = THREE.LinearFilter;
                ctx.danceVideoTexture.magFilter = THREE.LinearFilter;
              } catch {
                // ignore
              }
            }
            if (ctx.danceVideoTexture) {
              if (ctx.stageScreenMat.map !== ctx.danceVideoTexture) {
                ctx.stageScreenMat.map = ctx.danceVideoTexture;
                ctx.stageScreenMat.needsUpdate = true;
              }
              ctx.danceVideoTexture.needsUpdate = true;
            }
          } else if (ctx.danceFallbackCtx) {
            drawDanceStageVisual(
              ctx.danceFallbackCtx,
              ctx.danceFallbackCanvas.width,
              ctx.danceFallbackCanvas.height,
              t
            );
            if (ctx.stageScreenMat.map !== ctx.danceFallbackTex) {
              ctx.stageScreenMat.map = ctx.danceFallbackTex;
              ctx.stageScreenMat.needsUpdate = true;
            }
            ctx.danceFallbackTex.needsUpdate = true;
          }
        }

        let bounceSpeed = 2.4,
          bounceAmp = 0.06,
          antennaSpeed = 3.5,
          antennaAmp = 0.09;
        let cheekScale = 1.0,
          cheekGlow = 0x220004;
        let targetPosY = 0.35,
          targetPosZ = 0;
        let targetGroupRotX = 0,
          targetGroupRotY = 0,
          targetGroupRotZ = 0;
        let targetHeadRotX = 0,
          targetHeadRotY = 0,
          targetHeadRotZ = 0;

        const act = s.action;
        if (act === 'walk_bump') {
          bounceSpeed = 7.2;
          bounceAmp = 0.11;
          antennaSpeed = 6.5;
          antennaAmp = 0.16;
          targetGroupRotZ = Math.sin(t * 3.6) * 0.09;
          targetGroupRotX = 0.06;
          targetHeadRotZ = Math.sin(t * 3.6 + 0.5) * 0.07;
        } else if (act === 'wave_hi') {
          bounceSpeed = 3.4;
          bounceAmp = 0.07;
          antennaSpeed = 5.0;
          antennaAmp = 0.14;
          targetHeadRotZ = 0.08 + Math.sin(t * 2.4) * 0.05;
        } else if (act === 'wipe_glasses') {
          bounceSpeed = 2.2;
          bounceAmp = 0.04;
          targetPosZ = 0.28;
          targetGroupRotX = 0.13;
          targetHeadRotZ = 0.05;
        } else if (act === 'blush_cover') {
          bounceSpeed = 4.2;
          bounceAmp = 0.05;
          antennaSpeed = 7.5;
          antennaAmp = 0.18;
          cheekScale = 1.26 + Math.sin(t * 6.5) * 0.06;
          cheekGlow = 0x990020;
          targetGroupRotY = Math.sin(t * 3.2) * 0.14;
          targetHeadRotZ = 0.14;
        } else if (act === 'sunset_sigh') {
          bounceSpeed = 1.1;
          bounceAmp = 0.025;
          antennaSpeed = 1.2;
          antennaAmp = 0.03;
          cheekScale = 0.88;
          targetPosY = 0.2;
          targetGroupRotX = 0.1;
          targetHeadRotX = 0.16;
          targetHeadRotZ = -0.1;
        } else if (act === 'cheer_jump') {
          bounceSpeed = 0;
          bounceAmp = 0;
          targetPosY = 0.35 + Math.abs(Math.sin(t * 5.2)) * 0.42;
          antennaSpeed = 10.5;
          antennaAmp = 0.28;
          cheekScale = 1.16;
          cheekGlow = 0x660018;
          targetGroupRotY = Math.sin(t * 2.6) * 0.24;
          targetHeadRotZ = Math.sin(t * 5.2) * 0.1;
        } else if (act === 'rain_shiver') {
          bounceSpeed = 3.0;
          bounceAmp = 0.03;
          antennaSpeed = 12.0;
          antennaAmp = 0.24;
          cheekScale = 1.18;
          cheekGlow = 0x77001c;
          targetPosY = 0.28;
          targetGroupRotZ = Math.sin(t * 22.0) * 0.025;
          targetHeadRotZ = 0.09;
        } else if (act === 'confess_bow') {
          bounceSpeed = 1.8;
          bounceAmp = 0.04;
          cheekScale = 1.15;
          cheekGlow = 0x77001a;
          targetPosZ = 0.22;
          targetGroupRotX = 0.14 + Math.sin(t * 1.6) * 0.04;
        } else if (act === 'shock_back') {
          bounceSpeed = 9.0;
          bounceAmp = 0.08;
          antennaSpeed = 14.0;
          antennaAmp = 0.3;
          cheekScale = 1.22;
          cheekGlow = 0x880022;
          targetPosZ = -0.22;
          targetGroupRotX = -0.18;
        } else if (act === 'royal_bow') {
          targetGroupRotY = -0.12 + Math.sin(t * 1.4) * 0.08;
          targetHeadRotX = 0.06;
          targetHeadRotZ = -0.06;
        } else if (act === 'dance_wiggle') {
          bounceSpeed = 8.4;
          bounceAmp = 0.12;
          antennaSpeed = 11.0;
          antennaAmp = 0.24;
          cheekScale = 1.18;
          cheekGlow = 0x77001a;
          targetGroupRotY = Math.sin(t * 6.5) * 0.34;
          targetGroupRotZ = Math.cos(t * 6.5) * 0.14;
          targetHeadRotZ = -Math.cos(t * 6.5) * 0.18;
        } else if (act === 'dance_spin') {
          bounceSpeed = 0;
          bounceAmp = 0;
          targetPosY = 0.35 + Math.abs(Math.sin(t * 6.0)) * 0.32;
          antennaSpeed = 13.0;
          antennaAmp = 0.28;
          cheekScale = 1.22;
          cheekGlow = 0x880022;
          targetGroupRotY = (t * 4.2) % (Math.PI * 2);
          targetHeadRotZ = Math.sin(t * 6.0) * 0.12;
        } else if (act === 'dance_idol') {
          const beat = t * 6.8;
          const phase = Math.floor((t * 0.55) % 4);
          bounceSpeed = 0;
          bounceAmp = 0;
          targetPosY = 0.35 + Math.abs(Math.sin(beat)) * 0.2;
          antennaSpeed = 12.5;
          antennaAmp = 0.26;
          cheekScale = 1.22 + Math.sin(beat) * 0.05;
          cheekGlow = 0x880022;
          if (phase === 0) {
            targetGroupRotY = Math.sin(beat * 0.5) * 0.38;
            targetGroupRotZ = Math.cos(beat * 0.5) * 0.14;
            targetHeadRotZ = -Math.cos(beat * 0.5) * 0.18;
          } else if (phase === 1) {
            targetPosZ = 0.24 + Math.sin(beat) * 0.08;
            targetGroupRotX = 0.12;
            targetHeadRotY = Math.sin(beat) * 0.25;
          } else if (phase === 2) {
            targetPosY = 0.35 + Math.abs(Math.sin(beat * 1.2)) * 0.34;
            targetGroupRotZ = Math.sin(beat) * 0.16;
            targetHeadRotZ = Math.sin(beat) * 0.15;
          } else {
            targetGroupRotY = Math.sin(beat * 0.5) * 0.52;
            targetHeadRotZ = 0.16;
          }
        } else if (act === 'intimate_kiss') {
          bounceSpeed = 3.5;
          bounceAmp = 0.04;
          antennaSpeed = 9.0;
          antennaAmp = 0.22;
          cheekScale = 1.38 + Math.sin(t * 8.0) * 0.06;
          cheekGlow = 0xb91c1c;
          targetPosZ = 0.38;
          targetGroupRotX = 0.12;
          targetHeadRotZ = 0.14;
        } else if (act === 'intimate_hug') {
          bounceSpeed = 2.6;
          bounceAmp = 0.05;
          antennaSpeed = 6.0;
          antennaAmp = 0.15;
          cheekScale = 1.26;
          cheekGlow = 0x990020;
          targetPosZ = 0.42;
          targetGroupRotZ = Math.sin(t * 2.8) * 0.1;
        } else if (act === 'intimate_forehead') {
          bounceSpeed = 1.6;
          bounceAmp = 0.03;
          antennaSpeed = 5.0;
          antennaAmp = 0.12;
          cheekScale = 1.32;
          cheekGlow = 0x990020;
          targetPosZ = 0.46;
          targetGroupRotX = 0.16;
          targetHeadRotX = 0.08;
        } else if (act === 'intimate_whisper') {
          bounceSpeed = 2.0;
          bounceAmp = 0.03;
          antennaSpeed = 6.5;
          antennaAmp = 0.16;
          cheekScale = 1.34;
          cheekGlow = 0x990020;
          targetPosZ = 0.36;
          targetGroupRotY = -0.24;
          targetHeadRotZ = -0.15;
        } else if (act === 'horror_stalk') {
          bounceSpeed = 1.0;
          bounceAmp = 0.02;
          cheekScale = 1.15;
          cheekGlow = 0xcc0000;
          targetPosZ = 0.35 + Math.sin(t * 1.2) * 0.12;
          targetHeadRotZ = 0.28 + (Math.sin(t * 17.0) > 0.92 ? (Math.random() - 0.5) * 0.45 : 0);
        } else if (act === 'horror_twitch') {
          bounceSpeed = 0;
          bounceAmp = 0;
          antennaSpeed = 18.0;
          antennaAmp = 0.26;
          cheekScale = 1.32;
          cheekGlow = 0xff0000;
          targetPosZ = 0.55;
          targetGroupRotZ = (Math.random() - 0.5) * 0.14;
          targetHeadRotZ = -0.32 + (Math.random() - 0.5) * 0.38;
        } else if (act === 'horror_lunge') {
          bounceSpeed = 0;
          bounceAmp = 0;
          antennaSpeed = 24.0;
          antennaAmp = 0.36;
          cheekScale = 1.45;
          cheekGlow = 0xff0000;
          targetPosY = 0.48;
          targetPosZ = 0.95;
          targetGroupRotX = 0.16;
          targetHeadRotZ = (Math.random() - 0.5) * 0.42;
        }

        const trackWeight = s.isHorrorMode ? 0.42 : s.isOmenMode ? 0.32 : 0.22;
        targetHeadRotY += pointerTrack.x * trackWeight;
        targetHeadRotX += -pointerTrack.y * (trackWeight * 0.72);
        if (ctx.dizzyTimer > 0) {
          targetHeadRotZ += Math.sin(t * 18.0) * 0.35;
          targetGroupRotY += Math.sin(t * 12.0) * 0.28;
        }

        // Giant Towering Horror Scale ("變大隻" + lanky doorway-reaching limbs like image)
        const targetGiantScale = s.isHorrorMode ? (act === 'horror_lunge' ? 1.54 : 1.42) : 1.0;
        const nextScale = caterpillarGroup.scale.x + (targetGiantScale - caterpillarGroup.scale.x) * 0.1;
        caterpillarGroup.scale.set(
          nextScale,
          nextScale * (s.isHorrorMode ? 1.12 : 1.0),
          nextScale
        );

        const finalY = targetPosY + (bounceSpeed > 0 ? Math.sin(t * bounceSpeed) * bounceAmp : 0) + (s.isHorrorMode ? 0.36 : 0);
        caterpillarGroup.position.y += (finalY - caterpillarGroup.position.y) * 0.16;
        caterpillarGroup.position.z += (targetPosZ - caterpillarGroup.position.z) * 0.14;
        caterpillarGroup.rotation.x += (targetGroupRotX - caterpillarGroup.rotation.x) * 0.14;
        caterpillarGroup.rotation.y += (targetGroupRotY - caterpillarGroup.rotation.y) * 0.14;
        caterpillarGroup.rotation.z += (targetGroupRotZ - caterpillarGroup.rotation.z) * 0.14;

        headAssembly.rotation.x += (targetHeadRotX - headAssembly.rotation.x) * 0.16;
        headAssembly.rotation.y += (targetHeadRotY - headAssembly.rotation.y) * 0.16;
        headAssembly.rotation.z += (targetHeadRotZ + Math.sin(t * 1.9) * 0.025 - headAssembly.rotation.z) * 0.16;

        bodySegments.forEach((seg, idx) => {
          const bp = seg.userData.basePos as THREE.Vector3;
          const wavePhase = t * (bounceSpeed || 3.0) - idx * 0.65;
          const amp =
            act === 'walk_bump' || act === 'dance_wiggle' || act === 'dance_idol'
              ? 0.095
              : act === 'rain_shiver'
                ? 0.045
                : s.isHorrorMode
                  ? 0.03 + Math.sin(t * 9 + idx) * 0.01
                  : 0.028;
          seg.position.x = bp.x + Math.sin(wavePhase) * amp + (act === 'rain_shiver' ? Math.sin(t * 36 + idx) * 0.02 : 0);
          seg.position.y = bp.y + Math.cos(wavePhase) * (amp * 0.55) - (s.isHorrorMode ? idx * 0.06 : 0);
          // Organic chest-breathing (gaunt taller torso in horror mode)
          const breath = Math.sin(t * (s.isHorrorMode ? 3.5 : 2.3) - idx * 0.4) * (s.isHorrorMode ? 0.04 : 0.032);
          seg.scale.set(
            (s.isHorrorMode ? 0.88 : 1) + breath,
            (s.isHorrorMode ? 1.18 : 1) - breath * 0.6,
            (s.isHorrorMode ? 0.92 : 1) + breath
          );
        });

        armMeshes.forEach((arm, idx) => {
          const bp = arm.userData.basePos as THREE.Vector3;
          const br = arm.userData.baseRot as THREE.Euler;
          const bs = arm.userData.baseScale as THREE.Vector3;
          let dx = 0,
            dy = 0,
            dz = 0,
            drx = 0,
            drz = 0;
          let sx = bs.x,
            sy = bs.y,
            sz = bs.z;
          if (act === 'wave_hi') {
            if (idx === 1) {
              dy = 0.28 + Math.sin(t * 8.5) * 0.14;
              dx = 0.1;
              drz = 0.7 + Math.sin(t * 8.5) * 0.38;
            } else {
              dy = Math.sin(t * 3.4 + idx) * 0.06;
              drz = Math.cos(t * 3.4 + idx) * 0.12;
            }
          } else if (act === 'wipe_glasses') {
            if (idx === 0 || idx === 1) {
              dy = 0.4 + Math.sin(t * 9.0 + idx) * 0.09;
              dz = 0.3 + Math.cos(t * 9.0) * 0.05;
              dx = (idx === 0 ? 0.08 : -0.16) + Math.cos(t * 9.0 + idx) * 0.08;
              drz = Math.sin(t * 9.0) * 0.22;
            }
          } else if (act === 'blush_cover' || act === 'intimate_kiss' || act === 'intimate_whisper') {
            if (idx === 0 || idx === 1) {
              dy = 0.44 + Math.sin(t * 6.0) * 0.04;
              dz = 0.35;
              dx = idx === 0 ? 0.06 : -0.22;
              drz = idx === 0 ? -0.32 : 0.32;
            } else {
              dy = Math.sin(t * 4.5 + idx) * 0.06;
            }
          } else if (act === 'intimate_hug' || act === 'intimate_forehead') {
            dy = 0.26 + Math.sin(t * 4.0 + idx) * 0.06;
            dz = 0.48;
            dx = idx % 2 === 0 ? 0.14 : -0.14;
            drz = idx % 2 === 0 ? -0.48 : 0.48;
          } else if (act === 'confess_bow') {
            if (idx === 0) {
              dy = 0.18;
              dz = 0.24;
              dx = 0.12;
              drz = -0.55;
            } else {
              dy = -0.04 + Math.sin(t * 2.2 + idx) * 0.03;
            }
          } else if (act === 'royal_bow') {
            if (idx === 1) {
              dy = 0.34 + Math.sin(t * 2.2) * 0.05;
              dz = 0.22;
              drz = 0.65;
            } else if (idx === 0) {
              dy = -0.06;
              dz = -0.12;
              drz = -0.35;
            }
          } else if (act === 'cheer_jump') {
            dy = 0.36 + Math.abs(Math.sin(t * 6.4)) * 0.14;
            dz = 0.15;
            drz = idx % 2 === 0 ? -0.82 : 0.82;
          } else if (act === 'rain_shiver') {
            dy = 0.14 + Math.sin(t * 28.0 + idx) * 0.025;
            dz = 0.24;
            dx = idx % 2 === 0 ? 0.1 : -0.1;
          } else if (act === 'sunset_sigh') {
            dy = -0.06 + Math.sin(t * 1.3 + idx) * 0.03;
            drz = idx % 2 === 0 ? 0.12 : -0.12;
          } else if (act === 'dance_wiggle' || act === 'dance_idol' || act === 'dance_spin') {
            const spd = act === 'dance_idol' ? 6.8 : 8.4;
            dy = 0.24 + Math.cos(t * spd + idx * 1.5) * 0.2;
            dz = 0.14 + Math.sin(t * spd + idx) * 0.18;
            drz = (idx % 2 === 0 ? -0.56 : 0.56) + Math.sin(t * spd + idx) * 0.48;
          } else if (act === 'walk_bump') {
            const swing = Math.sin(t * 7.2 + idx * Math.PI);
            dz = swing * 0.16;
            drx = swing * 0.45;
          } else if (act === 'shock_back') {
            dy = 0.22;
            dz = 0.18;
            drz = idx % 2 === 0 ? -0.58 : 0.58;
          } else if (s.isHorrorMode) {
            // Giant spindly doorway-reaching arms stretched outward & toward the player
            const isLeft = idx % 2 === 0;
            sx = bs.x * 2.85;
            sy = bs.y * 0.58;
            sz = bs.z * 0.58;
            dx = isLeft ? -0.78 : 0.72;
            dy = 0.34 + Math.sin(t * 4.5 + idx) * 0.06;
            dz = act === 'horror_lunge' ? 0.78 : 0.48;
            drz = isLeft ? -0.18 : 0.18;
            drx = -0.25 + Math.sin(t * 8 + idx) * 0.08;
          } else {
            dy = Math.sin(t * 2.6 + idx * 1.1) * 0.055;
            drz = Math.cos(t * 2.0 + idx) * 0.08;
          }
          arm.position.x += (bp.x + dx - arm.position.x) * 0.18;
          arm.position.y += (bp.y + dy - arm.position.y) * 0.18;
          arm.position.z += (bp.z + dz - arm.position.z) * 0.18;
          arm.rotation.x += (br.x + drx - arm.rotation.x) * 0.18;
          arm.rotation.z += (br.z + drz - arm.rotation.z) * 0.18;
          arm.scale.x += (sx - arm.scale.x) * 0.14;
          arm.scale.y += (sy - arm.scale.y) * 0.14;
          arm.scale.z += (sz - arm.scale.z) * 0.14;
        });

        legMeshes.forEach((leg, idx) => {
          const bp = leg.userData.basePos as THREE.Vector3;
          const br = leg.userData.baseRot as THREE.Euler;
          let dy = 0,
            drx = 0;
          if (act === 'walk_bump' || act === 'dance_wiggle' || act === 'dance_idol') {
            const sv = Math.sin(t * 8.0 + idx * 2.1);
            dy = Math.max(0, sv) * 0.16;
            drx = sv * 0.48;
          } else if (act === 'cheer_jump' || act === 'dance_spin') {
            dy = 0.09 + Math.sin(t * 10.4 + idx) * 0.07;
            drx = Math.sin(t * 10.4 + idx) * 0.38;
          } else if (s.isHorrorMode) {
            dy = -0.16;
            drx = Math.sin(t * 6 + idx * 1.7) * 0.12;
          }
          leg.position.y += (bp.y + dy - leg.position.y) * 0.2;
          leg.rotation.x += (br.x + drx - leg.rotation.x) * 0.2;
        });

        leftAntennaGroup.rotation.z = Math.sin(t * antennaSpeed) * antennaAmp;
        rightAntennaGroup.rotation.z = Math.sin(t * antennaSpeed + 0.8) * antennaAmp;
        tailGroup.rotation.z = Math.sin(t * (antennaSpeed * 0.8)) * (antennaAmp * 1.15);

        if (accGroups.butterfly?.visible) {
          const flap = Math.sin(t * 11.0) * 0.55;
          const lWing = accGroups.butterfly.getObjectByName('leftWing');
          const rWing = accGroups.butterfly.getObjectByName('rightWing');
          if (lWing && rWing) {
            lWing.rotation.y = flap;
            rWing.rotation.y = -flap;
          }
        }
        if (accGroups.circle?.visible) accGroups.circle.rotation.z = t * 0.8;
        if (accGroups.sword?.visible) accGroups.sword.position.y = -0.58 + Math.sin(t * 3.0) * 0.08;
        if (accGroups.propeller?.visible) propellerBladesGroup.rotation.y = t * 14.0;
        if (accGroups.truck?.visible) {
          garbageTruckOrbitGroup.rotation.y = t * 1.25;
          garbageTruckBeaconMat.emissiveIntensity = 0.5 + Math.abs(Math.sin(t * 8.0)) * 1.6;
        }
        if (accGroups.eyes?.visible) {
          _lookTarget.set(pointerTrack.x * 3, pointerTrack.y * 2 + 0.5, camera.position.z);
          horrorEyesList.forEach((eg) => {
            const d = eg.userData as { baseAngle: number; dist: number; baseY: number; phase: number };
            const a = d.baseAngle + t * 0.45;
            eg.position.set(
              Math.cos(a) * d.dist,
              d.baseY + Math.sin(t * 2.2 + d.phase) * 0.22,
              -0.8 + Math.sin(a) * 0.65
            );
            eg.lookAt(_lookTarget);
          });
        }

        if (photoFaceMesh && !photoFaceMesh.visible) {
          tongueMesh.rotation.z = -0.14 + Math.sin(t * (s.mood === 'flirty' ? 6.5 : 3.5)) * 0.07;
        }
        leftCheekMesh.scale.set(0.95 * cheekScale, 1.05 * cheekScale, 0.38);
        rightCheekMesh.scale.set(0.88 * cheekScale, 1.08 * cheekScale, 0.38);
        (leftCheekMesh.material as THREE.MeshStandardMaterial).emissive.setHex(cheekGlow);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      dom.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('touchstart', onTouchStart);
      dom.removeEventListener('touchmove', onTouchMove);
      dom.removeEventListener('touchend', onTouchEnd);
      dom.removeEventListener('webglcontextlost', onContextLost);
      dom.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('resize', onResize);
      horrorVeinTex.dispose();
      faceVeinTex.dispose();
      danceFallbackTex.dispose();
      sceneRef.current?.danceVideoTexture?.dispose();
      sceneRef.current?.photoTexture?.dispose();
      envTex?.dispose();
      renderer.dispose();
      if (dom.parentNode === container) container.removeChild(dom);
      sceneRef.current = null;
    };
  }, []);

  // Sync camera target from props
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    ctx.camState.targetTheta = props.cameraTarget.theta;
    ctx.camState.targetRadius = props.cameraTarget.radius;
    ctx.camState.targetLookY = props.cameraTarget.lookY;
    if (props.cameraTarget.phi !== undefined) {
      ctx.camState.targetPhi = props.cameraTarget.phi;
    }
  }, [props.cameraTarget]);

  // Sync environment & accessories
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    ctx.updateEnvironment();
    ctx.updateAccessories();
  }, [props.bgKey, props.selectedRoute, props.isHorrorMode, props.isStudioMode, props.studioAccessories]);

  // Sync dizzy / spicy triggers
  useEffect(() => {
    if (props.dizzyTrigger > 0 && sceneRef.current) {
      sceneRef.current.dizzyTimer = 2.2;
    }
  }, [props.dizzyTrigger]);

  useEffect(() => {
    if (props.spicyTrigger > 0 && sceneRef.current) {
      sceneRef.current.spicyRedTimer = 2.4;
    }
  }, [props.spicyTrigger]);

  // Load photoUrl onto 3D face mesh
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    if (!props.photoUrl) {
      ctx.photoFaceMesh.visible = false;
      ctx.sculptedFaceGroup.visible = true;
      return;
    }
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!sceneRef.current) return;
      if (sceneRef.current.photoTexture) sceneRef.current.photoTexture.dispose();
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      sceneRef.current.photoTexture = tex;
      sceneRef.current.photoImgAspect = (img.width || 1) / (img.height || 1);
      sceneRef.current.applyPhotoTexTransform();
      sceneRef.current.photoFaceMesh.material.map = tex;
      sceneRef.current.photoFaceMesh.material.needsUpdate = true;
      sceneRef.current.photoFaceMesh.visible = stateRef.current.usePhotoFace;
      sceneRef.current.sculptedFaceGroup.visible = !stateRef.current.usePhotoFace;
      sceneRef.current.faceVeinOverlay.visible =
        stateRef.current.isHorrorMode && sceneRef.current.photoFaceMesh.visible;
    };
    img.onerror = () => {
      if (!sceneRef.current) return;
      sceneRef.current.photoFaceMesh.visible = false;
      sceneRef.current.sculptedFaceGroup.visible = true;
      sceneRef.current.faceVeinOverlay.visible = false;
    };
    img.src = props.photoUrl;
  }, [props.photoUrl]);

  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    if (ctx.photoTexture) {
      ctx.photoFaceMesh.visible = props.usePhotoFace;
      ctx.sculptedFaceGroup.visible = !props.usePhotoFace;
    } else {
      ctx.photoFaceMesh.visible = false;
      ctx.sculptedFaceGroup.visible = true;
    }
    ctx.faceVeinOverlay.visible = stateRef.current.isHorrorMode && ctx.photoFaceMesh.visible;
  }, [props.usePhotoFace]);

  useEffect(() => {
    sceneRef.current?.applyPhotoTexTransform();
  }, [props.photoAdjust]);

  if (webglError) {
    return (
      <div
        className="fixed inset-0 z-[1] flex items-center justify-center pointer-events-none"
        aria-label="3D 互動角色視窗"
      >
        <div className="rounded-3xl bg-[#0b1021]/80 border border-rose-300/30 px-5 py-4 text-center max-w-xs space-y-1.5">
          <div className="text-sm font-bold text-rose-200">川勝 3D 舞台暫時無法啟用 WebGL</div>
          <p className="text-xs text-slate-300">故事對話與所有小遊戲仍可正常遊玩。</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-[1] cursor-grab active:cursor-grabbing touch-none"
      aria-label="3D 互動角色視窗"
    />
  );
});

ThreeHeroStage.displayName = 'ThreeHeroStage';
