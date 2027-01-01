"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type LatticeVerdictState = "SAFE" | "CAUTION" | "DANGER";

interface LatticeHero3DProps {
  verdict: LatticeVerdictState;
  className?: string;
}

const STATE_META: Record<
  LatticeVerdictState,
  {
    accentHex: string;
    label: string;
    ringStatus: string;
    coreMode: string;
    gasNote: string;
  }
> = {
  SAFE: {
    accentHex: "#C8FF3D",
    label: "FAST PATH • ECDSA",
    ringStatus: "ECDSA 65 B ACTIVE",
    coreMode: "CORE OPEN",
    gasNote: "INSTANT PASS",
  },
  CAUTION: {
    accentHex: "#FFB020",
    label: "GUARDIAN ALIGNING",
    ringStatus: "ML-DSA-65 1,952 B ARMED",
    coreMode: "LATTICE EXPANDED",
    gasNote: "0x786c...0100",
  },
  DANGER: {
    accentHex: "#FF3B5C",
    label: "GUARDIAN LOCK ENGAGED",
    ringStatus: "ML-DSA-65 LOCKED ON",
    coreMode: "DRAINER NEUTRALIZED",
    gasNote: "~9,006 GAS VERIFY",
  },
};

function LatticeFallbackSVG({ verdict }: { verdict: LatticeVerdictState }) {
  const meta = STATE_META[verdict];
  const coreColor = verdict === "SAFE" ? "#C8FF3D" : verdict === "CAUTION" ? "#FFB020" : "#FF3B5C";

  return (
    <div className="relative flex h-full w-full items-center justify-center p-6">
      <svg
        viewBox="0 0 360 360"
        className="h-full max-h-[340px] w-full max-w-[340px]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`Quonx 3D Module-Lattice Core — ${verdict}`}
      >
        <defs>
          <linearGradient id="fb-volt" x1="40" y1="40" x2="320" y2="320" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C8FF3D" />
            <stop offset="100%" stopColor="#7CE81E" />
          </linearGradient>
          <linearGradient id="fb-core" x1="120" y1="120" x2="240" y2="240" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={coreColor} />
            <stop offset="100%" stopColor="#C8FF3D" />
          </linearGradient>
        </defs>
        {/* Alabaster ECDSA Fast-Path Ring */}
        <ellipse
          cx="180"
          cy="180"
          rx="144"
          ry="62"
          transform="rotate(-22 180 180)"
          stroke="#F4F5F0"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        {/* Segmented Phosphor Lime ML-DSA-65 Guardian Ring */}
        <ellipse
          cx="180"
          cy="180"
          rx="154"
          ry="74"
          transform={verdict === "DANGER" ? "rotate(4 180 180)" : "rotate(26 180 180)"}
          stroke="url(#fb-volt)"
          strokeWidth={verdict === "DANGER" ? "3" : "2.2"}
          strokeDasharray="16 8"
        />
        {/* 3x3x3 Isometric Module-Lattice Cube Struts */}
        <g stroke={coreColor} strokeOpacity="0.45" strokeWidth="1.4">
          <polygon points="180,68 272,122 272,238 180,292 88,238 88,122" fill="#0E1014" fillOpacity="0.55" />
          <line x1="180" y1="68" x2="180" y2="292" />
          <line x1="88" y1="122" x2="272" y2="238" />
          <line x1="272" y1="122" x2="88" y2="238" />
          <line x1="134" y1="95" x2="226" y2="265" />
          <line x1="226" y1="95" x2="134" y2="265" />
          <line x1="88" y1="180" x2="272" y2="180" />
        </g>
        {/* Lattice Vertices */}
        {[
          [180, 68],
          [272, 122],
          [272, 238],
          [180, 292],
          [88, 238],
          [88, 122],
          [134, 151],
          [226, 151],
          [134, 209],
          [226, 209],
          [180, 124],
          [180, 236],
        ].map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r={idx < 6 ? 4.5 : 3.2}
            fill={idx % 2 === 0 ? "#F4F5F0" : coreColor}
          />
        ))}
        {/* Inner Octahedral Vault Core */}
        <polygon
          points="180,140 214,180 180,220 146,180"
          fill="#07080A"
          stroke="url(#fb-core)"
          strokeWidth="2.4"
        />
        <circle cx="180" cy="180" r="10" fill={meta.accentHex} />
      </svg>
    </div>
  );
}

export function LatticeHero3D({ verdict, className = "" }: LatticeHero3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const verdictRef = useRef<LatticeVerdictState>(verdict);
  const [fallbackMode, setFallbackMode] = useState(false);

  verdictRef.current = verdict;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      setFallbackMode(true);
      return;
    }

    // Probe WebGL availability cleanly before constructing Three renderer
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!gl) {
      setFallbackMode(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallbackMode(true);
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0.15, 7.6);

    // Lighting — crisp machined hardware rim lighting
    const ambientLight = new THREE.AmbientLight(0xf4f5f0, 0.55);
    scene.add(ambientLight);

    const keyLight = new THREE.PointLight(0xc8ff3d, 2.4, 24);
    keyLight.position.set(4.5, 4.2, 5.0);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xf4f5f0, 1.4, 20);
    rimLight.position.set(-4.8, -2.5, 3.8);
    scene.add(rimLight);

    const corePointLight = new THREE.PointLight(0xc8ff3d, 2.2, 8);
    corePointLight.position.set(0, 0, 0);
    scene.add(corePointLight);

    // Root Rig for Pointer Parallax
    const rig = new THREE.Group();
    scene.add(rig);

    // 1. 3x3x3 Module-Lattice Matrix (27 crystalline vertices + metallic wireframe struts)
    const latticeGroup = new THREE.Group();
    rig.add(latticeGroup);

    const baseCoords: THREE.Vector3[] = [];
    const spacing = 0.94;
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          baseCoords.push(new THREE.Vector3(x * spacing, y * spacing, z * spacing));
        }
      }
    }

    const vertexGeo = new THREE.OctahedronGeometry(0.068, 0);
    const vertexMatOuter = new THREE.MeshStandardMaterial({
      color: 0xc8ff3d,
      emissive: 0xc8ff3d,
      emissiveIntensity: 0.55,
      metalness: 0.45,
      roughness: 0.22,
    });
    const vertexMatAlabaster = new THREE.MeshStandardMaterial({
      color: 0xf4f5f0,
      emissive: 0xf4f5f0,
      emissiveIntensity: 0.28,
      metalness: 0.65,
      roughness: 0.2,
    });

    const vertexMeshes: THREE.Mesh[] = [];
    baseCoords.forEach((pos, index) => {
      const isCenter = pos.lengthSq() < 0.001;
      if (isCenter) return; // Center is occupied by the Octahedral Vault Core
      const useAccent = index % 2 === 0;
      const mesh = new THREE.Mesh(vertexGeo, useAccent ? vertexMatOuter : vertexMatAlabaster);
      mesh.position.copy(pos);
      latticeGroup.add(mesh);
      vertexMeshes.push(mesh);
    });

    // Build orthogonal + diagonal crystal struts for the 3x3x3 lattice
    const strutPositions: number[] = [];
    const strutPairs: Array<[THREE.Vector3, THREE.Vector3]> = [];
    for (let i = 0; i < baseCoords.length; i++) {
      for (let j = i + 1; j < baseCoords.length; j++) {
        const dist = baseCoords[i].distanceTo(baseCoords[j]);
        if (Math.abs(dist - spacing) < 0.05) {
          strutPairs.push([baseCoords[i], baseCoords[j]]);
          strutPositions.push(
            baseCoords[i].x,
            baseCoords[i].y,
            baseCoords[i].z,
            baseCoords[j].x,
            baseCoords[j].y,
            baseCoords[j].z
          );
        }
      }
    }

    const strutGeo = new THREE.BufferGeometry();
    strutGeo.setAttribute("position", new THREE.Float32BufferAttribute(strutPositions, 3));
    const strutMat = new THREE.LineBasicMaterial({
      color: 0xc8ff3d,
      transparent: true,
      opacity: 0.24,
    });
    const latticeStruts = new THREE.LineSegments(strutGeo, strutMat);
    latticeGroup.add(latticeStruts);

    // Subtle outer crystal cube wireframe cage around the 3x3x3 shell
    const shellEdgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.08, 2.08, 2.08));
    const shellEdgesMat = new THREE.LineBasicMaterial({
      color: 0xf4f5f0,
      transparent: true,
      opacity: 0.14,
    });
    const shellCage = new THREE.LineSegments(shellEdgesGeo, shellEdgesMat);
    latticeGroup.add(shellCage);

    // 2. Inner Octahedral Vault Core
    const coreGroup = new THREE.Group();
    rig.add(coreGroup);

    const octGeo = new THREE.OctahedronGeometry(0.56, 0);
    const octMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e1014,
      emissive: 0xc8ff3d,
      emissiveIntensity: 0.32,
      metalness: 0.35,
      roughness: 0.15,
      transmission: 0.25,
      transparent: true,
      opacity: 0.88,
      flatShading: true,
    });
    const octMesh = new THREE.Mesh(octGeo, octMat);
    coreGroup.add(octMesh);

    const octWireGeo = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.62, 0));
    const octWireMat = new THREE.LineBasicMaterial({
      color: 0xc8ff3d,
      transparent: true,
      opacity: 0.9,
    });
    const octWire = new THREE.LineSegments(octWireGeo, octWireMat);
    coreGroup.add(octWire);

    const innerSparkGeo = new THREE.IcosahedronGeometry(0.22, 1);
    const innerSparkMat = new THREE.MeshBasicMaterial({
      color: 0xc8ff3d,
      transparent: true,
      opacity: 0.92,
    });
    const innerSpark = new THREE.Mesh(innerSparkGeo, innerSparkMat);
    coreGroup.add(innerSpark);

    // 3. Orbital Key Ring A — Sleek Alabaster Ring (ECDSA Fast Path)
    const ecdsaRingGroup = new THREE.Group();
    ecdsaRingGroup.rotation.set(Math.PI * 0.34, -Math.PI * 0.18, 0.22);
    rig.add(ecdsaRingGroup);

    const ecdsaTorusGeo = new THREE.TorusGeometry(2.12, 0.015, 12, 100);
    const ecdsaTorusMat = new THREE.MeshStandardMaterial({
      color: 0xf4f5f0,
      emissive: 0xf4f5f0,
      emissiveIntensity: 0.35,
      metalness: 0.8,
      roughness: 0.2,
      transparent: true,
      opacity: 0.72,
    });
    const ecdsaTorus = new THREE.Mesh(ecdsaTorusGeo, ecdsaTorusMat);
    ecdsaRingGroup.add(ecdsaTorus);

    // Orbiting ECDSA fast-path pulse bead
    const ecdsaPulseGeo = new THREE.SphereGeometry(0.06, 12, 12);
    const ecdsaPulseMat = new THREE.MeshBasicMaterial({ color: 0xf4f5f0 });
    const ecdsaPulse = new THREE.Mesh(ecdsaPulseGeo, ecdsaPulseMat);
    ecdsaPulse.position.set(2.12, 0, 0);
    ecdsaRingGroup.add(ecdsaPulse);

    // 4. Orbital Key Ring B — Segmented Phosphor Lime Ring (1,952-byte ML-DSA-65 Guardian Key)
    const pqRingGroup = new THREE.Group();
    pqRingGroup.rotation.set(-Math.PI * 0.28, Math.PI * 0.22, -0.35);
    rig.add(pqRingGroup);

    const pqSegmentMat = new THREE.MeshStandardMaterial({
      color: 0xc8ff3d,
      emissive: 0xc8ff3d,
      emissiveIntensity: 0.75,
      metalness: 0.35,
      roughness: 0.2,
    });
    const pqSegmentCount = 24;
    const pqRadius = 2.48;
    const pqSegGeo = new THREE.BoxGeometry(0.28, 0.042, 0.042);
    const pqNodeGeo = new THREE.SphereGeometry(0.036, 8, 8);
    const pqNodeMat = new THREE.MeshBasicMaterial({ color: 0xf4f5f0 });

    for (let i = 0; i < pqSegmentCount; i++) {
      const angle = (i / pqSegmentCount) * Math.PI * 2;
      const seg = new THREE.Mesh(pqSegGeo, pqSegmentMat);
      seg.position.set(Math.cos(angle) * pqRadius, Math.sin(angle) * pqRadius, 0);
      seg.rotation.z = angle + Math.PI / 2;
      pqRingGroup.add(seg);

      if (i % 4 === 0) {
        const node = new THREE.Mesh(pqNodeGeo, pqNodeMat);
        node.position.set(Math.cos(angle) * (pqRadius + 0.14), Math.sin(angle) * (pqRadius + 0.14), 0);
        pqRingGroup.add(node);
      }
    }

    // Subtle secondary hairline track for ML-DSA-65 ring
    const pqTrackGeo = new THREE.TorusGeometry(pqRadius, 0.008, 8, 96);
    const pqTrackMat = new THREE.MeshBasicMaterial({
      color: 0xc8ff3d,
      transparent: true,
      opacity: 0.24,
    });
    const pqTrack = new THREE.Mesh(pqTrackGeo, pqTrackMat);
    pqRingGroup.add(pqTrack);

    // 5. Ambient Micro-Dot Lattice Particles (Depth)
    const particleCount = 48;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.9 + (i % 7) * 0.28;
      const theta = i * 2.3999632; // Golden angle
      const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount);
      particlePositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      particlePositions[i * 3 + 1] = r * Math.cos(phi);
      particlePositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xf4f5f0,
      size: 0.035,
      transparent: true,
      opacity: 0.28,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    rig.add(particles);

    // Resize Observer
    const updateSize = () => {
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    // Pointer Parallax (Mouse & Touch)
    let targetPointerX = 0;
    let targetPointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetPointerX = Math.max(-1, Math.min(1, nx));
      targetPointerY = Math.max(-1, Math.min(1, ny));
    };

    const handlePointerLeave = () => {
      targetPointerX = 0;
      targetPointerY = 0;
    };

    container.addEventListener("pointermove", handlePointerMove, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave, { passive: true });

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setFallbackMode(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost, false);

    // Smooth State Targets & Color Interpolation
    const colorSafe = new THREE.Color(0xc8ff3d);
    const colorCaution = new THREE.Color(0xffb020);
    const colorDanger = new THREE.Color(0xff3b5c);

    const currentCoreColor = new THREE.Color(0xc8ff3d);
    const currentStrutColor = new THREE.Color(0xc8ff3d);
    let currentExpansion = 1.0;
    let currentPqScale = 1.0;
    let currentPqTiltX = -Math.PI * 0.28;
    let currentPqTiltY = Math.PI * 0.22;
    let currentSpinSpeed = 0.28;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const state = verdictRef.current;

      // Target state parameters
      const targetCoreColor =
        state === "SAFE" ? colorSafe : state === "CAUTION" ? colorCaution : colorDanger;
      const targetStrutColor =
        state === "SAFE" ? colorSafe : state === "CAUTION" ? colorCaution : colorDanger;
      const targetExpansion = state === "SAFE" ? 1.0 : state === "CAUTION" ? 1.16 : 0.85;
      const targetPqScale = state === "SAFE" ? 1.04 : state === "CAUTION" ? 0.96 : 0.82;
      const targetPqTiltX =
        state === "SAFE" ? -Math.PI * 0.28 : state === "CAUTION" ? -Math.PI * 0.08 : 0.02;
      const targetPqTiltY =
        state === "SAFE" ? Math.PI * 0.22 : state === "CAUTION" ? Math.PI * 0.06 : 0.0;
      const targetSpinSpeed = state === "SAFE" ? 0.24 : state === "CAUTION" ? 0.56 : 0.88;

      const lerpRate = Math.min(1, dt * 4.5);
      currentCoreColor.lerp(targetCoreColor, lerpRate);
      currentStrutColor.lerp(targetStrutColor, lerpRate);
      currentExpansion += (targetExpansion - currentExpansion) * lerpRate;
      currentPqScale += (targetPqScale - currentPqScale) * lerpRate;
      currentPqTiltX += (targetPqTiltX - currentPqTiltX) * lerpRate;
      currentPqTiltY += (targetPqTiltY - currentPqTiltY) * lerpRate;
      currentSpinSpeed += (targetSpinSpeed - currentSpinSpeed) * lerpRate;

      // Update materials & lights
      octMat.emissive.copy(currentCoreColor);
      octMat.emissiveIntensity =
        state === "DANGER"
          ? 0.55 + Math.sin(elapsed * 9.0) * 0.25
          : state === "CAUTION"
            ? 0.42 + Math.sin(elapsed * 4.5) * 0.14
            : 0.28 + Math.sin(elapsed * 2.0) * 0.08;

      octWireMat.color.copy(currentCoreColor);
      innerSparkMat.color.copy(currentCoreColor);
      corePointLight.color.copy(currentCoreColor);
      keyLight.color.copy(state === "DANGER" ? colorSafe : currentCoreColor);

      vertexMatOuter.color.copy(state === "DANGER" ? colorSafe : currentCoreColor);
      vertexMatOuter.emissive.copy(state === "DANGER" ? colorSafe : currentCoreColor);
      strutMat.color.copy(currentStrutColor);
      strutMat.opacity = state === "DANGER" ? 0.38 : state === "CAUTION" ? 0.32 : 0.24;

      // ML-DSA-65 Guardian Ring always stays Phosphor Lime #C8FF3D — glows brightest when locking on DANGER!
      pqSegmentMat.emissiveIntensity =
        state === "DANGER" ? 1.25 + Math.sin(elapsed * 7.0) * 0.25 : state === "CAUTION" ? 0.9 : 0.65;
      pqTrackMat.opacity = state === "DANGER" ? 0.48 : 0.24;

      // Apply expansion / contraction to 3x3x3 lattice shell
      const hum =
        state === "CAUTION"
          ? Math.sin(elapsed * 6.5) * 0.025
          : state === "DANGER"
            ? Math.sin(elapsed * 12.0) * 0.012
            : Math.sin(elapsed * 1.8) * 0.01;
      const shellScale = currentExpansion + hum;
      latticeGroup.scale.setScalar(shellScale);

      // Rotate lattice & inner octahedral core
      latticeGroup.rotation.y += dt * currentSpinSpeed;
      latticeGroup.rotation.x += dt * (currentSpinSpeed * 0.42);

      coreGroup.rotation.y -= dt * (currentSpinSpeed * 1.45);
      coreGroup.rotation.z += dt * (currentSpinSpeed * 0.7);
      const corePulse =
        state === "DANGER"
          ? 1.0 + Math.sin(elapsed * 10.0) * 0.08
          : 1.0 + Math.sin(elapsed * 2.4) * 0.035;
      coreGroup.scale.setScalar(corePulse);

      // ECDSA Fast-Path Ring rotation + orbiting beacon
      ecdsaRingGroup.rotation.z += dt * (state === "SAFE" ? 0.65 : 0.25);
      ecdsaTorusMat.opacity = state === "SAFE" ? 0.85 : 0.32;
      const ecdsaAngle = elapsed * (state === "SAFE" ? 1.9 : 0.7);
      ecdsaPulse.position.set(Math.cos(ecdsaAngle) * 2.12, Math.sin(ecdsaAngle) * 2.12, 0);

      // ML-DSA-65 Guardian Ring tilts into defensive lock on CAUTION/DANGER
      pqRingGroup.scale.setScalar(currentPqScale);
      pqRingGroup.rotation.x = currentPqTiltX;
      pqRingGroup.rotation.y = currentPqTiltY;
      pqRingGroup.rotation.z -= dt * (state === "DANGER" ? 1.35 : state === "CAUTION" ? 0.72 : 0.28);

      // Ambient particles slow drift
      particles.rotation.y = elapsed * 0.06;

      // Smooth pointer parallax
      smoothPointerX += (targetPointerX - smoothPointerX) * Math.min(1, dt * 6);
      smoothPointerY += (targetPointerY - smoothPointerY) * Math.min(1, dt * 6);
      rig.rotation.y = smoothPointerX * 0.32;
      rig.rotation.x = smoothPointerY * 0.24;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);

      vertexGeo.dispose();
      vertexMatOuter.dispose();
      vertexMatAlabaster.dispose();
      strutGeo.dispose();
      strutMat.dispose();
      shellEdgesGeo.dispose();
      shellEdgesMat.dispose();
      octGeo.dispose();
      octMat.dispose();
      octWireGeo.dispose();
      octWireMat.dispose();
      innerSparkGeo.dispose();
      innerSparkMat.dispose();
      ecdsaTorusGeo.dispose();
      ecdsaTorusMat.dispose();
      ecdsaPulseGeo.dispose();
      ecdsaPulseMat.dispose();
      pqSegGeo.dispose();
      pqSegmentMat.dispose();
      pqNodeGeo.dispose();
      pqNodeMat.dispose();
      pqTrackGeo.dispose();
      pqTrackMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const meta = STATE_META[verdict];

  return (
    <div
      className={`qx-slab relative overflow-hidden rounded-2xl ${className}`}
      style={{
        borderColor:
          verdict === "DANGER"
            ? "rgba(255, 59, 92, 0.36)"
            : verdict === "CAUTION"
              ? "rgba(255, 176, 32, 0.34)"
              : "rgba(200, 255, 61, 0.24)",
      }}
    >
      {/* Subtle monochrome corner dot texture */}
      <div className="qx-micro-dots pointer-events-none absolute inset-0 opacity-40" />

      {/* Radial state energy glow behind 3D lattice */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background:
            verdict === "DANGER"
              ? "radial-gradient(circle at 50% 48%, rgba(255, 59, 92, 0.16), rgba(200, 255, 61, 0.06) 45%, transparent 72%)"
              : verdict === "CAUTION"
                ? "radial-gradient(circle at 50% 48%, rgba(255, 176, 32, 0.15), transparent 68%)"
                : "radial-gradient(circle at 50% 48%, rgba(200, 255, 61, 0.14), transparent 68%)",
        }}
      />

      {/* Top Hardware Instrumentation Bar */}
      <div className="relative z-10 flex items-center justify-between border-b border-[#F4F5F0]/[0.08] bg-[#07080A]/70 px-4 py-2.5 backdrop-blur-sm">
        <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[#F4F5F0]">
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: meta.accentHex,
              boxShadow: `0 0 10px ${meta.accentHex}`,
            }}
          />
          <span>MODULE-LATTICE CORE</span>
        </div>
        <span
          className="rounded-md px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider"
          style={{
            backgroundColor:
              verdict === "DANGER"
                ? "rgba(255, 59, 92, 0.14)"
                : verdict === "CAUTION"
                  ? "rgba(255, 176, 32, 0.14)"
                  : "rgba(200, 255, 61, 0.12)",
            color: meta.accentHex,
            border: `1px solid ${meta.accentHex}44`,
          }}
        >
          {meta.label}
        </span>
      </div>

      {/* 3D WebGL Canvas Stage */}
      <div className="relative z-10 h-[320px] w-full sm:h-[380px] lg:h-[420px]">
        {fallbackMode ? (
          <LatticeFallbackSVG verdict={verdict} />
        ) : (
          <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Corner Precision Crosshairs */}
        <div className="pointer-events-none absolute left-4 top-4 font-mono text-[10px] text-[#8A919E]">
          <div>FIPS-204 // 3×3×3</div>
          <div className="mt-0.5 text-[#F4F5F0]/80">{meta.coreMode}</div>
        </div>
        <div className="pointer-events-none absolute right-4 top-4 text-right font-mono text-[10px] text-[#8A919E]">
          <div>X LAYER 196</div>
          <div className="mt-0.5 text-[#C8FF3D]">{meta.gasNote}</div>
        </div>
      </div>

      {/* Bottom Key Ring Legend Strip */}
      <div className="relative z-10 grid grid-cols-2 divide-x divide-[#F4F5F0]/[0.08] border-t border-[#F4F5F0]/[0.08] bg-[#07080A]/80 font-mono text-[11px]">
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="flex items-center gap-2 text-[#8A919E]">
            <span className="h-1.5 w-3 rounded-full bg-[#F4F5F0]" />
            <span>ECDSA</span>
          </span>
          <span className="text-[#F4F5F0]">65 B Fast</span>
        </div>
        <div className="flex items-center justify-between px-4 py-2.5">
          <span className="flex items-center gap-2 text-[#8A919E]">
            <span className="h-1.5 w-3 rounded-full bg-[#C8FF3D]" />
            <span>ML-DSA-65</span>
          </span>
          <span className="text-[#C8FF3D]">1,952 B Lock</span>
        </div>
      </div>
    </div>
  );
}
