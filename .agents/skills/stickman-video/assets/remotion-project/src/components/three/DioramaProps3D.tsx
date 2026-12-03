import React, { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, interpolate, spring, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { BuiltVisualCue } from "../../types/scene";
import { Case14DioramaV2 } from "./Case14DioramaV2";
import { Case14Stage3D } from "./Case14Stage3D";
import { WorldAtmosphere3D } from "./WorldAtmosphere3D";

export const GlbAssetLoader: React.FC<{
  publicPath: string;
  required?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  normalizeHeight?: number;
  anchorBottom?: boolean;
  toonOutline?: boolean;
  outlineColor?: string;
  outlineThickness?: number;
}> = ({
  publicPath,
  required = false,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  normalizeHeight,
  anchorBottom = true,
  toonOutline = false,
  outlineColor = "#0f172a",
  outlineThickness = 1.03,
}) => {
  const [sceneObj, setSceneObj] = useState<THREE.Object3D | null>(null);
  const [handle] = useState(() => delayRender(`Load GLB ${publicPath}`));

  useEffect(() => {
    let active = true;
    const loader = new GLTFLoader();
    loader.load(
      staticFile(publicPath),
      (gltf) => {
        if (!active) return;
        const root = gltf.scene;
        const meshes: THREE.Mesh[] = [];
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            meshes.push(mesh);
          }
        });

        if (toonOutline) {
          const outlineMat = new THREE.MeshBasicMaterial({
            color: outlineColor,
            side: THREE.BackSide,
          });
          for (const mesh of meshes) {
            const shell = new THREE.Mesh(mesh.geometry, outlineMat);
            shell.scale.setScalar(outlineThickness);
            shell.castShadow = false;
            shell.receiveShadow = false;
            mesh.add(shell);
          }
        }

        if (normalizeHeight !== undefined || anchorBottom) {
          root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          box.getSize(size);
          if (normalizeHeight !== undefined && size.y > 0.0001) {
            const factor = normalizeHeight / size.y;
            root.scale.multiplyScalar(factor);
            root.updateMatrixWorld(true);
          }
          if (anchorBottom) {
            const snappedBox = new THREE.Box3().setFromObject(root);
            const center = new THREE.Vector3();
            snappedBox.getCenter(center);
            root.position.x -= center.x;
            root.position.z -= center.z;
            root.position.y -= snappedBox.min.y;
          }
        }

        setSceneObj(root);
        continueRender(handle);
      },
      undefined,
      (err) => {
        if (!active) return;
        if (required) { cancelRender(new Error('Required GLB failed: ' + publicPath + ' ' + String(err))); return; }
        continueRender(handle);
      },
    );
    return () => {
      active = false;
    };
  }, [anchorBottom, handle, normalizeHeight, outlineColor, outlineThickness, publicPath, required, toonOutline]);

  if (!sceneObj) return null;
  return <primitive object={sceneObj} position={position} rotation={rotation} scale={scale} />;
};

interface DioramaProps3DProps {
  cinematicScene?: string;
  frame: number;
  fps: number;
  isPortrait?: boolean;
  visualCues?: BuiltVisualCue[];
}

/**
 * Deterministic 3D diorama presets (Rick's Clips 3D / Vox / Science Noir inspired) driven strictly by frame.
 */
export const DioramaProps3D: React.FC<DioramaProps3DProps> = ({
  cinematicScene = "3d_studio_stage",
  frame,
  fps,
  isPortrait = false,
  visualCues = [],
}) => {
  const sceneSec = frame / Math.max(1, fps);
  const spinY = (frame / Math.max(1, fps)) * 0.65;
  const bobY = Math.sin(frame * 0.08) * 0.08;
  const activeCue = visualCues.find((c) => sceneSec >= c.startSec && (!c.endSec || sceneSec <= c.endSec));
  const propX = isPortrait ? 0.68 : 1.15;
  const propScale = isPortrait ? 0.82 : 1.0;

  if (cinematicScene.startsWith("case014_v2_")) {
    return (
      <Case14DioramaV2
        cinematicScene={cinematicScene}
        frame={frame}
        fps={fps}
        visualCues={visualCues}
      />
    );
  }

  if (cinematicScene.startsWith("case014_")) {
    return (
      <Case14Stage3D
        cinematicScene={cinematicScene}
        frame={frame}
        fps={fps}
        isPortrait={isPortrait}
        visualCues={visualCues}
      />
    );
  }

  if (cinematicScene === "3d_canyon_rail" || cinematicScene === "3d_golden_stage") {
    return (
      <WorldAtmosphere3D
        variant="golden"
        frame={frame}
        fps={fps}
        showCanyonStage={cinematicScene === "3d_canyon_rail"}
      />
    );
  }

  if (cinematicScene === "3d_globe_contagion") {
    const pulseScale = 1 + 0.06 * Math.sin(frame * 0.22);
    return (
      <group position={[propX, 1.35 + bobY, -0.35]} scale={propScale}>
        <mesh rotation={[0.2, spinY, 0]} castShadow>
          <icosahedronGeometry args={[0.62, 2]} />
          <meshStandardMaterial color="#0284c7" roughness={0.35} metalness={0.25} />
        </mesh>
        <mesh rotation={[0.2, spinY, 0]} scale={1.03}>
          <icosahedronGeometry args={[0.62, 2]} />
          <meshBasicMaterial color="#38bdf8" wireframe transparent opacity={0.35} />
        </mesh>
        <mesh rotation={[Math.PI * 0.35, spinY * 1.4, 0.3]} scale={pulseScale}>
          <torusGeometry args={[0.88, 0.025, 10, 48]} />
          <meshStandardMaterial color="#facc15" emissive="#facc15" emissiveIntensity={0.55} />
        </mesh>
      </group>
    );
  }

  if (cinematicScene === "3d_brain_cooling") {
    const coolProgress = interpolate(sceneSec, [0.4, 2.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const leftColor = coolProgress > 0.6 ? "#38bdf8" : "#ef4444";
    return (
      <group position={[propX, 1.35 + bobY, -0.25]} scale={propScale}>
        <mesh position={[-0.22, 0, 0]} scale={[0.92, 1.05, 1.2]} castShadow>
          <sphereGeometry args={[0.38, 20, 20]} />
          <meshStandardMaterial color={leftColor} roughness={0.3} metalness={0.18} emissive={leftColor} emissiveIntensity={0.22} />
        </mesh>
        <mesh position={[0.22, 0, 0]} scale={[0.92, 1.05, 1.2]} castShadow>
          <sphereGeometry args={[0.38, 20, 20]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.3} metalness={0.18} emissive="#38bdf8" emissiveIntensity={0.28} />
        </mesh>
        <mesh rotation={[Math.PI * 0.5, 0, spinY]} position={[0, -0.52, 0]}>
          <torusGeometry args={[0.64, 0.028, 10, 40]} />
          <meshStandardMaterial color="#7dd3fc" emissive="#38bdf8" emissiveIntensity={0.5} />
        </mesh>
      </group>
    );
  }

  if (cinematicScene === "3d_bar_chart") {
    const heights = [0.65, 1.1, 1.65];
    const colors = ["#64748b", "#facc15", "#4ade80"];
    return (
      <group position={[propX, 0, -0.35]} scale={propScale}>
        <mesh position={[0, 0.06, 0]} receiveShadow>
          <boxGeometry args={[1.6, 0.12, 0.7]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
        {heights.map((h, i) => {
          const pop = spring({
            frame: Math.max(0, frame - i * 8),
            fps,
            config: { damping: 14, stiffness: 180 },
          });
          const curH = Math.max(0.06, h * pop);
          return (
            <mesh key={i} position={[-0.44 + i * 0.44, 0.12 + curH * 0.5, 0]} castShadow>
              <boxGeometry args={[0.28, curH, 0.28]} />
              <meshStandardMaterial color={colors[i]} roughness={0.32} metalness={0.15} />
            </mesh>
          );
        })}
      </group>
    );
  }

  return (
    <group position={[propX, 0, -0.35]} scale={propScale}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.48, 0.9, 24]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.25 + bobY, 0]} rotation={[0.4, spinY, 0.25]} castShadow>
        <octahedronGeometry args={[0.36, 0]} />
        <meshStandardMaterial
          color={activeCue ? "#4ade80" : "#facc15"}
          emissive={activeCue ? "#16a34a" : "#ca8a04"}
          emissiveIntensity={0.35}
          roughness={0.25}
          metalness={0.4}
        />
      </mesh>
    </group>
  );
};
