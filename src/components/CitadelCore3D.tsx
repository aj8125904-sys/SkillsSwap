import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface CitadelCore3DProps {
  exploded: boolean;
  theme: 'dark' | 'light';
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
    return /swiftshader|llvmpipe|software|mesa offscreen/.test(renderer);
  } catch {
    return false;
  }
}

export function CitadelCore3D({ exploded, theme }: CitadelCore3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const explodedRef = useRef(exploded);
  const themeRef = useRef(theme);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareGl(gl);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = false;

    const width = container.clientWidth || 420;
    const height = container.clientHeight || 300;
    renderer.setSize(width, height);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0.2, 6.85);

    // Environment map for metallic/crystalline reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Balanced lighting
    const hemiLight = new THREE.HemisphereLight(0xaad0ff, 0x0b1f4b, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xf3f1e2, 2.2);
    keyLight.position.set(4.5, 5.5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xb5f062, 1.6);
    rimLight.position.set(-4, -2, 3);
    scene.add(rimLight);

    // Multi-part procedural Citadel Time-Credit Core (7 distinct sub-assemblies)
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const navyAlloyMat = new THREE.MeshStandardMaterial({
      color: 0x1e3f87,
      metalness: 0.72,
      roughness: 0.24,
    });
    const creamCeramicMat = new THREE.MeshStandardMaterial({
      color: 0xf3f1e2,
      metalness: 0.18,
      roughness: 0.32,
    });
    const limeEnergyMat = new THREE.MeshStandardMaterial({
      color: 0xb5f062,
      emissive: 0x5c9418,
      emissiveIntensity: 0.65,
      metalness: 0.35,
      roughness: 0.2,
    });
    const skyGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x5ba4f5,
      metalness: 0.15,
      roughness: 0.14,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });

    const geometries: THREE.BufferGeometry[] = [];
    const track = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };

    // Part 1: Central faceted Time-Credit Crystal Core
    const corePrism = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.66, 0)), limeEnergyMat);
    rootGroup.add(corePrism);

    // Part 2: Upper Citadel Hourglass Crown
    const upperCrown = new THREE.Group();
    const upperCone = new THREE.Mesh(track(new THREE.ConeGeometry(0.85, 0.95, 6)), navyAlloyMat);
    upperCone.rotation.x = Math.PI;
    upperCone.position.y = 0.82;
    const upperCap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 6)),
      creamCeramicMat
    );
    upperCap.position.y = 1.32;
    upperCrown.add(upperCone, upperCap);
    rootGroup.add(upperCrown);

    // Part 3: Lower Citadel Hourglass Base
    const lowerBase = new THREE.Group();
    const lowerCone = new THREE.Mesh(track(new THREE.ConeGeometry(0.85, 0.95, 6)), navyAlloyMat);
    lowerCone.position.y = -0.82;
    const lowerCap = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 6)),
      creamCeramicMat
    );
    lowerCap.position.y = -1.32;
    lowerBase.add(lowerCone, lowerCap);
    rootGroup.add(lowerBase);

    // Part 4: Equatorial Orbital Ring
    const eqRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.55, 0.055, 16, 72)),
      creamCeramicMat
    );
    eqRing.rotation.x = Math.PI / 2.25;
    rootGroup.add(eqRing);

    // Part 5: Tilted Meridian Ring
    const meridianRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.92, 0.04, 16, 72)),
      skyGlassMat
    );
    meridianRing.rotation.set(Math.PI / 3.2, Math.PI / 5, 0);
    rootGroup.add(meridianRing);

    // Part 6: Outer Precision Accent Halo
    const outerHalo = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.26, 0.025, 12, 80)),
      limeEnergyMat
    );
    outerHalo.rotation.set(-Math.PI / 3.6, Math.PI / 7, 0.35);
    rootGroup.add(outerHalo);

    // Part 7: 4 Orbiting Peer-Credit Nodes
    const nodeOrbit = new THREE.Group();
    const nodeGeo = track(new THREE.IcosahedronGeometry(0.16, 0));
    const nodes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const mat = i % 2 === 0 ? limeEnergyMat : skyGlassMat;
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.set(Math.cos(angle) * 1.9, Math.sin(angle * 2) * 0.45, Math.sin(angle) * 1.9);
      nodeOrbit.add(mesh);
      nodes.push(mesh);
    }
    rootGroup.add(nodeOrbit);

    // Pointer parallax state
    let targetRotX = 0.12;
    let targetRotY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetRotY = nx * 0.55;
      targetRotX = 0.12 + ny * 0.32;
    };
    const onPointerLeave = () => {
      targetRotX = 0.12;
      targetRotY = 0;
    };
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(120, Math.floor(entry.contentRect.width));
        const h = Math.max(120, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer?.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let explodeFactor = explodedRef.current ? 1 : 0;

    const afterDraw = (cb: () => void) => {
      if (isSoftwareGl) {
        timerId = window.setTimeout(cb, 80);
      } else {
        rafId = window.requestAnimationFrame(cb);
      }
    };

    const tick = () => {
      if (disposed || !renderer) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      // Adapt material accent slightly for light vs dark theme
      const isLight = themeRef.current === 'light';
      navyAlloyMat.color.setHex(isLight ? 0x0b1f4b : 0x1e3f87);
      creamCeramicMat.color.setHex(isLight ? 0x3b64b3 : 0xf3f1e2);

      // Exponential damping for smooth Explode / Assemble animation
      const goal = explodedRef.current ? 1 : 0;
      explodeFactor = THREE.MathUtils.damp(explodeFactor, goal, 5.5, dt);

      upperCrown.position.y = explodeFactor * 0.65;
      lowerBase.position.y = -explodeFactor * 0.65;
      eqRing.scale.setScalar(1 + explodeFactor * 0.18);
      meridianRing.scale.setScalar(1 + explodeFactor * 0.24);
      outerHalo.scale.setScalar(1 + explodeFactor * 0.28);

      corePrism.rotation.y += dt * 0.9;
      corePrism.rotation.x = Math.sin(t * 1.1) * 0.25;
      corePrism.scale.setScalar(1 + Math.sin(t * 2.2) * 0.04 + explodeFactor * 0.16);

      eqRing.rotation.z += dt * 0.35;
      meridianRing.rotation.y -= dt * 0.42;
      outerHalo.rotation.z -= dt * 0.24;
      nodeOrbit.rotation.y += dt * 0.52;

      nodes.forEach((n, idx) => {
        const angle = (idx / 4) * Math.PI * 2;
        const r = 1.9 + explodeFactor * 0.55;
        n.position.set(
          Math.cos(angle) * r,
          Math.sin(t * 1.6 + idx * 1.4) * (0.35 + explodeFactor * 0.25),
          Math.sin(angle) * r
        );
        n.rotation.x += dt * 1.1;
        n.rotation.y += dt * 0.8;
      });

      rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, targetRotX, 4.5, dt);
      rootGroup.rotation.y = THREE.MathUtils.damp(
        rootGroup.rotation.y,
        targetRotY + Math.sin(t * 0.4) * 0.18,
        4.5,
        dt
      );

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      geometries.forEach((g) => g.dispose());
      navyAlloyMat.dispose();
      creamCeramicMat.dispose();
      limeEnergyMat.dispose();
      skyGlassMat.dispose();
      envTarget.dispose();
      renderer?.dispose();
      if (renderer?.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="citadel-core-3d"
      aria-label="Interactive 3D SkillSwap Time-Credit Emblem"
      className="w-full h-[210px] sm:h-[235px] lg:h-[245px] select-none cursor-grab active:cursor-grabbing"
    />
  );
}
