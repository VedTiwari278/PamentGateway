import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function createCardGeometry(w, h, r, depth) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 6,
    steps: 1,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  geo.center();
  return geo;
}

function createCardFaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 1024, 640);
  grad.addColorStop(0, '#25252A');
  grad.addColorStop(0.5, '#131316');
  grad.addColorStop(1, '#1A2130');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 640);

  const sheen = ctx.createRadialGradient(800, 120, 20, 800, 120, 560);
  sheen.addColorStop(0, 'rgba(41, 151, 255, 0.28)');
  sheen.addColorStop(0.5, 'rgba(94, 92, 230, 0.12)');
  sheen.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 1024, 640);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 46px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
  ctx.fillText('FluxPay', 72, 110);

  ctx.fillStyle = '#2997FF';
  ctx.font = '600 20px -apple-system, BlinkMacSystemFont, Inter, sans-serif';
  ctx.fillText('TITANIUM GATEWAY', 74, 146);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.arc(900, 110, i * 16, -Math.PI / 4, Math.PI / 4);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.font = '500 42px "SF Mono", Menlo, monospace';
  ctx.fillText('••••   ••••   ••••   4242', 74, 430);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.font = '600 18px -apple-system, Inter, sans-serif';
  ctx.fillText('MERCHANT VAULT', 74, 525);
  ctx.fillText('POWERED BY RAZORPAY', 700, 525);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 26px -apple-system, Inter, sans-serif';
  ctx.fillText('AES-256 ENCRYPTED', 74, 562);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function createCardBackTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#161619';
  ctx.fillRect(0, 0, 1024, 640);

  // Magnetic Stripe
  ctx.fillStyle = '#070708';
  ctx.fillRect(0, 76, 1024, 100);

  // Signature + CVV strip
  ctx.fillStyle = '#E5E5EA';
  ctx.fillRect(72, 235, 680, 76);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(772, 235, 160, 76);
  ctx.fillStyle = '#1D1D1F';
  ctx.font = '700 30px "SF Mono", Menlo, monospace';
  ctx.fillText('•••', 822, 284);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.font = '500 22px -apple-system, Inter, sans-serif';
  ctx.fillText('Multi-Tenant Payment Infrastructure • fluxpay.dev', 72, 540);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function createGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  grad.addColorStop(0, 'rgba(41, 151, 255, 0.65)');
  grad.addColorStop(0.45, 'rgba(94, 92, 230, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export default function ThreeVaultScene({ height = 420 }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, 7.0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.9));

    const sweepLight = new THREE.PointLight(0xffffff, 22, 22);
    sweepLight.position.set(3, 3, 4);
    scene.add(sweepLight);

    const blueRim = new THREE.PointLight(0x0071e3, 15, 22);
    blueRim.position.set(-4, -2, 3);
    scene.add(blueRim);

    const purpleRim = new THREE.PointLight(0xbf5af2, 12, 22);
    purpleRim.position.set(4, 2, -2);
    scene.add(purpleRim);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // Volumetric Halo Backdrop
    const glowTex = createGlowTexture();
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.scale.set(8.2, 5.6, 1);
    glowSprite.position.z = -1.4;
    stageGroup.add(glowSprite);

    // Luxury 3D Titanium Card (Front + Back + EMV Chip)
    const cardGroup = new THREE.Group();
    stageGroup.add(cardGroup);

    const cardGeo = createCardGeometry(3.5, 2.18, 0.22, 0.06);
    const cardMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a1a1d,
      metalness: 0.92,
      roughness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const cardBody = new THREE.Mesh(cardGeo, cardMat);
    cardGroup.add(cardBody);

    const faceTex = createCardFaceTexture();
    const faceGeo = new THREE.PlaneGeometry(3.32, 2.02);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      metalness: 0.35,
      roughness: 0.25,
      transparent: true,
    });
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    faceMesh.position.z = 0.062;
    cardGroup.add(faceMesh);

    const backTex = createCardBackTexture();
    const backMat = new THREE.MeshStandardMaterial({
      map: backTex,
      metalness: 0.35,
      roughness: 0.25,
      transparent: true,
    });
    const backMesh = new THREE.Mesh(faceGeo, backMat);
    backMesh.position.z = -0.062;
    backMesh.rotation.y = Math.PI;
    cardGroup.add(backMesh);

    const chipGeo = new THREE.BoxGeometry(0.42, 0.31, 0.04);
    const chipMat = new THREE.MeshStandardMaterial({
      color: 0xf5c451,
      metalness: 0.96,
      roughness: 0.14,
    });
    const chipMesh = new THREE.Mesh(chipGeo, chipMat);
    chipMesh.position.set(-0.98, 0.08, 0.065);
    cardGroup.add(chipMesh);

    // Pulsing NFC Payment Wave Rings radiating outward
    const pulseRings = [0, 1, 2].map((idx) => {
      const rGeo = new THREE.RingGeometry(1.8, 1.84, 64);
      const rMat = new THREE.MeshBasicMaterial({
        color: idx % 2 === 0 ? 0x2997ff : 0xbf5af2,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      rMesh.position.z = -0.35;
      stageGroup.add(rMesh);
      return { mesh: rMesh, geo: rGeo, mat: rMat, offset: idx * 0.33 };
    });

    // Dual Gyroscope Orbit Rings + Glowing Satellite Nodes
    const haloGeo = new THREE.TorusGeometry(2.55, 0.015, 16, 128);
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x2997ff,
      transparent: true,
      opacity: 0.65,
    });
    const haloRing = new THREE.Mesh(haloGeo, haloMat);
    stageGroup.add(haloRing);

    const satGeo = new THREE.SphereGeometry(0.075, 16, 16);
    const satMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const sat1 = new THREE.Mesh(satGeo, satMat);
    sat1.position.x = 2.55;
    haloRing.add(sat1);

    const halo2Geo = new THREE.TorusGeometry(2.95, 0.012, 16, 128);
    const halo2Mat = new THREE.MeshBasicMaterial({
      color: 0xbf5af2,
      transparent: true,
      opacity: 0.45,
    });
    const haloRing2 = new THREE.Mesh(halo2Geo, halo2Mat);
    stageGroup.add(haloRing2);

    const sat2 = new THREE.Mesh(satGeo, satMat);
    sat2.position.y = 2.95;
    haloRing2.add(sat2);

    // Spiral Galaxy Particle Vortex
    const pCount = 320;
    const pPos = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const c1 = new THREE.Color(0x2997ff);
    const c2 = new THREE.Color(0xbf5af2);
    const tmp = new THREE.Color();

    for (let i = 0; i < pCount; i++) {
      const angle = (i / pCount) * Math.PI * 6;
      const radius = 2.2 + (i / pCount) * 2.2;
      pPos[i * 3] = Math.cos(angle) * radius;
      pPos[i * 3 + 1] = Math.sin(angle) * radius * 0.55;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 1.6;

      tmp.lerpColors(c1, c2, i / pCount);
      pCol[i * 3] = tmp.r;
      pCol[i * 3 + 1] = tmp.g;
      pCol[i * 3 + 2] = tmp.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    const pMat = new THREE.PointsMaterial({
      vertexColors: true,
      size: 0.048,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const vortex = new THREE.Points(pGeo, pMat);
    stageGroup.add(vortex);

    // Interactive Drag-to-Rotate + Hover Parallax
    let isDragging = false;
    let prevPointer = { x: 0, y: 0 };
    const dragOffset = { x: 0, y: 0 };
    const targetMouse = { x: 0, y: 0 };

    const onPointerDown = (e) => {
      isDragging = true;
      prevPointer = { x: e.clientX, y: e.clientY };
      container.style.cursor = 'grabbing';
    };
    const onPointerUp = () => {
      isDragging = false;
      container.style.cursor = 'grab';
    };
    const onPointerMove = (e) => {
      if (isDragging) {
        dragOffset.y += (e.clientX - prevPointer.x) * 0.01;
        dragOffset.x += (e.clientY - prevPointer.y) * 0.01;
        prevPointer = { x: e.clientX, y: e.clientY };
      } else {
        const rect = container.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
        targetMouse.x = nx * 0.35;
        targetMouse.y = ny * 0.25;
      }
    };

    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);

    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth || 800;
      camera.aspect = newWidth / height;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, height);
    };
    window.addEventListener('resize', handleResize);

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      cardGroup.rotation.y = Math.sin(t * 0.6) * 0.32 + dragOffset.y;
      cardGroup.rotation.x = Math.cos(t * 0.45) * 0.1 + dragOffset.x;
      cardGroup.position.y = Math.sin(t * 1.1) * 0.08;

      sweepLight.position.x = Math.sin(t * 0.9) * 5;
      sweepLight.position.y = Math.cos(t * 0.7) * 3;

      // Radiating NFC pulse rings
      for (const pr of pulseRings) {
        const progress = (t * 0.45 + pr.offset) % 1;
        const scale = 0.8 + progress * 1.1;
        pr.mesh.scale.set(scale, scale * 0.68, 1);
        pr.mat.opacity = (1 - progress) * 0.45;
      }

      haloRing.rotation.x = Math.sin(t * 0.35) * 0.45;
      haloRing.rotation.y = t * 0.4;
      haloRing2.rotation.x = -Math.cos(t * 0.3) * 0.4;
      haloRing2.rotation.y = -t * 0.32;

      vortex.rotation.z = t * 0.16;
      vortex.rotation.x = Math.sin(t * 0.25) * 0.2;

      stageGroup.rotation.y += (targetMouse.x - stageGroup.rotation.y) * 0.05;
      stageGroup.rotation.x += (targetMouse.y - stageGroup.rotation.x) * 0.05;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', handleResize);
      [cardGeo, faceGeo, chipGeo, haloGeo, halo2Geo, satGeo, pGeo].forEach((g) => g.dispose());
      pulseRings.forEach((pr) => {
        pr.geo.dispose();
        pr.mat.dispose();
      });
      [cardMat, faceMat, backMat, chipMat, haloMat, halo2Mat, satMat, pMat, glowMat].forEach((m) =>
        m.dispose()
      );
      faceTex.dispose();
      backTex.dispose();
      glowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [height]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: `${height}px`,
        position: 'relative',
        overflow: 'hidden',
        cursor: 'grab',
      }}
      title="Drag to rotate 3D PayVault Card"
      aria-label="Interactive 3D PayVault Titanium Card"
    />
  );
}
