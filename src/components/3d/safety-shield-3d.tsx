'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export function SafetyShield3D({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 320;
    const height = containerRef.current.clientHeight || 320;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.5);

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 3. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0x8b5cf6, 2.5);
    dirLight1.position.set(4, 5, 4);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x06b6d4, 1.8);
    dirLight2.position.set(-4, -3, 3);
    scene.add(dirLight2);

    const centerLight = new THREE.PointLight(0xf59e0b, 1.5, 10);
    centerLight.position.set(0, 0, 2);
    scene.add(centerLight);

    // 4. Geometry & Meshes
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Outer Orbiting Ring 1 (Torus)
    const ring1Geo = new THREE.TorusGeometry(2.2, 0.06, 16, 64);
    const ring1Mat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      roughness: 0.2,
      metalness: 0.8,
      emissive: 0x8b5cf6,
      emissiveIntensity: 0.2,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    rootGroup.add(ring1);

    // Outer Orbiting Ring 2 (Tilted Torus)
    const ring2Geo = new THREE.TorusGeometry(1.8, 0.05, 16, 64);
    const ring2Mat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.2,
      metalness: 0.8,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.2,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.x = Math.PI / 3;
    rootGroup.add(ring2);

    // Central 3D Safety Shield / Core Polyhedron
    const coreGeo = new THREE.IcosahedronGeometry(1.1, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      roughness: 0.15,
      metalness: 0.85,
      wireframe: false,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    rootGroup.add(core);

    // Floating Wireframe Halo
    const wireGeo = new THREE.IcosahedronGeometry(1.22, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    const wire = new THREE.Mesh(wireGeo, wireMat);
    rootGroup.add(wire);

    // Floating Particles
    const particleCount = 40;
    const particleGeo = new THREE.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      particlePos[i] = (Math.random() - 0.5) * 6;
      particlePos[i + 1] = (Math.random() - 0.5) * 6;
      particlePos[i + 2] = (Math.random() - 0.5) * 4;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xc4b5fd,
      size: 0.08,
      transparent: true,
      opacity: 0.8,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    rootGroup.add(particles);

    // 5. Interactive Mouse Following
    let targetRotationX = 0;
    let targetRotationY = 0;

    const onMouseMove = (e: MouseEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotationY = x * 0.8;
      targetRotationX = y * 0.8;
    };

    window.addEventListener('mousemove', onMouseMove);

    // 6. Animation Loop with Visibility Check
    let animId = 0;
    let clock = new THREE.Clock();
    let isVisible = true;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.1 }
    );
    observer.observe(containerRef.current);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const delta = clock.getDelta();
      const elapsed = clock.getElapsedTime();

      // Smooth rotation
      ring1.rotation.z += 0.8 * delta;
      ring1.rotation.x = Math.sin(elapsed * 0.5) * 0.4;

      ring2.rotation.y += 1.1 * delta;
      ring2.rotation.z += 0.5 * delta;

      core.rotation.y += 0.5 * delta;
      core.rotation.x += 0.3 * delta;

      wire.rotation.y += 0.5 * delta;
      wire.rotation.x += 0.3 * delta;

      // Mouse following lerp
      rootGroup.rotation.y += (targetRotationY - rootGroup.rotation.y) * 0.05;
      rootGroup.rotation.x += (targetRotationX - rootGroup.rotation.x) * 0.05;

      // Subtle float
      rootGroup.position.y = Math.sin(elapsed * 1.5) * 0.15;

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!containerRef.current || !renderer) return;
      const newW = containerRef.current.clientWidth || 320;
      const newH = containerRef.current.clientHeight || 320;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative flex items-center justify-center ${className}`}>
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
