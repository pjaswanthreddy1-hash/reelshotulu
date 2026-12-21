import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { ReelItem } from '../../types';

interface HeroCinema3DProps {
  reels: ReelItem[];
  activeIndex: number;
}

/**
 * Warm-lit Deep Slate 3D Cinema Soundstage for the Hero:
 * Uses rich midnight-charcoal atmosphere with warm tungsten/amber & crimson studio lighting
 * so the textured 9:16 vertical cinema monolith screens glow naturally instead of sitting in flat black.
 */
export const HeroCinema3D: React.FC<HeroCinema3DProps> = ({ reels, activeIndex }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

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

    const { w, h } = getSize();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x141722, 0.068);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);
    camera.position.set(0, 0.25, w < 640 ? 9.2 : w < 1024 ? 7.8 : 6.8);

    // Rich warm tungsten + crimson + soft sky studio lighting
    const ambient = new THREE.AmbientLight(0xfff5eb, 0.95);
    scene.add(ambient);

    const spotKey = new THREE.PointLight(0xff7d45, 28, 26);
    spotKey.position.set(-4.5, 3.4, 4.8);
    scene.add(spotKey);

    const spotRim = new THREE.PointLight(0x6ea8ff, 20, 24);
    spotRim.position.set(4.8, 2.8, 4.2);
    scene.add(spotRim);

    const floorBounce = new THREE.PointLight(0xffb870, 14, 20);
    floorBounce.position.set(0, -2.8, 3.5);
    scene.add(floorBounce);

    // Architectural studio floor
    const floorGroup = new THREE.Group();
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x181c28,
      metalness: 0.72,
      roughness: 0.34,
    });
    const floorPlane = new THREE.Mesh(new THREE.PlaneGeometry(36, 26), floorMat);
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = -2.35;
    floorGroup.add(floorPlane);

    const gridHelper = new THREE.GridHelper(32, 32, 0x45282c, 0x262b3b);
    gridHelper.position.y = -2.34;
    floorGroup.add(gridHelper);
    scene.add(floorGroup);

    // Curved 3D Arc of Textured 9:16 Cinema Screens
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const loader = new THREE.TextureLoader();
    const createdVideos: HTMLVideoElement[] = [];
    const createdTextures: THREE.Texture[] = [];
    const screenMeshes: {
      group: THREE.Group;
      borderMat: THREE.LineBasicMaterial;
      glowMat: THREE.MeshBasicMaterial;
      baseAngle: number;
    }[] = [];

    const count = Math.min(reels.length, 5);
    const arcSpread = 0.5;
    const arcRadius = 5.4;
    const screenW = 2.08;
    const screenH = 3.58;

    for (let i = 0; i < count; i++) {
      const reel = reels[i];
      const offset = i - (count - 1) / 2;
      const angle = offset * arcSpread;

      const cardGroup = new THREE.Group();
      const x = Math.sin(angle) * arcRadius;
      const z = Math.cos(angle) * arcRadius - arcRadius;
      cardGroup.position.set(x, 0.14, z);
      cardGroup.rotation.y = -angle * 0.92;

      const frameBack = new THREE.Mesh(
        new THREE.BoxGeometry(screenW + 0.08, screenH + 0.08, 0.08),
        new THREE.MeshStandardMaterial({
          color: 0x222634,
          metalness: 0.8,
          roughness: 0.25,
        })
      );
      frameBack.position.z = -0.05;
      cardGroup.add(frameBack);

      const planeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.3,
        metalness: 0.05,
      });

      const directVideo =
        reel.videoUrl &&
        (reel.videoUrl.startsWith('/uploads/') ||
          /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i.test(reel.videoUrl) ||
          reel.videoUrl.startsWith('data:video/'))
          ? reel.videoUrl
          : '';

      // Load cover image immediately so the screen is never blank while video buffers
      if (reel.posterUrl) {
        loader.load(reel.posterUrl, (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          createdTextures.push(tex);
          if (!planeMat.map) {
            planeMat.map = tex;
            planeMat.needsUpdate = true;
          }
        });
      }

      // If this reel has an uploaded MP4/WebM video, stream it LIVE (muted & looping) on the 3D screen!
      if (directVideo) {
        const videoEl = document.createElement('video');
        videoEl.src = directVideo;
        videoEl.crossOrigin = 'anonymous';
        videoEl.muted = true;
        videoEl.loop = true;
        videoEl.playsInline = true;
        videoEl.preload = 'auto';
        createdVideos.push(videoEl);

        const activateVideoTexture = () => {
          const videoTex = new THREE.VideoTexture(videoEl);
          videoTex.colorSpace = THREE.SRGBColorSpace;
          videoTex.minFilter = THREE.LinearFilter;
          videoTex.magFilter = THREE.LinearFilter;
          createdTextures.push(videoTex);
          planeMat.map = videoTex;
          planeMat.needsUpdate = true;
        };

        videoEl.addEventListener('loadeddata', activateVideoTexture, { once: true });
        videoEl.play().catch(() => {});
      }

      const screenPlane = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), planeMat);
      screenPlane.position.z = 0.005;
      cardGroup.add(screenPlane);

      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xe82a1e,
        transparent: true,
        opacity: 0.16,
      });
      const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(screenW * 1.15, 0.95), glowMat);
      floorGlow.rotation.x = -Math.PI / 2;
      floorGlow.position.set(0, -2.42, 0.35);
      cardGroup.add(floorGlow);

      const borderMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.3,
      });
      const border = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(screenW + 0.06, screenH + 0.06)),
        borderMat
      );
      border.position.z = 0.015;
      cardGroup.add(border);

      stageGroup.add(cardGroup);
      screenMeshes.push({ group: cardGroup, borderMat, glowMat, baseAngle: angle });
    }

    // Warm studio light motes
    const dustCount = 130;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 18;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: 0xffe4c4,
        size: 0.036,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scene.add(dust);

    const moodColors = [
      new THREE.Color(0xffaa52),
      new THREE.Color(0xff4233),
      new THREE.Color(0xff9b42),
      new THREE.Color(0x6499ff),
    ];

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: MouseEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('mousemove', onPointerMove, { passive: true });

    const onResize = () => {
      const sz = getSize();
      camera.aspect = sz.w / sz.h;
      camera.updateProjectionMatrix();
      renderer.setSize(sz.w, sz.h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let currentFocusAngle = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      const t = clock.getElapsedTime();
      const idx = Math.min(count - 1, Math.max(0, activeIndexRef.current));
      const sz = getSize();
      const baseCamZ = sz.w < 640 ? 9.4 : sz.w < 1024 ? 7.9 : 6.75;

      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      const targetAngle = -screenMeshes[idx].baseAngle;
      currentFocusAngle += (targetAngle - currentFocusAngle) * 0.065;
      stageGroup.rotation.y = currentFocusAngle * 0.65 + pointer.x * 0.08;
      stageGroup.position.x = -Math.sin(screenMeshes[idx].baseAngle) * 1.45;

      screenMeshes.forEach((item, i) => {
        const isFocused = i === idx;
        const targetY = (isFocused ? 0.24 : 0.05) + Math.sin(t * 0.9 + i * 1.3) * 0.06;
        const targetScale = isFocused ? 1.07 : 0.92;
        item.group.position.y += (targetY - item.group.position.y) * 0.08;
        const s = item.group.scale.x + (targetScale - item.group.scale.x) * 0.08;
        item.group.scale.setScalar(s);

        item.borderMat.color.setHex(isFocused ? 0xff4636 : 0xffffff);
        item.borderMat.opacity += ((isFocused ? 0.9 : 0.25) - item.borderMat.opacity) * 0.08;
        item.glowMat.opacity += ((isFocused ? 0.36 : 0.08) - item.glowMat.opacity) * 0.08;
      });

      const targetColor = moodColors[idx % moodColors.length];
      spotKey.color.lerp(targetColor, 0.05);

      camera.position.x += (pointer.x * 0.45 - camera.position.x) * 0.05;
      camera.position.y += (0.22 + pointer.y * 0.22 - camera.position.y) * 0.05;
      camera.position.z += (baseCamZ - camera.position.z) * 0.05;
      camera.lookAt(0, 0.05, -0.5);

      dust.rotation.y = t * 0.018;
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onPointerMove);
      window.removeEventListener('resize', onResize);
      createdVideos.forEach((v) => {
        v.pause();
        v.removeAttribute('src');
        v.load();
      });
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
