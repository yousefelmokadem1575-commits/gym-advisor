import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

type Pose = { rootY: number; rootRx: number; lean: number; sx: number; sz: number; elbow: number; hip: number; knee: number; seated?: boolean; lying?: boolean };
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const legY = (hip: number, knee: number) => 0.06 + 0.45 * Math.cos(hip) + 0.45 * Math.cos(hip + knee);

// Poses are keyed by movement pattern (+ primary muscle for isolation lifts). p goes 0 -> 1 -> 0.
function poseFor(pattern: string, primary: string[], p: number): Pose {
  const base: Pose = { rootY: 1.0, rootRx: 0, lean: 0, sx: 0, sz: 0.08, elbow: 0, hip: 0, knee: 0 };
  const seated = (o: Partial<Pose>): Pose => ({ ...base, rootY: 0.58, hip: -1.55, knee: 1.55, seated: true, ...o });
  switch (pattern) {
    case "press_h": return { ...base, lying: true, rootY: 0.72, rootRx: -Math.PI / 2, hip: 0, knee: 0.9, sx: lerp(-0.7, -1.5, p), elbow: lerp(-0.9, 0, p), sz: 0.15 };
    case "press_v": return seated({ sx: lerp(-1.3, -3.0, p), elbow: lerp(-1.8, 0, p), sz: 0.15 });
    case "pull_v": return seated({ sx: 0, sz: lerp(2.7, 0.7, p), elbow: lerp(0, -0.6, p) });
    case "pull_h": return seated({ lean: lerp(0.0, -0.18, p), sx: lerp(-1.55, 0.5, p), elbow: lerp(0, -1.6, p) });
    case "curl": return { ...base, sx: lerp(0, 0.15, p), elbow: lerp(0, -2.4, p) };
    case "fly": return { ...base, sx: lerp(0, -1.45, p), sz: lerp(1.5, 0.25, p), elbow: -0.3 };
    case "raise": return { ...base, sz: lerp(0.1, 1.55, p), elbow: -0.15 };
    case "squat": { const hip = lerp(0, -1.45, p), knee = lerp(0, 2.0, p); return { ...base, rootY: legY(hip, knee), lean: lerp(0, 0.55, p), hip, knee, sx: -1.2, elbow: -1.3 }; }
    case "hinge": return { ...base, rootY: 1.0 - p * 0.08, lean: lerp(0, 1.2, p), knee: lerp(0.05, 0.3, p), sx: -lerp(0, 1.2, p) };
    case "calf": return { ...base, rootY: 1.0 + p * 0.08 };
    case "crunch": return { ...base, rootY: 0.62, hip: 0, knee: 0, lean: lerp(0, 1.1, p), sx: -0.9, elbow: -2.2 };
    case "extension": {
      if (primary.includes("triceps")) return { ...base, sx: lerp(0, 0, p), elbow: lerp(-1.7, -0.05, p) };
      if (primary.includes("quads")) return seated({ knee: lerp(1.5, 0.05, p), sx: -0.2 });
      return seated({ knee: lerp(0.05, 2.0, p), sx: -0.2 }); // hamstring curl
    }
    case "crunch2": default: return base;
  }
}

const LIME = "#E8232A";
function Mat({ on, color = "#2a2d3a" }: { on: boolean; color?: string }) {
  return <meshStandardMaterial color={on ? LIME : color} emissive={on ? LIME : "#000"} emissiveIntensity={on ? 0.55 : 0} roughness={0.5} metalness={0.2} />;
}
function Limb({ len, r, on }: { len: number; r: number; on: boolean }) {
  return <mesh position={[0, -len / 2, 0]}><capsuleGeometry args={[r, len - r * 2, 4, 10]} /><Mat on={on} /></mesh>;
}

function Figure({ pattern, primary, secondary }: { pattern: string; primary: string[]; secondary: string[] }) {
  const root = useRef<THREE.Group>(null), torso = useRef<THREE.Group>(null);
  const arms = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)], elbows = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const legs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)], knees = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)];
  const hl = useMemo(() => new Set([...primary, ...secondary.map((m) => "s:" + m)]), [primary, secondary]);
  const on = (...ms: string[]) => ms.some((m) => primary.includes(m) || secondary.includes(m));
  useFrame(({ clock }) => {
    const p = (1 - Math.cos(clock.elapsedTime * 1.6)) / 2; // smooth 0..1 loop
    const s = poseFor(pattern, primary, p);
    if (root.current) { root.current.position.y = s.rootY; root.current.rotation.x = s.rootRx; }
    if (torso.current) torso.current.rotation.x = s.lean;
    [1, -1].forEach((side, i) => {
      const a = arms[i].current, e = elbows[i].current, l = legs[i].current, k = knees[i].current;
      if (a) { a.rotation.x = s.sx; a.rotation.z = side * s.sz; }
      if (e) e.rotation.x = s.elbow;
      if (l) l.rotation.x = s.hip;
      if (k) k.rotation.x = s.knee;
    });
  });
  void hl;
  return (
    <group ref={root}>
      <group ref={torso}>
        <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.16, 0.15, 0.3, 16]} /><Mat on={on("abs", "lower_back")} /></mesh>
        <mesh position={[0, 0.46, 0]}><boxGeometry args={[0.42, 0.32, 0.22]} /><Mat on={on("chest", "lats", "upper_back", "traps")} /></mesh>
        <mesh position={[0, 0.72, 0]}><cylinderGeometry args={[0.05, 0.06, 0.1, 10]} /><Mat on={false} /></mesh>
        <mesh position={[0, 0.86, 0]}><sphereGeometry args={[0.11, 20, 20]} /><meshStandardMaterial color="#d9b99b" roughness={0.7} /></mesh>
        {[1, -1].map((side, i) => (
          <group key={side} position={[side * 0.27, 0.56, 0]}>
            <mesh><sphereGeometry args={[0.075, 14, 14]} /><Mat on={on("front_delts", "side_delts", "rear_delts")} /></mesh>
            <group ref={arms[i]}>
              <Limb len={0.3} r={0.052} on={on("biceps", "triceps")} />
              <group ref={elbows[i]} position={[0, -0.3, 0]}>
                <Limb len={0.27} r={0.042} on={on("forearms")} />
                <mesh position={[0, -0.28, 0]}><sphereGeometry args={[0.045, 10, 10]} /><meshStandardMaterial color="#d9b99b" /></mesh>
              </group>
            </group>
          </group>
        ))}
      </group>
      <mesh position={[0, -0.02, 0]}><sphereGeometry args={[0.17, 14, 14]} /><Mat on={on("glutes")} /></mesh>
      {[1, -1].map((side, i) => (
        <group key={side} position={[side * 0.1, 0, 0]}>
          <group ref={legs[i]}>
            <Limb len={0.45} r={0.075} on={on("quads", "hamstrings", "glutes")} />
            <group ref={knees[i]} position={[0, -0.45, 0]}>
              <Limb len={0.45} r={0.055} on={on("calves")} />
              <mesh position={[0, -0.47, 0.06]}><boxGeometry args={[0.1, 0.06, 0.24]} /><meshStandardMaterial color="#111" /></mesh>
            </group>
          </group>
        </group>
      ))}
    </group>
  );
}

function Props({ pattern, primary }: { pattern: string; primary: string[] }) {
  const grey = <meshStandardMaterial color="#3b3f50" roughness={0.6} />;
  if (pattern === "press_h")
    return <group><mesh position={[0, 0.36, -0.1]}><boxGeometry args={[0.38, 0.1, 1.5]} />{grey}</mesh>
      <mesh position={[0, 0.18, -0.1]}><boxGeometry args={[0.1, 0.36, 0.1]} />{grey}</mesh></group>;
  const seatedP = ["press_v", "pull_v", "pull_h"].includes(pattern) || (pattern === "extension" && !primary.includes("triceps"));
  if (seatedP)
    return <group><mesh position={[0, 0.33, 0.15]}><boxGeometry args={[0.45, 0.1, 0.5]} />{grey}</mesh>
      <mesh position={[0, 0.7, -0.22]}><boxGeometry args={[0.4, 0.8, 0.08]} />{grey}</mesh></group>;
  return null;
}

function CameraRig({ view }: { view: "front" | "side" }) {
  const { camera } = useThree();
  useFrame(() => {
    const target = view === "front" ? new THREE.Vector3(0, 1.15, 3.6) : new THREE.Vector3(3.6, 1.15, 0);
    camera.position.lerp(target, 0.08);
    camera.lookAt(0, 0.85, 0);
  });
  return null;
}

export default function Trainer3D({ pattern, primary, secondary, view }: { pattern: string; primary: string[]; secondary: string[]; view: "front" | "side" }) {
  return (
    <Canvas camera={{ position: [0, 1.15, 3.6], fov: 42 }} dpr={[1, 2]} style={{ background: "transparent" }}>
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 5, 4]} intensity={1.4} />
      <pointLight position={[-3, 2, -2]} intensity={0.8} color={LIME} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}><circleGeometry args={[1.6, 48]} /><meshStandardMaterial color="#12121a" roughness={0.9} /></mesh>
      <gridHelper args={[3.2, 16, "#E8232A", "#2a2d3a"]} position={[0, 0.002, 0]} />
      <Props pattern={pattern} primary={primary} />
      <Figure pattern={pattern} primary={primary} secondary={secondary} />
      <CameraRig view={view} />
    </Canvas>
  );
}
