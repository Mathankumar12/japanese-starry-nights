import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createGardenFence,
  createJapaneseHouse,
  createPondAndBridge,
  createStoneLantern,
} from '../scene/architecture';
import {
  createFallingLeaves,
  createInstancedGrass,
  createRoseGarden,
  createTree,
  createWildlife,
} from '../scene/flora';
import { createCountrysidePeople } from '../scene/people';
import { createSkyDome, createTerrainAndMountains, getTerrainHeight } from '../scene/terrain';
import { HoverInfo, InteractiveMeta } from '../scene/types';

interface Garden3DSceneProps {
  started: boolean;
  replayKey: number;
  onHoverChange: (info: HoverInfo | null) => void;
}

export function Garden3DScene({ started, replayKey, onHoverChange }: Garden3DSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const startedRef = useRef(started);
  const bloomStartRef = useRef(performance.now());
  const onHoverRef = useRef(onHoverChange);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  useEffect(() => {
    bloomStartRef.current = performance.now();
  }, [replayKey]);

  useEffect(() => {
    onHoverRef.current = onHoverChange;
  }, [onHoverChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // 1. Renderer
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      container.innerHTML =
        '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#3a2920;font-family:sans-serif;padding:2rem;text-align:center;">3D WebGL is disabled or unavailable in this browser. Please enable hardware acceleration / WebGL to view the 3D garden.</div>';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    // 2. Scene & Atmospheric Fog
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#edd1ad', 0.014);

    // 3. Camera
    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / container.clientHeight,
      0.2,
      220
    );
    camera.position.set(0, 6.4, 22.5);

    // 4. Sky Dome & Environment Reflections
    const sky = createSkyDome();
    scene.add(sky.mesh);

    let envRT: THREE.WebGLRenderTarget | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      envScene.add(sky.mesh.clone());
      envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    } catch {
      // Fallback safely without PMREM reflections if unsupported
    }

    // 5. Golden Autumn Lighting
    const hemiLight = new THREE.HemisphereLight('#fff2da', '#5b6c40', 0.88);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#ffddb0', 2.25);
    sunLight.position.set(18, 16, -24);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -22;
    sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 18;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    // Subtle warm fill from foreground right
    const fillLight = new THREE.DirectionalLight('#ffd7a8', 0.45);
    fillLight.position.set(-12, 8, 16);
    scene.add(fillLight);

    // 6. Terrain, Mt. Fuji & Clouds
    const { terrain, mtFuji, clouds } = createTerrainAndMountains();
    scene.add(terrain, mtFuji);
    clouds.forEach((c) => scene.add(c));

    // 7. Houses, Pond, Bridge, Lantern & Fence
    const house1 = createJapaneseHouse(-6.0, -10.5, 0.22, 0.95, {
      id: 'house-1',
      title: 'Cedar Country House',
      activity: 'Warm shoji lanterns glowing inside while autumn tea steeps.',
      condition: 'Cozy & tranquil • Smoke-free crisp air',
      tag: 'Architecture',
    });
    const house2 = createJapaneseHouse(8.8, -11.4, -0.28, 0.9, {
      id: 'house-2',
      title: 'Hillside Minka Cottage',
      activity: 'Tucked quietly against the golden autumn hills.',
      condition: 'Warm indoor glow • Peaceful afternoon',
      tag: 'Architecture',
    });
    scene.add(house1, house2);

    const pond = createPondAndBridge();
    scene.add(pond.group);

    const lantern = createStoneLantern(-3.0, 2.2);
    scene.add(lantern);

    const fence = createGardenFence();
    scene.add(fence);

    // 8. Trees (Maple & Cherry Blossom)
    const trees = [
      createTree(-7.8, 1.8, 'maple', 1.15, {
        id: 'maple-left',
        title: 'Crimson Momiji Maple',
        activity: 'Swaying gently in the breeze, shedding red and gold leaves.',
        condition: 'Peak autumn foliage • Gentle 6 km/h breeze',
        tag: 'Nature',
      }),
      createTree(10.0, 1.1, 'sakura', 1.08, {
        id: 'sakura-right',
        title: 'Autumn Cherry Blossom (Fuyuzakura)',
        activity: 'Delicate blush-pink petals drifting across the sunlit meadow.',
        condition: 'Rare autumn bloom • Soft petal shower',
        tag: 'Nature',
      }),
      createTree(4.6, -6.4, 'goldMaple', 0.92, {
        id: 'maple-gold',
        title: 'Golden Amber Maple',
        activity: 'Catching golden rays beside the village lane.',
        condition: 'Warm sunlit canopy • Leaves rustling softly',
        tag: 'Nature',
      }),
      createTree(-12.2, -5.2, 'maple', 0.88, {
        id: 'maple-back',
        title: 'Hillside Maple Grove',
        activity: 'Framing the western meadow in warm scarlet tones.',
        condition: 'Rich autumn color',
        tag: 'Nature',
      }),
    ];
    trees.forEach((t) => scene.add(t.group));

    // 9. Blooming Roses & Instanced Swaying Grass
    const roseGarden = createRoseGarden();
    scene.add(roseGarden.group);

    const grass = createInstancedGrass();
    scene.add(grass.mesh);

    // 10. Falling Leaves, Wildlife & People
    const fallingLeaves = createFallingLeaves();
    scene.add(fallingLeaves.mesh);

    const wildlife = createWildlife();
    scene.add(wildlife.group);

    const people = createCountrysidePeople();
    scene.add(people.group);

    // 11. Interactive Hover Ring on Ground
    const ringGeo = new THREE.RingGeometry(0.65, 0.82, 36);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#ffe69a',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hoverRing = new THREE.Mesh(ringGeo, ringMat);
    scene.add(hoverRing);

    // Collect interactive objects for raycasting
    const interactiveRoots: THREE.Object3D[] = [
      house1,
      house2,
      pond.group,
      lantern,
      roseGarden.group,
      people.group,
      wildlife.group,
      mtFuji,
      ...trees.map((t) => t.group),
    ];

    // Pointer, drag-orbit, zoom & raycaster state
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(-99, -99);
    const pointerScreen = { x: 0, y: 0 };
    let isPointerInside = false;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let orbitYawTarget = 0;
    let orbitYaw = 0;
    let orbitPitchTarget = 0;
    let orbitPitch = 0;
    let zoomTarget = 0;
    let zoomCurrent = 0;
    let lastHoveredId: string | null = null;
    let lastTooltipX = -999;
    let lastTooltipY = -999;
    let hoverPoint = new THREE.Vector3();

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerScreen.x = e.clientX;
      pointerScreen.y = e.clientY;
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      isPointerInside = true;

      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        orbitYawTarget = Math.max(-0.48, Math.min(0.48, orbitYawTarget - dx * 0.0022));
        orbitPitchTarget = Math.max(-0.18, Math.min(0.22, orbitPitchTarget + dy * 0.0016));
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!startedRef.current) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = isDragging && Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) < 6;
      isDragging = false;
      if (!wasClick || !startedRef.current) return;

      // Trigger living reaction when clicking an interactive 3D object
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(interactiveRoots, true);
      if (hits.length > 0) {
        const hit = hits[0];
        const meta = hit.object.userData.interactive as InteractiveMeta | undefined;
        if (meta?.id.includes('maple') || meta?.id.includes('sakura')) {
          fallingLeaves.burstFrom(hit.point.x, hit.point.y + 1.2, hit.point.z);
        } else if (meta?.id === 'pond' || meta?.id === 'bridge') {
          pond.spawnRipple(hit.point.x, hit.point.z);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!startedRef.current) return;
      zoomTarget = Math.max(-4.5, Math.min(4.5, zoomTarget + e.deltaY * 0.004));
    };

    const onPointerLeave = () => {
      isPointerInside = false;
      isDragging = false;
      lastHoveredId = null;
      onHoverRef.current(null);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // 12. Animation Loop
    let animId = 0;
    let lastTime = performance.now();
    const lookTarget = new THREE.Vector3(0, 1.8, -4);
    const camGoal = new THREE.Vector3();

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;
      const bloomElapsed = (now - bloomStartRef.current) / 1000;

      // Update shaders & water
      sky.uniforms.uTime.value = timeSec;
      grass.uniforms.uTime.value = timeSec;
      pond.waterNormal.offset.x += dt * 0.025;
      pond.waterNormal.offset.y += dt * 0.018;

      // Pond expanding ripples
      for (const rp of pond.ripples) {
        rp.userData.age += dt;
        if (rp.userData.age > rp.userData.maxAge) {
          rp.userData.age = 0;
          rp.position.x = 2.2 + (Math.random() - 0.5) * 5.0;
          rp.position.z = 3.5 + (Math.random() - 0.5) * 2.8;
        }
        const p = rp.userData.age / rp.userData.maxAge;
        const s = 1 + p * 5.2;
        rp.scale.set(s, 1, s * 0.72);
        (rp.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.45;
      }

      // Drifting 3D clouds
      for (const c of clouds) {
        c.position.x += dt * 0.45;
        if (c.position.x > 46) c.position.x = -46;
      }

      // Swaying tree canopies
      for (const t of trees) {
        t.canopy.rotation.z = Math.sin(timeSec * 0.9 + t.phase) * 0.04;
        t.canopy.rotation.x = Math.cos(timeSec * 0.7 + t.phase) * 0.025;
      }

      // Rose blooming & gentle sway
      for (const r of roseGarden.roses) {
        const localT = Math.max(0, Math.min(1, (bloomElapsed - r.delay) / 2.6));
        const eased = 1 - Math.pow(1 - localT, 3);
        const headScale = 0.22 + 0.78 * eased;
        r.head.scale.setScalar(headScale);
        r.group.rotation.z = Math.sin(timeSec * 1.4 + r.delay) * 0.045;

        const openAngle = 0.15 + 0.62 * eased;
        for (const petal of r.outerPetals) {
          petal.rotation.x = openAngle;
        }
        for (const petal of r.innerPetals) {
          petal.rotation.x = 0.08 + 0.32 * eased;
        }
      }

      // Falling leaves, wildlife & countryside people
      fallingLeaves.update(dt, timeSec);
      wildlife.update(dt, timeSec);
      people.update(dt, timeSec);

      // Smooth camera parallax + intro-to-garden glide
      orbitYaw += (orbitYawTarget - orbitYaw) * 0.06;
      orbitPitch += (orbitPitchTarget - orbitPitch) * 0.06;
      zoomCurrent += (zoomTarget - zoomCurrent) * 0.08;

      const cursorParallaxX = isPointerInside ? pointerNDC.x * 1.45 : 0;
      const cursorParallaxY = isPointerInside ? pointerNDC.y * 0.55 : 0;

      const baseDist = (startedRef.current ? 16.5 : 22.0) + zoomCurrent;
      const baseHeight = (startedRef.current ? 4.4 : 6.4) + orbitPitch * 6;
      const angle = orbitYaw + cursorParallaxX * 0.08;

      camGoal.set(
        Math.sin(angle) * baseDist + cursorParallaxX * 0.6,
        baseHeight - cursorParallaxY * 0.4,
        Math.cos(angle) * baseDist
      );
      camera.position.lerp(camGoal, 0.06);

      lookTarget.set(cursorParallaxX * 0.8, 1.55 + cursorParallaxY * 0.35, -3.5);
      camera.lookAt(lookTarget);

      // Raycast interactive objects when active
      if (startedRef.current && isPointerInside && !isDragging) {
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(interactiveRoots, true);
        const hitWithMeta = hits.find((h) => h.object.userData.interactive);

        if (hitWithMeta) {
          const meta = hitWithMeta.object.userData.interactive as InteractiveMeta;
          hoverPoint.copy(hitWithMeta.point);
          const groundY = Math.max(getTerrainHeight(hoverPoint.x, hoverPoint.z), -0.32) + 0.06;
          hoverRing.position.set(hoverPoint.x, groundY, hoverPoint.z);
          const pulse = 1 + 0.14 * Math.sin(timeSec * 4.5);
          hoverRing.scale.setScalar(pulse);
          ringMat.opacity = 0.72;
          dom.style.cursor = 'pointer';

          const movedEnough =
            Math.abs(pointerScreen.x - lastTooltipX) > 4 ||
            Math.abs(pointerScreen.y - lastTooltipY) > 4;

          if (lastHoveredId !== meta.id || movedEnough) {
            lastHoveredId = meta.id;
            lastTooltipX = pointerScreen.x;
            lastTooltipY = pointerScreen.y;
            onHoverRef.current({
              meta,
              x: pointerScreen.x,
              y: pointerScreen.y,
            });
          }
        } else {
          ringMat.opacity = Math.max(0, ringMat.opacity - dt * 4);
          dom.style.cursor = isDragging ? 'grabbing' : 'grab';
          if (lastHoveredId !== null) {
            lastHoveredId = null;
            onHoverRef.current(null);
          }
        }
      } else {
        ringMat.opacity = Math.max(0, ringMat.opacity - dt * 4);
        dom.style.cursor = startedRef.current ? (isDragging ? 'grabbing' : 'grab') : 'default';
      }

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('pointerleave', onPointerLeave);
      envRT?.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 1,
      }}
    />
  );
}
