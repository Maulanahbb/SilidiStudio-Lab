import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Particle3DEmitter } from "../../types/scene";

interface Particles3DProps {
  emitters: Particle3DEmitter[];
  frame: number;
  fps: number;
  totalFrames: number;
}

function seededRand(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SingleEmitter3D: React.FC<{
  emitter: Particle3DEmitter;
  emitterIdx: number;
  frame: number;
  fps: number;
  totalFrames: number;
}> = ({ emitter, emitterIdx, frame, fps, totalFrames }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = emitter.count ?? (emitter.type === "fireball_explosion" ? 42 : 28);

  const startSec =
    emitter.startAtSec ??
    (emitter.startAt > 1 ? emitter.startAt : emitter.startAt * (totalFrames / Math.max(1, fps)));
  const sec = frame / Math.max(1, fps);
  const localSec = sec - startSec;
  const active = localSec >= 0 && (!emitter.durationSec || localSec <= emitter.durationSec);

  const seeds = useMemo(() => {
    const rnd = seededRand(1009 + emitterIdx * 7919);
    return Array.from({ length: count }, (_, idx) => ({
      phase: idx / count + rnd() * 0.12,
      spreadX: (rnd() - 0.5) * 2,
      spreadY: rnd(),
      spreadZ: (rnd() - 0.5) * 2,
      sizeMul: 0.65 + rnd() * 0.85,
      speedMul: 0.75 + rnd() * 0.5,
    }));
  }, [count, emitterIdx]);

  const baseColor = useMemo(() => {
    if (emitter.color) return emitter.color;
    if (emitter.type === "smoke_plume") return "#1e293b";
    if (emitter.type === "anger_steam") return "#ffffff";
    if (emitter.type === "fireball_explosion") return "#f97316";
    if (emitter.type === "sparks") return "#fde047";
    return "#d97706";
  }, [emitter.color, emitter.type]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const wind = emitter.wind ?? [0.8, 1.4, 0.1];
    const baseScale = emitter.scale ?? 1;

    for (let i = 0; i < count; i++) {
      if (!active) {
        dummy.scale.setScalar(0.0001);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      const s = seeds[i];
      if (emitter.type === "fireball_explosion") {
        const dur = emitter.durationSec ?? 1.4;
        const p = Math.min(1, Math.max(0, localSec / dur));
        const easeOut = 1 - Math.pow(1 - p, 2.2);
        const radius = (0.35 + easeOut * 3.4) * baseScale * s.speedMul;
        const theta = s.spreadX * Math.PI;
        const phi = (s.spreadY - 0.25) * Math.PI * 0.85;
        dummy.position.set(
          Math.cos(theta) * Math.cos(phi) * radius * 0.9,
          Math.max(0.05, Math.sin(phi) * radius + easeOut * 1.4 * baseScale),
          Math.sin(theta) * Math.cos(phi) * radius * 0.9,
        );
        const puffScale = Math.sin(Math.min(1, p * 1.08) * Math.PI) * 0.95 * baseScale * s.sizeMul;
        dummy.scale.setScalar(Math.max(0.001, puffScale));
        if (p < 0.35) {
          color.set("#fef08a");
        } else if (p < 0.7) {
          color.set("#f97316");
        } else {
          color.set("#475569");
        }
        mesh.setColorAt(i, color);
      } else if (emitter.type === "smoke_plume") {
        const p = (localSec * 0.68 * s.speedMul + s.phase) % 1;
        const spread = (0.12 + p * 0.95) * baseScale;
        dummy.position.set(
          s.spreadX * spread + wind[0] * p * baseScale,
          p * 2.8 * wind[1] * baseScale,
          s.spreadZ * spread + wind[2] * p * baseScale,
        );
        const puff = (0.14 + Math.sin(p * Math.PI) * 0.36) * baseScale * s.sizeMul;
        dummy.scale.setScalar(Math.max(0.001, puff));
        const shade = 0.14 + p * 0.26;
        color.setRGB(shade, shade * 1.04, shade * 1.12);
        mesh.setColorAt(i, color);
      } else if (emitter.type === "sparks") {
        const p = (localSec * 1.45 * s.speedMul + s.phase) % 1;
        dummy.position.set(
          s.spreadX * p * 1.4 * baseScale,
          p * 1.6 * baseScale - p * p * 0.9 * baseScale,
          s.spreadZ * p * 1.4 * baseScale,
        );
        dummy.scale.setScalar(Math.max(0.001, (1 - p) * 0.06 * baseScale * s.sizeMul));
        color.set(p < 0.4 ? "#fef08a" : "#f97316");
        mesh.setColorAt(i, color);
      } else {
        // anger_steam or dust_tumble
        const p = (localSec * 1.2 * s.speedMul + s.phase) % 1;
        dummy.position.set(
          s.spreadX * (0.2 + p * 0.8) * baseScale + wind[0] * p * baseScale,
          (0.1 + p * 1.1) * baseScale,
          s.spreadZ * (0.2 + p * 0.8) * baseScale,
        );
        dummy.scale.setScalar(Math.max(0.001, Math.sin(p * Math.PI) * 0.22 * baseScale * s.sizeMul));
        color.set(baseColor);
        mesh.setColorAt(i, color);
      }

      dummy.rotation.set(s.phase * 3, s.spreadX * 2, s.spreadZ * 2);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [active, baseColor, count, emitter, localSec, seeds]);

  return (
    <group position={emitter.position}>
      <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow={emitter.type !== "sparks"}>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={emitter.type === "fireball_explosion" || emitter.type === "sparks" ? "#f97316" : "#000000"}
          emissiveIntensity={emitter.type === "fireball_explosion" ? 0.65 : emitter.type === "sparks" ? 1.4 : 0}
          roughness={0.85}
        />
      </instancedMesh>
    </group>
  );
};

/**
 * Deterministic frame-driven 3D instanced particle emitters for smoke plumes, explosions, sparks, and steam.
 */
export const Particles3D: React.FC<Particles3DProps> = ({ emitters, frame, fps, totalFrames }) => {
  if (!emitters || emitters.length === 0) return null;
  return (
    <group>
      {emitters.map((emitter, idx) => (
        <SingleEmitter3D
          key={`${emitter.type}-${idx}`}
          emitter={emitter}
          emitterIdx={idx}
          frame={frame}
          fps={fps}
          totalFrames={totalFrames}
        />
      ))}
    </group>
  );
};
