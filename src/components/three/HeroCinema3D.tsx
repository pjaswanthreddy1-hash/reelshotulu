import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ReelItem } from '../../types';

interface HeroCinema3DProps {
  reels: ReelItem[];
}

/**
 * Smooth, hypnotic 3D Cinema Gallery Backdrop for the Hero:
 * - Separate tailored spatial composition for Mobile (< 768px) vs Tablet/Desktop (>= 768px)
 * - Zero abrupt jumping, zero teleporting, zero flicker
 * - Images-only with dark slate preload tone and automatic IntersectionObserver pause off-screen
 */
export const HeroCinema3D: React.FC<HeroCinema3DProps> = ({ reels }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || reels.length === 0) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const getSize = () => ({
      w: container.clientWidth || window.innerWidth,
      h: container.clientHeight || window.innerHeight,
    });

    const initialSize = getSize();
    const isMobileLayout = initialSize.w < 768;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(initialSize.w, initialSize.h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x141722, isMobileLayout ? 0.055 : 0.062);

    const camera = new THREE.PerspectiveCamera(
      isMobileLayout ? 46 : 40,
      initialSize.w / initialSize.h,
      0.1,
      60
    );
    camera.position.set(0, 0.15, isMobileLayout ? 7.6 : initialSize.w < 1100 ? 7.8 : 7.0);

    // Steady warm studio cinema lighting (no abrupt color flashing)
    const ambient = new THREE.AmbientLight(0xfff5ec, 0.95);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0xff925c, 22, 26);
    keyLight.position.set(-4.5, 3.2, 5.0);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x6ba6ff, 18, 26);
    rimLight.position.set(4.5, 2.6, 4.6);
    scene.add(rimLight);

    const crimsonAccent = new THREE.PointLight(0xe82a1e, 14, 20);
    crimsonAccent.position.set(0, -2.6, 3.2);
    scene.add(crimsonAccent);

    // Subtle reflective soundstage floor
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x161a26,
      metalness: 0.72,
      roughness: 0.36,
    });
    const floorPlane = new THREE.Mesh(new THREE.PlaneGeometry(36, 26), floorMat);
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = -2.45;
    scene.add(floorPlane);

    const gridHelper = new THREE.GridHelper(30, 30, 0x3b2429, 0x222736);
    gridHelper.position.y = -2.44;
    scene.add(gridHelper);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const loader = new THREE.TextureLoader();
    const createdTextures: THREE.Texture[] = [];

    const fallbackPosters = [
      '/posters/wedding-reel.jpg',
      '/posters/car-delivery.jpg',
      '/posters/brand-promo.jpg',
      '/posters/corporate-gala.jpg',
    ];

    // Pick 3 balanced frames on Mobile (clean depth fan), up to 5 on Desktop/Tablet (wide concave cinema arc)
    const maxScreens = isMobileLayout ? Math.min(reels.length, 3) : Math.min(reels.length, 5);
    const screenW = isMobileLayout ? 2.15 : 2.05;
    const screenH = isMobileLayout ? 3.65 : 3.55;

    const screenItems: {
      group: THREE.Group;
      baseX: number;
      baseY: number;
      baseZ: number;
      baseRotY: number;
      phase: number;
    }[] = [];

    for (let i = 0; i < maxScreens; i++) {
      const reel = reels[i];
      const offset = i - (maxScreens - 1) / 2;

      let baseX = 0;
      let baseY = 0.08;
      let baseZ = 0;
      let baseRotY = 0;

      if (isMobileLayout) {
        // Mobile: Balanced 3-card depth fan — center frame forward, side frames gently tucked & angled
        baseX = offset * 1.95;
        baseZ = -Math.abs(offset) * 1.35 - 0.3;
        baseY = 0.1 - Math.abs(offset) * 0.08;
        baseRotY = -offset * 0.34;
      } else {
        // Desktop & iPad: Graceful wide concave cinema arc framing the headline symmetrically
        const angle = offset * 0.42;
        const radius = 6.2;
        baseX = Math.sin(angle) * radius;
        baseZ = Math.cos(angle) * radius - radius - 0.4;
        baseY = 0.12 - Math.abs(offset) * 0.05;
        baseRotY = -angle * 0.82;
      }

      const cardGroup = new THREE.Group();
      cardGroup.position.set(baseX, baseY, baseZ);
      cardGroup.rotation.y = baseRotY;

      // Sleek anodized dark aluminum backing
      const frameBack = new THREE.Mesh(
        new THREE.BoxGeometry(screenW + 0.07, screenH + 0.07, 0.07),
        new THREE.MeshStandardMaterial({
          color: 0x1e2230,
          metalness: 0.82,
          roughness: 0.28,
        })
      );
      frameBack.position.z = -0.045;
      cardGroup.add(frameBack);

      // Dark slate base before image finishes loading (zero white flash)
      const planeMat = new THREE.MeshStandardMaterial({
        color: 0x1c202e,
        roughness: 0.34,
        metalness: 0.05,
      });

      const imageUrl = reel.posterUrl || fallbackPosters[i % fallbackPosters.length];
      loader.load(imageUrl, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        createdTextures.push(tex);
        planeMat.color.setHex(0xffffff);
        planeMat.map = tex;
        planeMat.needsUpdate = true;
      });

      const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), planeMat);
      screenPlane.position.z = 0.004;
      cardGroup.add(screenPlane);

      // Crisp subtle border frame
      const borderMat = new THREE.LineBasicMaterial({
        color: Math.abs(offset) < 0.1 ? 0xff5a4a : 0xffffff,
        transparent: true,
        opacity: Math.abs(offset) < 0.1 ? 0.55 : 0.22,
      });
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(screenW + 0.05, screenH + 0.05)),
        borderMat
      );
      border.position.z = 0.012;
      cardGroup.add(border);

      stageGroup.add(cardGroup);
      screenItems.push({
        group: cardGroup,
        baseX,
        baseY,
        baseZ,
        baseRotY,
        phase: i * 1.15,
      });
    }

    // Subtle floating studio dust motes
    const dustCount = isMobileLayout ? 60 : 110;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 16;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: 0xffe6cc,
        size: 0.032,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scene.add(dust);

    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: MouseEvent) => {
      if (isTouchDevice) return;
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    if (!isTouchDevice) {
      window.addEventListener('mousemove', onPointerMove, { passive: true });
    }

    const onResize = () => {
      const sz = getSize();
      camera.aspect = sz.w / sz.h;
      camera.updateProjectionMatrix();
      renderer.setSize(sz.w, sz.h);
    };
    window.addEventListener('resize', onResize);

    // Pause WebGL render loop automatically when Hero scrolls off-screen
    let isInView = true;
    const observer = new IntersectionObserver(
      (entries) => {
        isInView = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.02 }
    );
    observer.observe(container);

    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden || !isInView) return;

      const t = clock.getElapsedTime();
      const sz = getSize();
      const targetCamZ = sz.w < 640 ? 7.6 : sz.w < 1024 ? 7.9 : 7.0;

      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      if (isMobileLayout) {
        // Mobile: Smooth, calm breathing camera glide across the 3-panel fan (zero abrupt snaps!)
        stageGroup.rotation.y = Math.sin(t * 0.28) * 0.18;
        stageGroup.position.x = Math.sin(t * 0.28) * 0.42;
      } else {
        // Desktop & iPad: Slow, regal cinema dolly sway + smooth mouse parallax
        stageGroup.rotation.y = Math.sin(t * 0.2) * 0.14 + pointer.x * 0.1;
        stageGroup.position.x = Math.sin(t * 0.2) * 0.55 - pointer.x * 0.22;
      }

      // Gentle, synchronized floating motion on each monolith
      for (const item of screenItems) {
        item.group.position.y = item.baseY + Math.sin(t * 0.65 + item.phase) * 0.055;
      }

      camera.position.x += (pointer.x * 0.35 - camera.position.x) * 0.04;
      camera.position.y += (0.16 + pointer.y * 0.16 - camera.position.y) * 0.04;
      camera.position.z += (targetCamZ - camera.position.z) * 0.05;
      camera.lookAt(0, 0.05, -0.8);

      dust.rotation.y = t * 0.012;
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      if (!isTouchDevice) {
        window.removeEventListener('mousemove', onPointerMove);
      }
      window.removeEventListener('resize', onResize);
      createdTextures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [reels]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 z-0 pointer-events-none"
      aria-hidden="true"
    />
  );
};
