import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreeAmbientBackground() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.set(0, 2.5, 9.0);
    camera.lookAt(0, -0.3, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Waving 3D Mat (Aurora Silk Wave Mesh + Luminous Crest Points)
    const segX = 90;
    const segY = 45;
    const waveGeo = new THREE.PlaneGeometry(28, 15, segX, segY);
    waveGeo.rotateX(-Math.PI / 2.3);

    const posAttr = waveGeo.attributes.position;
    const count = posAttr.count;
    const basePositions = new Float32Array(posAttr.array.length);
    basePositions.set(posAttr.array);

    const colors = new Float32Array(count * 3);
    waveGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const cLow = new THREE.Color(0x0071e3);
    const cMid = new THREE.Color(0x2997ff);
    const cHigh = new THREE.Color(0xbf5af2);

    const waveMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.y = -1.3;
    scene.add(waveMesh);

    const pointsMat = new THREE.PointsMaterial({
      vertexColors: true,
      size: 0.055,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wavePoints = new THREE.Points(waveGeo, pointsMat);
    wavePoints.position.y = -1.3;
    scene.add(wavePoints);

    const mouse = { x: 0, y: 0 };
    const onMouseMove = (e) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 0.9;
      mouse.y = -(e.clientY / window.innerHeight - 0.5) * 0.45;
    };
    window.addEventListener('mousemove', onMouseMove);

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    let frameId;
    const clock = new THREE.Clock();
    const tempColor = new THREE.Color();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      const arr = posAttr.array;
      const colAttr = waveGeo.attributes.color;
      const colArr = colAttr.array;

      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        const bx = basePositions[idx];
        const bz = basePositions[idx + 2];

        const h =
          Math.sin(bx * 0.35 + t * 0.42) * 0.24 +
          Math.cos(bz * 0.45 + t * 0.32) * 0.18 +
          Math.sin((bx + bz) * 0.2 - t * 0.25) * 0.12;

        arr[idx + 1] = basePositions[idx + 1] + h;

        const norm = Math.max(0, Math.min(1, (h + 0.54) / 1.08));
        if (norm < 0.5) {
          tempColor.lerpColors(cLow, cMid, norm * 2);
        } else {
          tempColor.lerpColors(cMid, cHigh, (norm - 0.5) * 2);
        }
        colArr[idx] = tempColor.r;
        colArr[idx + 1] = tempColor.g;
        colArr[idx + 2] = tempColor.b;
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      camera.position.x += (mouse.x - camera.position.x) * 0.03;
      camera.position.y += (2.5 + mouse.y - camera.position.y) * 0.03;
      camera.lookAt(0, -0.4, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      waveGeo.dispose();
      waveMat.dispose();
      pointsMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
      aria-hidden="true"
    />
  );
}
