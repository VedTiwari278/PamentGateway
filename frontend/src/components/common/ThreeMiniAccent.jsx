import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function ThreeMiniAccent({ variant = 'coin', size = 96 }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    camera.position.set(0, 0, 4.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(size, size);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 4, 4);
    scene.add(key);

    const blueLight = new THREE.PointLight(0x2997ff, 10, 14);
    blueLight.position.set(-3, -2, 3);
    scene.add(blueLight);

    const group = new THREE.Group();
    scene.add(group);

    const disposables = { geos: [], mats: [] };

    if (variant === 'shield') {
      const coreGeo = new THREE.OctahedronGeometry(0.95, 0);
      const coreMat = new THREE.MeshPhysicalMaterial({
        color: 0x0071e3,
        metalness: 0.85,
        roughness: 0.18,
        clearcoat: 1.0,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      group.add(core);

      const cageGeo = new THREE.OctahedronGeometry(1.18, 0);
      const cageMat = new THREE.MeshBasicMaterial({
        color: 0x2997ff,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
      });
      const cage = new THREE.Mesh(cageGeo, cageMat);
      group.add(cage);

      disposables.geos.push(coreGeo, cageGeo);
      disposables.mats.push(coreMat, cageMat);
    } else if (variant === 'cube') {
      const boxGeo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
      const boxMat = new THREE.MeshPhysicalMaterial({
        color: 0x1d1d1f,
        metalness: 0.9,
        roughness: 0.15,
        clearcoat: 1.0,
      });
      const box = new THREE.Mesh(boxGeo, boxMat);
      group.add(box);

      const wireGeo = new THREE.BoxGeometry(1.32, 1.32, 1.32);
      const wireMat = new THREE.MeshBasicMaterial({
        color: 0xbf5af2,
        wireframe: true,
        transparent: true,
        opacity: 0.55,
      });
      const wire = new THREE.Mesh(wireGeo, wireMat);
      group.add(wire);

      disposables.geos.push(boxGeo, wireGeo);
      disposables.mats.push(boxMat, wireMat);
    } else {
      // 'coin' variant
      const coinGeo = new THREE.CylinderGeometry(0.88, 0.88, 0.18, 40);
      coinGeo.rotateX(Math.PI / 2);
      const coinMat = new THREE.MeshPhysicalMaterial({
        color: 0xf5c451,
        metalness: 0.95,
        roughness: 0.16,
        clearcoat: 1.0,
      });
      const coin = new THREE.Mesh(coinGeo, coinMat);
      group.add(coin);

      const ringGeo = new THREE.TorusGeometry(1.18, 0.03, 14, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x2997ff,
        transparent: true,
        opacity: 0.75,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      group.add(ring);

      disposables.geos.push(coinGeo, ringGeo);
      disposables.mats.push(coinMat, ringMat);
    }

    let frameId;
    const clock = new THREE.Clock();

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      group.rotation.y = t * 0.9;
      group.rotation.x = Math.sin(t * 0.8) * 0.25;
      group.position.y = Math.sin(t * 1.6) * 0.08;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      disposables.geos.forEach((g) => g.dispose());
      disposables.mats.forEach((m) => m.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant, size]);

  return (
    <div
      ref={containerRef}
      style={{
        width: size,
        height: size,
        flexShrink: 0,
        pointerEvents: 'none',
      }}
      aria-hidden="true"
    />
  );
}
