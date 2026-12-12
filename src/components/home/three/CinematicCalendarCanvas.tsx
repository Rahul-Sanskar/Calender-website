import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import {
  createEditorialPhotoTexture,
  createMonthlyPageTexture,
  createPaperBumpTexture,
  createPhotoCalendarSheetTexture,
  createTemplateShowcaseTexture,
} from './calendarTextures';

export interface ScrollState {
  progress: number; // 0..1 across all 5 scenes
  pointerX: number; // -1..1
  pointerY: number; // -1..1
}

export interface HoveredTemplateInfo {
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

interface CinematicCalendarCanvasProps {
  scrollStateRef: React.MutableRefObject<ScrollState>;
  onReady?: () => void;
  onHoverTemplate?: (info: HoveredTemplateInfo | null) => void;
}

const TEMPLATE_CARDS: Array<{
  id: 'annual' | 'notes' | 'photo' | 'swiss';
  title: string;
  subtitle: string;
  href: string;
  baseX: number;
  baseY: number;
  baseZ: number;
  baseRotY: number;
}> = [
  {
    id: 'annual',
    title: 'One-Page Annual Overview',
    subtitle: 'All 12 months · Letter / A4 / Poster',
    href: '/builder?preset=one-page-year',
    baseX: -2.95,
    baseY: 0.16,
    baseZ: -0.55,
    baseRotY: 0.24,
  },
  {
    id: 'notes',
    title: 'Monthly + Editorial Notes',
    subtitle: 'Lined priorities margin · Shaded weekends',
    href: '/builder?preset=monthly-with-notes',
    baseX: -0.98,
    baseY: -0.14,
    baseZ: 0.18,
    baseRotY: 0.08,
  },
  {
    id: 'photo',
    title: 'Photo Wall Calendar',
    subtitle: '300-DPI local photo studio · 6 themes',
    href: '/photo-calendar?theme=gallery-minimal',
    baseX: 0.98,
    baseY: 0.14,
    baseZ: 0.18,
    baseRotY: -0.08,
  },
  {
    id: 'swiss',
    title: 'Swiss Minimalist Edition',
    subtitle: 'Monday start · Borderless archival grid',
    href: '/builder?preset=yearly-shaded-minimal&week=monday',
    baseX: 2.95,
    baseY: -0.12,
    baseZ: -0.55,
    baseRotY: -0.24,
  },
];

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function rangeProgress(p: number, start: number, end: number): number {
  return clamp01((p - start) / Math.max(0.0001, end - start));
}

function smoothstep(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

const DARK_BG = new THREE.Color('#111110');
const LIGHT_BG = new THREE.Color('#FAF8F4');
const PAPER_EDGE_COLOR = '#E7E1D6';
const BACKING_BOARD_COLOR = '#24221F';

const PAGE_W = 2.52;
const PAGE_H = 3.15;
const PAGE_THICKNESS = 0.022;

const CalendarStudioScene: React.FC<{
  scrollStateRef: React.MutableRefObject<ScrollState>;
  onHoverTemplate?: (info: HoveredTemplateInfo | null) => void;
}> = ({ scrollStateRef, onHoverTemplate }) => {
  const { scene, camera } = useThree();

  const calendarRootRef = useRef<THREE.Group>(null);
  const pagePivot0Ref = useRef<THREE.Group>(null);
  const pagePivot1Ref = useRef<THREE.Group>(null);
  const pagePivot2Ref = useRef<THREE.Group>(null);
  const pagePivot3Ref = useRef<THREE.Group>(null);
  const photoBaseRef = useRef<THREE.Mesh>(null);
  const flyingPhotoRef = useRef<THREE.Group>(null);
  const templatesGroupRef = useRef<THREE.Group>(null);
  const cardRefs = useRef<Array<THREE.Group | null>>([]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const lookAtTarget = useMemo(() => new THREE.Vector3(0.4, 0, 0), []);
  const bgColor = useMemo(() => new THREE.Color('#111110'), []);

  // Build crisp procedural textures once & dispose cleanly on unmount
  const textures = useMemo(() => {
    const bump = createPaperBumpTexture();
    const dec2026 = createMonthlyPageTexture({
      year: 2026,
      month: 12,
      accentHex: '#C83E2B',
      editionLabel: 'EDITION 12 · WINTER 2026',
      sampleNotes: { 11: 'Studio Launch', 18: 'Photo Print', 25: 'Christmas Day' },
    });
    const jan2027 = createMonthlyPageTexture({
      year: 2027,
      month: 1,
      accentHex: '#2F5241',
      editionLabel: 'EDITION 01 · NEW YEAR 2027',
      sampleNotes: { 1: "New Year's Day", 14: 'Q1 Roadmap' },
    });
    const feb2027 = createMonthlyPageTexture({
      year: 2027,
      month: 2,
      accentHex: '#B07D3B',
      editionLabel: 'EDITION 02 · ARCHIVAL',
      sampleNotes: { 14: "Valentine's Day", 20: 'Print Proof' },
    });
    const mar2027 = createMonthlyPageTexture({
      year: 2027,
      month: 3,
      accentHex: '#1E466E',
      editionLabel: 'EDITION 03 · SPRING',
      sampleNotes: { 17: "St. Patrick's", 21: 'Equinox' },
    });
    const photoBase = createPhotoCalendarSheetTexture(2027, 2);
    const photoArt = createEditorialPhotoTexture('courtyard');

    const cardTextures = {
      annual: createTemplateShowcaseTexture('annual'),
      notes: createTemplateShowcaseTexture('notes'),
      photo: createTemplateShowcaseTexture('photo'),
      swiss: createTemplateShowcaseTexture('swiss'),
    };

    return {
      bump,
      dec2026,
      jan2027,
      feb2027,
      mar2027,
      photoBase,
      photoArt,
      cardTextures,
    };
  }, []);

  useEffect(() => {
    return () => {
      textures.bump.dispose();
      textures.dec2026.dispose();
      textures.jan2027.dispose();
      textures.feb2027.dispose();
      textures.mar2027.dispose();
      textures.photoBase.dispose();
      textures.photoArt.dispose();
      Object.values(textures.cardTextures).forEach((t) => t.dispose());
    };
  }, [textures]);

  // Shared paper edge material & backing material
  const edgeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: PAPER_EDGE_COLOR,
        roughness: 0.9,
        metalness: 0.0,
      }),
    []
  );

  const backMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#F0EBE1',
        roughness: 0.92,
        metalness: 0.0,
      }),
    []
  );

  const pageMaterials = useMemo(() => {
    const makeSlabMats = (frontTex: THREE.CanvasTexture) => {
      const front = new THREE.MeshStandardMaterial({
        map: frontTex,
        bumpMap: textures.bump,
        bumpScale: 0.004,
        roughness: 0.78,
        metalness: 0.02,
      });
      // BoxGeometry material order: +x, -x, +y, -y, +z (front), -z (back)
      return [edgeMat, edgeMat, edgeMat, edgeMat, front, backMat];
    };
    return {
      p0: makeSlabMats(textures.dec2026),
      p1: makeSlabMats(textures.jan2027),
      p2: makeSlabMats(textures.feb2027),
      p3: makeSlabMats(textures.mar2027),
      photoBase: makeSlabMats(textures.photoBase),
      cards: {
        annual: makeSlabMats(textures.cardTextures.annual),
        notes: makeSlabMats(textures.cardTextures.notes),
        photo: makeSlabMats(textures.cardTextures.photo),
        swiss: makeSlabMats(textures.cardTextures.swiss),
      },
    };
  }, [textures, edgeMat, backMat]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
      edgeMat.dispose();
      backMat.dispose();
      [pageMaterials.p0, pageMaterials.p1, pageMaterials.p2, pageMaterials.p3, pageMaterials.photoBase].forEach(
        (arr) => arr[4].dispose()
      );
      Object.values(pageMaterials.cards).forEach((arr) => arr[4].dispose());
    };
  }, [edgeMat, backMat, pageMaterials]);

  // Twin-loop brass binding ring positions
  const ringPositions = useMemo(() => {
    const count = 11;
    const span = PAGE_W * 0.83;
    return Array.from({ length: count }, (_, i) => -span / 2 + (span / (count - 1)) * i);
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const p = scrollStateRef.current.progress;
    const ptrX = scrollStateRef.current.pointerX;
    const ptrY = scrollStateRef.current.pointerY;

    // Scene blend windows
    const s1 = smoothstep(rangeProgress(p, 0.0, 0.2)); // Hero push-in
    const s2 = smoothstep(rangeProgress(p, 0.2, 0.44)); // Page flip & layer separation
    const s3 = smoothstep(rangeProgress(p, 0.44, 0.66)); // Photo entry & showcase rotation
    const s4 = smoothstep(rangeProgress(p, 0.66, 0.86)); // Floating template gallery
    const s5 = smoothstep(rangeProgress(p, 0.86, 1.0)); // Transition to light archival studio

    // 1. Background transition from deep obsidian (#111110) -> archival cotton paper (#FAF8F4)
    const lightFactor = smoothstep(rangeProgress(p, 0.82, 0.98));
    bgColor.lerpColors(DARK_BG, LIGHT_BG, lightFactor);
    scene.background = bgColor;

    // 2. Camera choreography (smooth, consistent, no erratic jumps)
    let targetCamX = 0.0 + ptrX * 0.28;
    let targetCamY = 0.12 - ptrY * 0.16;
    let targetCamZ = 6.65 - s1 * 1.15;

    let targetLookX = 0.25;
    let targetLookY = 0.0;

    if (p >= 0.2 && p < 0.44) {
      // Scene 2: Cinematic camera orbit around the flipping & separating calendar layers
      const orbitAngle = Math.sin(s2 * Math.PI) * 0.56;
      targetCamX = -Math.sin(orbitAngle) * 3.1 + ptrX * 0.22;
      targetCamY = 0.18 + Math.sin(s2 * Math.PI) * 0.72 - ptrY * 0.14;
      targetCamZ = 5.45 - Math.sin(s2 * Math.PI) * 0.35;
      targetLookX = 0.15;
    } else if (p >= 0.44 && p < 0.66) {
      // Scene 3: Frame the photo landing & rotating showcase
      targetCamX = -0.35 + s3 * 0.7 + ptrX * 0.24;
      targetCamY = 0.16 - ptrY * 0.14;
      targetCamZ = 5.25 - Math.sin(s3 * Math.PI) * 0.25;
      targetLookX = 0.25;
    } else if (p >= 0.66 && p < 0.86) {
      // Scene 4: Pull back & gently glide horizontally across the 4 floating template cards
      targetCamX = -0.85 + s4 * 1.7 + ptrX * 0.4;
      targetCamY = 0.12 - ptrY * 0.2;
      targetCamZ = 6.95;
      targetLookX = -0.35 + s4 * 0.7;
    } else if (p >= 0.86) {
      // Scene 5: Level out & glide cleanly into the bright studio handoff
      targetCamX = ptrX * 0.15;
      targetCamY = 0.15 + s5 * 0.5;
      targetCamZ = 5.8 + s5 * 0.7;
      targetLookX = 0;
      targetLookY = -0.1;
    }

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 4.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 4.5, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 4.5, dt);

    lookAtTarget.x = THREE.MathUtils.damp(lookAtTarget.x, targetLookX, 5, dt);
    lookAtTarget.y = THREE.MathUtils.damp(lookAtTarget.y, targetLookY, 5, dt);
    camera.lookAt(lookAtTarget);

    // 3. Main Hero Calendar Root Position & Rotation
    if (calendarRootRef.current) {
      const heroFloatY = Math.sin(t * 0.85) * 0.055;
      const heroGentleRotY = Math.sin(t * 0.45) * 0.065;

      // Hide/recede hero calendar cleanly during Scene 4 template gallery, bring back flat for Scene 5 handoff
      const scene4Hide = smoothstep(rangeProgress(p, 0.65, 0.72)) * (1 - smoothstep(rangeProgress(p, 0.84, 0.91)));

      let calX = 1.28 * (1 - s2) + 0.58 * s2;
      if (p >= 0.44 && p < 0.66) calX = 0.58 + (1 - s3) * 0.1;
      if (p >= 0.84) calX = THREE.MathUtils.lerp(0.58, 0.0, s5);

      const calY = heroFloatY * (1 - s5) - scene4Hide * 3.8 + s5 * 0.35;
      const calZ = -scene4Hide * 3.0;

      // Rotation choreography:
      // Scene 1: refined 3/4 editorial angle
      // Scene 2: slight turn showing thickness
      // Scene 3: smooth gallery rotation revealing finished photo design (-0.28 -> +0.34)
      // Scene 5: straightens head-on into clean workspace
      let calRotY = -0.24 + heroGentleRotY + ptrX * 0.14;
      let calRotX = 0.08 + ptrY * 0.08;

      if (p >= 0.2 && p < 0.44) {
        calRotY = -0.24 + Math.sin(s2 * Math.PI) * 0.42 + ptrX * 0.1;
        calRotX = 0.1 + Math.sin(s2 * Math.PI) * 0.12;
      } else if (p >= 0.44 && p < 0.66) {
        const revealTurn = smoothstep(rangeProgress(p, 0.54, 0.66));
        calRotY = -0.28 + revealTurn * 0.62 + ptrX * 0.12;
        calRotX = 0.06 + ptrY * 0.06;
      } else if (p >= 0.84) {
        calRotY = THREE.MathUtils.lerp(0.2, 0.0, s5);
        calRotX = THREE.MathUtils.lerp(0.06, 0.0, s5);
      }

      const calScale = 1 - scene4Hide * 0.45 - s5 * 0.12;

      calendarRootRef.current.position.x = THREE.MathUtils.damp(calendarRootRef.current.position.x, calX, 5.5, dt);
      calendarRootRef.current.position.y = THREE.MathUtils.damp(calendarRootRef.current.position.y, calY, 5.5, dt);
      calendarRootRef.current.position.z = THREE.MathUtils.damp(calendarRootRef.current.position.z, calZ, 5.5, dt);
      calendarRootRef.current.rotation.x = THREE.MathUtils.damp(calendarRootRef.current.rotation.x, calRotX, 5.5, dt);
      calendarRootRef.current.rotation.y = THREE.MathUtils.damp(calendarRootRef.current.rotation.y, calRotY, 5.5, dt);
      calendarRootRef.current.scale.setScalar(
        THREE.MathUtils.damp(calendarRootRef.current.scale.x, calScale, 5.5, dt)
      );
    }

    // 4. Scene 2: Physical Page Flipping around top binding + Layer Separation
    // Flips open progressively during 0.20..0.44, and stays flipped back during Scene 3 so the Photo Sheet is exposed!
    const flip0 = smoothstep(rangeProgress(p, 0.20, 0.30));
    const flip1 = smoothstep(rangeProgress(p, 0.26, 0.36));
    const flip2 = smoothstep(rangeProgress(p, 0.32, 0.42));
    const flip3 = smoothstep(rangeProgress(p, 0.40, 0.49)); // Flips away to expose Photo Calendar Sheet in Scene 3!

    // Exploded editorial layer separation peaks in the middle of Scene 2, then neatly closes in Scene 3
    const layerSpread =
      Math.sin(rangeProgress(p, 0.2, 0.46) * Math.PI) * 0.28;

    const pivots = [
      { ref: pagePivot0Ref, flip: flip0, baseZ: 0.13, layerIdx: 4 },
      { ref: pagePivot1Ref, flip: flip1, baseZ: 0.10, layerIdx: 3 },
      { ref: pagePivot2Ref, flip: flip2, baseZ: 0.07, layerIdx: 2 },
      { ref: pagePivot3Ref, flip: flip3, baseZ: 0.04, layerIdx: 1 },
    ];

    pivots.forEach(({ ref, flip, baseZ, layerIdx }) => {
      if (!ref.current) return;
      // Rotate upward around top binding rings (-X lifts bottom edge up and over the spiral!)
      const targetAngle = -flip * 2.75;
      const targetZ = baseZ + layerSpread * layerIdx;
      ref.current.rotation.x = THREE.MathUtils.damp(ref.current.rotation.x, targetAngle, 7, dt);
      ref.current.position.z = THREE.MathUtils.damp(ref.current.position.z, targetZ, 7, dt);
      // Once completely flipped behind the board in Scene 3, gently tuck scale slightly so back doesn't clip
      const visScale = flip > 0.96 ? 0.001 : 1;
      ref.current.scale.setScalar(THREE.MathUtils.damp(ref.current.scale.x, visScale, 9, dt));
    });

    // 5. Scene 3: Editorial Photograph flies into the recessed mat frame on the calendar
    if (flyingPhotoRef.current) {
      const enter = smoothstep(rangeProgress(p, 0.45, 0.56));
      const exitToTemplates = smoothstep(rangeProgress(p, 0.65, 0.71));
      const activePhoto = p >= 0.44 && p < 0.71;
      const returnInScene5 = smoothstep(rangeProgress(p, 0.85, 0.92));

      // Seated coordinates inside the top recessed mat frame (center = 393/1280 from top => +0.608)
      const seatedX = 0;
      const seatedY = 0.608;
      const seatedZ = 0.036;

      if (returnInScene5 > 0.01) {
        flyingPhotoRef.current.visible = true;
        flyingPhotoRef.current.position.set(seatedX, seatedY, seatedZ);
        flyingPhotoRef.current.rotation.set(0, 0, 0);
        flyingPhotoRef.current.scale.setScalar(returnInScene5);
      } else if (activePhoto) {
        flyingPhotoRef.current.visible = true;
        const fly = 1 - enter;
        const targetX = seatedX + fly * 3.4;
        const targetY = seatedY + fly * 1.15 + Math.sin(enter * Math.PI) * 0.25;
        const targetZ = seatedZ + fly * 2.3;
        const targetRotY = -fly * 0.68;
        const targetRotZ = fly * 0.16;
        const targetScale = (0.68 + enter * 0.32) * (1 - exitToTemplates * 0.5);

        flyingPhotoRef.current.position.x = THREE.MathUtils.damp(flyingPhotoRef.current.position.x, targetX, 7, dt);
        flyingPhotoRef.current.position.y = THREE.MathUtils.damp(flyingPhotoRef.current.position.y, targetY, 7, dt);
        flyingPhotoRef.current.position.z = THREE.MathUtils.damp(flyingPhotoRef.current.position.z, targetZ, 7, dt);
        flyingPhotoRef.current.rotation.y = THREE.MathUtils.damp(flyingPhotoRef.current.rotation.y, targetRotY, 7, dt);
        flyingPhotoRef.current.rotation.z = THREE.MathUtils.damp(flyingPhotoRef.current.rotation.z, targetRotZ, 7, dt);
        flyingPhotoRef.current.scale.setScalar(
          THREE.MathUtils.damp(flyingPhotoRef.current.scale.x, targetScale, 8, dt)
        );
      } else {
        flyingPhotoRef.current.visible = false;
        flyingPhotoRef.current.position.set(3.4, 1.7, 2.4);
      }
    }

    // 6. Scene 4: 4 Floating 3D Template Showcase Cards with mouse parallax & hover lift
    if (templatesGroupRef.current) {
      const showCards = smoothstep(rangeProgress(p, 0.66, 0.73));
      const hideCards = smoothstep(rangeProgress(p, 0.84, 0.91));
      const presence = showCards * (1 - hideCards);

      templatesGroupRef.current.visible = presence > 0.01;

      TEMPLATE_CARDS.forEach((card, idx) => {
        const grp = cardRefs.current[idx];
        if (!grp) return;

        const isHov = hoveredIdx === idx;
        const stagger = smoothstep(rangeProgress(p, 0.66 + idx * 0.02, 0.74 + idx * 0.02));
        const cardPresence = stagger * (1 - hideCards);

        const floatY = Math.sin(t * 0.9 + idx * 1.4) * 0.06;
        const targetX = card.baseX * (0.65 + 0.35 * cardPresence);
        const targetY = card.baseY + floatY - (1 - cardPresence) * 2.2 + hideCards * 2.0;
        const targetZ = card.baseZ + (isHov ? 0.42 : 0) - (1 - cardPresence) * 1.5;

        const targetRotY = card.baseRotY + ptrX * (isHov ? 0.24 : 0.14);
        const targetRotX = ptrY * (isHov ? 0.18 : 0.1) + (isHov ? -0.04 : 0.03);
        const targetScale = (0.72 * cardPresence) * (isHov ? 1.07 : 1.0);

        grp.position.x = THREE.MathUtils.damp(grp.position.x, targetX, 6, dt);
        grp.position.y = THREE.MathUtils.damp(grp.position.y, targetY, 6, dt);
        grp.position.z = THREE.MathUtils.damp(grp.position.z, targetZ, 7, dt);
        grp.rotation.x = THREE.MathUtils.damp(grp.rotation.x, targetRotX, 7, dt);
        grp.rotation.y = THREE.MathUtils.damp(grp.rotation.y, targetRotY, 7, dt);
        grp.scale.setScalar(THREE.MathUtils.damp(grp.scale.x, Math.max(0.001, targetScale), 7, dt));
      });
    }
  });

  return (
    <>
      {/* Studio Lighting Rig — warm key, crisp rim, gentle fill */}
      <ambientLight intensity={0.42} />
      <hemisphereLight args={['#FFFDF8', '#23211E', 0.55]} />
      <directionalLight
        position={[4.5, 6.2, 5.5]}
        intensity={1.65}
        color="#FFF9F0"
        castShadow
        shadow-mapSize={[512, 512]}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
      />
      <spotLight
        position={[-5.5, 4.0, 3.2]}
        angle={0.45}
        penumbra={0.85}
        intensity={1.15}
        color="#E8D8C3"
      />
      <pointLight position={[0, -2.8, 2.5]} intensity={0.35} color="#C83E2B" />

      {/* Procedural Studio Softbox Environment (zero external HDR network fetches!) */}
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#FFFBF2"
          position={[0, 5, 4]}
          scale={[10, 4, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#E7D8C5"
          position={[-6, 1, 2]}
          scale={[4, 8, 1]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="ring"
          intensity={0.6}
          color="#C83E2B"
          position={[5, -2, 3]}
          scale={[3, 3, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* Main Physical 3D Spiral-Bound Calendar Assembly (Scenes 1, 2, 3, 5) */}
      <group ref={calendarRootRef} position={[1.28, 0, 0]} rotation={[0.08, -0.24, 0]}>
        {/* Archival Matte Charcoal Backing Board (believable physical thickness) */}
        <mesh position={[0, 0, -0.055]} castShadow receiveShadow>
          <boxGeometry args={[PAGE_W + 0.08, PAGE_H + 0.08, 0.075]} />
          <meshStandardMaterial
            color={BACKING_BOARD_COLOR}
            roughness={0.82}
            metalness={0.08}
          />
        </mesh>

        {/* Brass Twin-Wire Spiral Binding Rings across top edge */}
        <group position={[0, PAGE_H / 2 + 0.03, 0.06]}>
          {ringPositions.map((rx, idx) => (
            <mesh key={idx} position={[rx, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.105, 0.017, 12, 24]} />
              <meshStandardMaterial
                color="#C9A875"
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>
          ))}
        </group>

        {/* Photo-Calendar Base Sheet (exposed in Scene 3 as front sheets flip away) */}
        <mesh
          ref={photoBaseRef}
          position={[0, 0, 0.01]}
          material={pageMaterials.photoBase}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[PAGE_W, PAGE_H, PAGE_THICKNESS]} />
        </mesh>

        {/* Scene 3: Flying 3D Framed Editorial Photograph that seats smoothly into the calendar */}
        <group ref={flyingPhotoRef} visible={false}>
          {/* Subtle fine gallery print bevel matching 880x590 mat frame */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[PAGE_W * 0.858, PAGE_H * 0.46, 0.018]} />
            <meshStandardMaterial color="#FAF8F4" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <planeGeometry args={[PAGE_W * 0.844, PAGE_H * 0.446]} />
            <meshStandardMaterial
              map={textures.photoArt}
              roughness={0.42}
              metalness={0.04}
            />
          </mesh>
        </group>

        {/* 4 Individual Flipping & Separating 3D Pages (Pivoted at top binding edge y = +PAGE_H/2) */}
        <group ref={pagePivot3Ref} position={[0, PAGE_H / 2, 0.04]}>
          <mesh
            position={[0, -PAGE_H / 2, 0]}
            material={pageMaterials.p3}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[PAGE_W, PAGE_H, PAGE_THICKNESS]} />
          </mesh>
        </group>

        <group ref={pagePivot2Ref} position={[0, PAGE_H / 2, 0.07]}>
          <mesh
            position={[0, -PAGE_H / 2, 0]}
            material={pageMaterials.p2}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[PAGE_W, PAGE_H, PAGE_THICKNESS]} />
          </mesh>
        </group>

        <group ref={pagePivot1Ref} position={[0, PAGE_H / 2, 0.1]}>
          <mesh
            position={[0, -PAGE_H / 2, 0]}
            material={pageMaterials.p1}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[PAGE_W, PAGE_H, PAGE_THICKNESS]} />
          </mesh>
        </group>

        <group ref={pagePivot0Ref} position={[0, PAGE_H / 2, 0.13]}>
          <mesh
            position={[0, -PAGE_H / 2, 0]}
            material={pageMaterials.p0}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[PAGE_W, PAGE_H, PAGE_THICKNESS]} />
          </mesh>
        </group>
      </group>

      {/* Scene 4: 4 Floating 3D Template Showcase Cards (Interactive Hover + Click) */}
      <group ref={templatesGroupRef} visible={false}>
        {TEMPLATE_CARDS.map((card, idx) => (
          <group
            key={card.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            position={[card.baseX, card.baseY - 2, card.baseZ]}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHoveredIdx(idx);
              document.body.style.cursor = 'pointer';
              onHoverTemplate?.({
                id: card.id,
                title: card.title,
                subtitle: card.subtitle,
                href: card.href,
              });
            }}
            onPointerOut={() => {
              setHoveredIdx((prev) => (prev === idx ? null : prev));
              document.body.style.cursor = 'auto';
              onHoverTemplate?.(null);
            }}
            onClick={(e) => {
              e.stopPropagation();
              window.location.href = card.href;
            }}
          >
            {/* Card Backing Board */}
            <mesh position={[0, 0, -0.022]} castShadow>
              <boxGeometry args={[PAGE_W + 0.06, PAGE_H + 0.06, 0.032]} />
              <meshStandardMaterial
                color={hoveredIdx === idx ? '#C83E2B' : '#262420'}
                roughness={0.7}
              />
            </mesh>
            {/* Card Archival Sheet */}
            <mesh material={pageMaterials.cards[card.id]} castShadow receiveShadow>
              <boxGeometry args={[PAGE_W, PAGE_H, 0.02]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Soft Realistic Studio Floor Shadow (baked once for 60fps efficiency) */}
      <ContactShadows
        position={[0, -2.15, 0]}
        opacity={0.48}
        scale={11}
        blur={2.4}
        far={5}
        frames={1}
        resolution={256}
        color="#080807"
      />
    </>
  );
};

const CinematicCalendarCanvas: React.FC<CinematicCalendarCanvasProps> = ({
  scrollStateRef,
  onReady,
  onHoverTemplate,
}) => {
  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      camera={{ position: [0, 0.12, 6.65], fov: 36, near: 0.1, far: 40 }}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      onCreated={() => onReady?.()}
      style={{ width: '100%', height: '100%' }}
    >
      <CalendarStudioScene
        scrollStateRef={scrollStateRef}
        onHoverTemplate={onHoverTemplate}
      />
    </Canvas>
  );
};

export default CinematicCalendarCanvas;
