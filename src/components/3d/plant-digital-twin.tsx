'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  Layers,
  Radar,
  RotateCcw,
  Maximize2,
  Minimize2,
  Info,
  ShieldAlert,
  Flame,
  Lock,
  Box,
  Zap,
  Activity,
  CheckCircle2,
} from 'lucide-react';

export interface PlantEquipmentAsset {
  id: string;
  tag: string;
  name: string;
  type: 'VESSEL' | 'PIPE_RACK' | 'PUMP' | 'SUBSTATION' | 'EXCHANGER';
  location: string;
  processEnvelope: string;
  lotoStatus: string;
  activePermits: string[];
  hasSimopsClash?: boolean;
  clashDescription?: string;
  position: [number, number, number];
  size: [number, number, number];
  color: number;
}

export const FACILITY_ASSETS: PlantEquipmentAsset[] = [
  {
    id: 'eq-tk-201',
    tag: 'TAG-TK-201',
    name: 'Solvent Recovery Vessel TK-201',
    type: 'VESSEL',
    location: 'Solvent Recovery & Distillation Bay',
    processEnvelope: '1.02 bar (G) • Hydrocarbon Degassed • 34.2°C',
    lotoStatus: 'Isolated & Padlocked (Flange Blinded)',
    activePermits: ['PTW-2026-0002 (Confined Space Entry)'],
    hasSimopsClash: true,
    clashDescription: '15m Clash Envelope: Hot Work cutting on PR-12 within volatile vapor buffer radius!',
    position: [-4, 2.5, -1],
    size: [2.2, 4.5, 2.2],
    color: 0x3b82f6,
  },
  {
    id: 'eq-pr-12',
    tag: 'TAG-PR-12',
    name: 'Pipe Rack PR-12 Structural Header',
    type: 'PIPE_RACK',
    location: 'Monomer Polymerization Unit',
    processEnvelope: 'HP Steam Header (18 bar) • Hydrocarbon Lines',
    lotoStatus: 'In-Service Active Monitoring',
    activePermits: ['PTW-2026-0001 (Draft)', 'PTW-2026-0005 (Active Hot Work Grinding)'],
    hasSimopsClash: true,
    clashDescription: 'Ignition Source: Grinding sparks within 12m of TK-201 solvent manway!',
    position: [0, 2.8, -1.2],
    size: [6.5, 1.8, 1.4],
    color: 0xf59e0b,
  },
  {
    id: 'eq-p-301a',
    tag: 'TAG-P-301A',
    name: 'Slurry Recirculation Pump P-301A',
    type: 'PUMP',
    location: 'Monomer Polymerization Unit',
    processEnvelope: 'Liquid Slurry Polymer • 45°C • Zero RPM',
    lotoStatus: 'LOTO Lock #RED-1044 Affixed • Breaker Racked Out',
    activePermits: ['PTW-2026-0005 (Flange Grinding / Active)'],
    position: [3.5, 1, 2],
    size: [1.6, 1.4, 1.6],
    color: 0x10b981,
  },
  {
    id: 'eq-tr-01',
    tag: 'TAG-TR-01',
    name: '33kV Substation Unit TR-01',
    type: 'SUBSTATION',
    location: 'High Voltage Utility Bay',
    processEnvelope: '33kV / 415V Step-Down Transformer • De-energized',
    lotoStatus: 'Tested Dead Before Touch • Grounding Earthing Applied',
    activePermits: ['PTW-2026-0004 (Active Electrical LOTO)'],
    position: [-5, 1.8, 3.5],
    size: [2.8, 2.5, 2.2],
    color: 0x8b5cf6,
  },
  {
    id: 'eq-hex-104',
    tag: 'TAG-HEX-104',
    name: 'Shell & Tube Heat Exchanger HEX-104',
    type: 'EXCHANGER',
    location: 'Monomer Polymerization Unit',
    processEnvelope: 'Cooling Water Loop • 6.2 bar • 28°C',
    lotoStatus: 'Operational Normal',
    activePermits: ['No Active Permits (Nominal)'],
    position: [1.5, 1.4, 3],
    size: [3.2, 1.5, 1.5],
    color: 0x06b6d4,
  },
];

interface PlantDigitalTwinProps {
  onSelectAsset?: (asset: PlantEquipmentAsset) => void;
  selectedAssetId?: string;
  className?: string;
}

export function PlantDigitalTwin({
  onSelectAsset,
  selectedAssetId = 'eq-tk-201',
  className = '',
}: PlantDigitalTwinProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedAsset, setSelectedAsset] = useState<PlantEquipmentAsset>(
    FACILITY_ASSETS.find((a) => a.id === selectedAssetId) || FACILITY_ASSETS[0]
  );
  const [showSimopsBuffer, setShowSimopsBuffer] = useState(true);
  const [showPiping, setShowPiping] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isHoveringAsset, setIsHoveringAsset] = useState(false);

  // References to Three.js elements
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const assetMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const clashRingRef = useRef<THREE.Mesh | null>(null);
  const isVisibleRef = useRef<boolean>(true);
  const animationFrameId = useRef<number>(0);

  // Interaction State for Orbit Control
  const isDragging = useRef<boolean>(false);
  const previousMousePosition = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cameraAngle = useRef<{ theta: number; phi: number; radius: number }>({
    theta: 0.6,
    phi: 0.55,
    radius: 17,
  });

  const handleAssetClick = useCallback(
    (asset: PlantEquipmentAsset) => {
      setSelectedAsset(asset);
      if (onSelectAsset) {
        onSelectAsset(asset);
      }
    },
    [onSelectAsset]
  );

  // Update camera coordinates based on spherical angles
  const updateCameraPosition = useCallback(() => {
    if (!cameraRef.current) return;
    const { theta, phi, radius } = cameraAngle.current;
    const x = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.cos(theta);
    cameraRef.current.position.set(x, y, z);
    cameraRef.current.lookAt(0, 1.8, 0);
  }, []);

  const resetCamera = () => {
    cameraAngle.current = { theta: 0.6, phi: 0.55, radius: 17 };
    updateCameraPosition();
  };

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 480;

    // 1. SCENE SETUP
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0x0a0c10);
    scene.fog = new THREE.FogExp2(0x0a0c10, 0.025);

    // 2. CAMERA SETUP
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    cameraRef.current = camera;
    updateCameraPosition();

    // 3. RENDERER SETUP
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      powerPreference: 'high-performance',
    });
    rendererRef.current = renderer;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // 4. INDUSTRIAL LIGHTING
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.5);
    sunLight.position.set(12, 20, 10);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 40;
    sunLight.shadow.camera.left = -15;
    sunLight.shadow.camera.right = 15;
    sunLight.shadow.camera.top = 15;
    sunLight.shadow.camera.bottom = -15;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.6);
    fillLight.position.set(-10, 8, -10);
    scene.add(fillLight);

    // Accent Point Light for the SIMOPS clash zone
    const clashLight = new THREE.PointLight(0xef4444, 2.5, 18);
    clashLight.position.set(-2, 3, -1);
    scene.add(clashLight);

    // 5. GROUND PLATFORM & INDUSTRIAL GRID
    const groundGeo = new THREE.PlaneGeometry(28, 28);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x11141a,
      roughness: 0.9,
      metalness: 0.1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const gridHelper = new THREE.GridHelper(28, 28, 0x334155, 0x1e293b);
    gridHelper.position.y = 0.01;
    scene.add(gridHelper);

    // 6. BUILD 3D PLANT ASSETS
    const assetMeshes = new Map<string, THREE.Group>();
    assetMeshesRef.current = assetMeshes;

    FACILITY_ASSETS.forEach((asset) => {
      const group = new THREE.Group();
      group.position.set(...asset.position);
      group.userData = { asset };

      // Base Materials
      const bodyMat = new THREE.MeshStandardMaterial({
        color: asset.color,
        roughness: 0.35,
        metalness: 0.65,
      });

      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.6,
        metalness: 0.4,
      });

      if (asset.type === 'VESSEL') {
        // Solvent Vessel Tank TK-201
        const cylinderGeo = new THREE.CylinderGeometry(asset.size[0] / 2, asset.size[0] / 2, asset.size[1] - 0.8, 24);
        const cylinder = new THREE.Mesh(cylinderGeo, bodyMat);
        cylinder.castShadow = true;
        cylinder.receiveShadow = true;
        group.add(cylinder);

        // Top Dome
        const domeGeo = new THREE.SphereGeometry(asset.size[0] / 2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
        const dome = new THREE.Mesh(domeGeo, bodyMat);
        dome.position.y = (asset.size[1] - 0.8) / 2;
        group.add(dome);

        // Manway Entrance Indicator
        const manwayGeo = new THREE.TorusGeometry(0.35, 0.08, 12, 24);
        const manwayMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.4 });
        const manway = new THREE.Mesh(manwayGeo, manwayMat);
        manway.position.set(asset.size[0] / 2 + 0.05, 0, 0);
        manway.rotation.y = Math.PI / 2;
        group.add(manway);

        // Base Support Legs
        for (let i = 0; i < 4; i++) {
          const legGeo = new THREE.BoxGeometry(0.18, 1.2, 0.18);
          const leg = new THREE.Mesh(legGeo, frameMat);
          const angle = (i * Math.PI) / 2;
          leg.position.set(Math.cos(angle) * (asset.size[0] / 2 - 0.1), -asset.size[1] / 2 + 0.2, Math.sin(angle) * (asset.size[0] / 2 - 0.1));
          leg.castShadow = true;
          group.add(leg);
        }
      } else if (asset.type === 'PIPE_RACK') {
        // Pipe Rack Gantry PR-12
        const length = asset.size[0];
        const height = asset.size[1];

        // Gantry Structural Columns
        for (let i = -1; i <= 1; i++) {
          const x = (i * length) / 2.3;
          const colGeo = new THREE.BoxGeometry(0.2, height, 0.2);
          const colFront = new THREE.Mesh(colGeo, frameMat);
          colFront.position.set(x, 0, 0.5);
          colFront.castShadow = true;
          group.add(colFront);

          const colBack = new THREE.Mesh(colGeo, frameMat);
          colBack.position.set(x, 0, -0.5);
          colBack.castShadow = true;
          group.add(colBack);

          const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 1.1), frameMat);
          crossBeam.position.set(x, height / 2 - 0.1, 0);
          group.add(crossBeam);
        }

        // Long Horizontal Pipes (Color coded)
        const pipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, length, 16), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.2, metalness: 0.8 }));
        pipe1.rotation.z = Math.PI / 2;
        pipe1.position.set(0, height / 2 - 0.05, 0.3);
        pipe1.castShadow = true;
        group.add(pipe1);

        const pipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, length, 16), new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.3, metalness: 0.7 }));
        pipe2.rotation.z = Math.PI / 2;
        pipe2.position.set(0, height / 2 - 0.05, 0);
        group.add(pipe2);

        const pipe3 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, length, 16), new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3, metalness: 0.7 }));
        pipe3.rotation.z = Math.PI / 2;
        pipe3.position.set(0, height / 2 - 0.05, -0.3);
        group.add(pipe3);
      } else if (asset.type === 'PUMP') {
        // Centrifugal Slurry Pump P-301A
        const motorGeo = new THREE.CylinderGeometry(0.4, 0.4, 1.2, 16);
        const motor = new THREE.Mesh(motorGeo, bodyMat);
        motor.rotation.z = Math.PI / 2;
        motor.position.x = -0.3;
        motor.castShadow = true;
        group.add(motor);

        const casingGeo = new THREE.CylinderGeometry(0.6, 0.6, 0.45, 16);
        const casing = new THREE.Mesh(casingGeo, frameMat);
        casing.position.x = 0.5;
        casing.castShadow = true;
        group.add(casing);

        // LOTO Padlock representation
        const lockGeo = new THREE.BoxGeometry(0.2, 0.3, 0.1);
        const lockMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.5 });
        const lockMesh = new THREE.Mesh(lockGeo, lockMat);
        lockMesh.position.set(0.5, 0.6, 0);
        group.add(lockMesh);
      } else if (asset.type === 'SUBSTATION') {
        // High Voltage Substation TR-01
        const cabinet = new THREE.Mesh(new THREE.BoxGeometry(asset.size[0], asset.size[1], asset.size[2]), bodyMat);
        cabinet.castShadow = true;
        group.add(cabinet);

        // Bushing insulators on top
        for (let i = -1; i <= 1; i++) {
          const bushingGeo = new THREE.CylinderGeometry(0.08, 0.14, 0.6, 12);
          const bushing = new THREE.Mesh(bushingGeo, new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.1 }));
          bushing.position.set(i * 0.7, asset.size[1] / 2 + 0.3, 0);
          group.add(bushing);
        }
      } else {
        // Heat Exchanger HEX-104
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, asset.size[0], 20), bodyMat);
        shell.rotation.z = Math.PI / 2;
        shell.castShadow = true;
        group.add(shell);
      }

      // Floating Equipment Tag Pin
      const pinCanvas = document.createElement('canvas');
      pinCanvas.width = 256;
      pinCanvas.height = 72;
      const ctx = pinCanvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#1e293b';
        ctx.roundRect(4, 4, 248, 64, 12);
        ctx.fill();
        ctx.strokeStyle = asset.hasSimopsClash ? '#ef4444' : '#38bdf8';
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 26px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(asset.tag, 128, 36);
      }

      const pinTexture = new THREE.CanvasTexture(pinCanvas);
      const spriteMat = new THREE.SpriteMaterial({ map: pinTexture, depthTest: false });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.y = asset.size[1] / 2 + 1.2;
      sprite.scale.set(2.4, 0.68, 1);
      group.add(sprite);

      scene.add(group);
      assetMeshes.set(asset.id, group);
    });

    // 7. SIMOPS 15m DANGER ENVELOPE (Glowing pulsating circular hazard zone)
    const clashRingGeo = new THREE.RingGeometry(2.8, 3.4, 48);
    const clashRingMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.7,
    });
    const clashRing = new THREE.Mesh(clashRingGeo, clashRingMat);
    clashRing.rotation.x = Math.PI / 2;
    clashRing.position.set(-2, 0.05, -1);
    scene.add(clashRing);
    clashRingRef.current = clashRing;

    // 8. INTERACTIVE RAYCASTING FOR EQUIPMENT SELECTION
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const onPointerMove = (e: MouseEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const allMeshes: THREE.Object3D[] = [];
      assetMeshes.forEach((g) => {
        g.traverse((child) => {
          if (child instanceof THREE.Mesh) allMeshes.push(child);
        });
      });

      const intersects = raycaster.intersectObjects(allMeshes);
      setIsHoveringAsset(intersects.length > 0);
    };

    const onPointerDown = (e: MouseEvent) => {
      isDragging.current = true;
      previousMousePosition.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: MouseEvent) => {
      // Check if this was a click rather than a drag
      const deltaX = Math.abs(e.clientX - previousMousePosition.current.x);
      const deltaY = Math.abs(e.clientY - previousMousePosition.current.y);

      if (deltaX < 5 && deltaY < 5) {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (rect) {
          mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

          raycaster.setFromCamera(mouse, camera);
          const allMeshes: THREE.Object3D[] = [];
          assetMeshes.forEach((g) => {
            g.traverse((child) => {
              if (child instanceof THREE.Mesh) allMeshes.push(child);
            });
          });

          const intersects = raycaster.intersectObjects(allMeshes);
          if (intersects.length > 0) {
            let curr: THREE.Object3D | null = intersects[0].object;
            while (curr && !curr.userData.asset) {
              curr = curr.parent;
            }
            if (curr && curr.userData.asset) {
              handleAssetClick(curr.userData.asset);
            }
          }
        }
      }
      isDragging.current = false;
    };

    const onDragMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const deltaX = e.clientX - previousMousePosition.current.x;
      const deltaY = e.clientY - previousMousePosition.current.y;

      cameraAngle.current.theta += deltaX * 0.008;
      cameraAngle.current.phi = Math.max(0.15, Math.min(Math.PI / 2 - 0.05, cameraAngle.current.phi - deltaY * 0.008));

      previousMousePosition.current = { x: e.clientX, y: e.clientY };
      updateCameraPosition();
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraAngle.current.radius = Math.max(8, Math.min(26, cameraAngle.current.radius + e.deltaY * 0.015));
      updateCameraPosition();
    };

    // Mobile Touch Controls
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        isDragging.current = true;
        previousMousePosition.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isDragging.current || e.touches.length !== 1) return;
      const deltaX = e.touches[0].clientX - previousMousePosition.current.x;
      const deltaY = e.touches[0].clientY - previousMousePosition.current.y;

      cameraAngle.current.theta += deltaX * 0.008;
      cameraAngle.current.phi = Math.max(0.15, Math.min(Math.PI / 2 - 0.05, cameraAngle.current.phi - deltaY * 0.008));

      previousMousePosition.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      updateCameraPosition();
    };

    const onTouchEnd = () => {
      isDragging.current = false;
    };

    const canvas = canvasRef.current;
    canvas.addEventListener('mousemove', onPointerMove);
    canvas.addEventListener('mousedown', onPointerDown);
    window.addEventListener('mouseup', onPointerUp);
    window.addEventListener('mousemove', onDragMove);
    canvas.addEventListener('wheel', onWheel, { passive: false });

    canvas.addEventListener('touchstart', onTouchStart);
    canvas.addEventListener('touchmove', onTouchMove);
    canvas.addEventListener('touchend', onTouchEnd);

    // 9. RESIZE OBSERVER
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const newW = containerRef.current.clientWidth;
      const newH = containerRef.current.clientHeight || 480;
      cameraRef.current.aspect = newW / newH;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(newW, newH);
    };

    window.addEventListener('resize', handleResize);

    // 10. INTERSECTION OBSERVER FOR PERFORMANCE (Auto-pause when off-screen)
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.1 }
    );
    observer.observe(containerRef.current);

    // 11. ANIMATION TICK LOOP
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId.current = requestAnimationFrame(animate);

      if (!isVisibleRef.current) return;

      const elapsed = clock.getElapsedTime();

      // Pulsing SIMOPS Hazard Ring
      if (clashRingRef.current) {
        const scale = 1 + Math.sin(elapsed * 3) * 0.08;
        clashRingRef.current.scale.set(scale, scale, 1);
        (clashRingRef.current.material as THREE.MeshBasicMaterial).opacity = 0.5 + Math.sin(elapsed * 4) * 0.25;
      }

      // Gentle auto-rotation when user is not actively dragging
      if (!isDragging.current) {
        cameraAngle.current.theta += 0.0008;
        updateCameraPosition();
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId.current);
      observer.disconnect();
      window.removeEventListener('resize', handleResize);

      canvas.removeEventListener('mousemove', onPointerMove);
      canvas.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('mouseup', onPointerUp);
      window.removeEventListener('mousemove', onDragMove);
      canvas.removeEventListener('wheel', onWheel);

      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);

      renderer.dispose();
    };
  }, [handleAssetClick, updateCameraPosition]);

  // Toggle SIMOPS Buffer Ring visibility
  useEffect(() => {
    if (clashRingRef.current) {
      clashRingRef.current.visible = showSimopsBuffer;
    }
  }, [showSimopsBuffer]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full rounded-2xl bg-slate-950/90 border border-slate-800 overflow-hidden shadow-2xl transition-all ${
        isFullscreen ? 'fixed inset-4 z-50 h-[calc(100vh-2rem)]' : 'h-[500px] lg:h-[540px]'
      } ${className}`}
    >
      {/* 3D WebGL Canvas */}
      <canvas
        ref={canvasRef}
        className={`w-full h-full block ${isHoveringAsset ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'}`}
      />

      {/* Top Overlay Controls Bar */}
      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="px-3 py-1.5 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 flex items-center gap-2 shadow-lg">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-mono font-bold text-white tracking-wide">3D Plant Digital Twin</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800">
              Live WebGL
            </span>
          </div>

          <button
            onClick={() => setShowSimopsBuffer(!showSimopsBuffer)}
            className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 backdrop-blur-md transition-all shadow-md ${
              showSimopsBuffer
                ? 'bg-rose-950/90 text-rose-300 border border-rose-700/80 shadow-rose-950/40'
                : 'bg-slate-900/80 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            <span>15m Clash Envelope: {showSimopsBuffer ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            onClick={resetCamera}
            className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700/80 backdrop-blur-md transition-colors shadow-md"
            title="Reset 3D Camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700/80 backdrop-blur-md transition-colors shadow-md"
            title={isFullscreen ? 'Exit Fullscreen' : 'Expand 3D View'}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Asset Selection Floating HUD Inspector Card */}
      <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:max-w-lg bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 shadow-2xl space-y-3 pointer-events-auto animate-in fade-in slide-in-from-bottom-2">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-purple-950 border border-purple-800 text-purple-400">
              {selectedAsset.type === 'VESSEL' && <Box className="w-4 h-4" />}
              {selectedAsset.type === 'PIPE_RACK' && <Flame className="w-4 h-4 text-amber-400" />}
              {selectedAsset.type === 'PUMP' && <Activity className="w-4 h-4 text-emerald-400" />}
              {selectedAsset.type === 'SUBSTATION' && <Zap className="w-4 h-4 text-purple-400" />}
              {selectedAsset.type === 'EXCHANGER' && <Layers className="w-4 h-4 text-cyan-400" />}
            </span>
            <div>
              <div className="text-xs font-mono font-bold text-white flex items-center gap-2">
                <span>{selectedAsset.tag}</span>
                {selectedAsset.hasSimopsClash && (
                  <span className="text-xs px-2 py-0.5 rounded bg-rose-950 text-rose-300 font-bold border border-rose-800">
                    SIMOPS CLASH
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-300">{selectedAsset.name}</div>
            </div>
          </div>
        </div>

        {/* Real-Time Telemetry Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
          <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
            <div className="text-slate-400 text-xs uppercase font-bold">Process Envelope</div>
            <div className="text-slate-200 font-semibold leading-snug mt-0.5">{selectedAsset.processEnvelope}</div>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800/80">
            <div className="text-slate-400 text-xs uppercase font-bold">LOTO Lockout Status</div>
            <div className="text-emerald-400 font-bold leading-snug flex items-center gap-1 mt-0.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{selectedAsset.lotoStatus}</span>
            </div>
          </div>
        </div>

        {/* SIMOPS Hazard Alert if applicable */}
        {selectedAsset.hasSimopsClash && (
          <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-700/80 text-rose-300 text-xs flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-normal">
              <span className="font-bold uppercase tracking-wider block">Co-Activity Hazard Alert:</span>
              {selectedAsset.clashDescription}
            </div>
          </div>
        )}

        <div className="text-xs font-mono text-slate-400 flex items-center justify-between pt-1">
          <span>Active Permits: <strong className="text-white">{selectedAsset.activePermits.join(', ')}</strong></span>
          <span className="text-purple-400 font-bold">Click 3D Mesh to Inspect</span>
        </div>
      </div>

      {/* Orbit Helper Watermark */}
      <div className="hidden lg:flex absolute bottom-4 right-4 items-center gap-2 text-[10px] font-mono text-slate-500 bg-slate-900/60 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-slate-800 pointer-events-none">
        <span>Click &amp; Drag to Orbit</span>
        <span>•</span>
        <span>Scroll to Zoom</span>
        <span>•</span>
        <span>Click Asset to Inspect</span>
      </div>
    </div>
  );
}
