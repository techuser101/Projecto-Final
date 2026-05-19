import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

function DNAHelix() {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = state.clock.elapsedTime * 0.4;
  });

  const strand1: JSX.Element[] = [];
  const strand2: JSX.Element[] = [];
  const rungs: JSX.Element[] = [];
  const count = 28;
  const radius = 0.9;
  const height = 5.5;

  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 4;
    const y = (i / count) * height - height / 2;

    const x1 = Math.cos(t) * radius;
    const z1 = Math.sin(t) * radius;
    const x2 = Math.cos(t + Math.PI) * radius;
    const z2 = Math.sin(t + Math.PI) * radius;

    const color1 = new THREE.Color("#1d4ed8");
    const color2 = new THREE.Color("#3b82f6");

    strand1.push(
      <mesh key={`s1-${i}`} position={[x1, y, z1]}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color={color1} roughness={0.2} metalness={0.3} />
      </mesh>
    );

    strand2.push(
      <mesh key={`s2-${i}`} position={[x2, y, z2]}>
        <sphereGeometry args={[0.13, 16, 16]} />
        <meshStandardMaterial color={color2} roughness={0.2} metalness={0.3} />
      </mesh>
    );

    if (i % 3 === 0) {
      const midX = (x1 + x2) / 2;
      const midZ = (z1 + z2) / 2;
      const length = Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2);
      const angle = Math.atan2(z2 - z1, x2 - x1);

      rungs.push(
        <mesh
          key={`r-${i}`}
          position={[midX, y, midZ]}
          rotation={[0, -angle, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.04, 0.04, length, 8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} transparent opacity={0.6} />
        </mesh>
      );
    }
  }

  return (
    <group ref={groupRef} scale={0.62} position={[0, 0, 0]}>
      {strand1}
      {strand2}
      {rungs}
    </group>
  );
}

const HeroOrb = () => {
  return (
    <div className="relative h-[500px] w-full lg:h-[600px]">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="h-64 w-64 rounded-full bg-blue-400/15 blur-3xl" />
      </div>

      <Canvas
        camera={{ position: [0, 0, 8], fov: 38 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={0.7} />
        <directionalLight position={[4, 6, 4]} intensity={1.6} color="#ffffff" />
        <directionalLight position={[-4, -2, -4]} intensity={0.5} color="#bfdbfe" />
        <pointLight position={[2, 2, 2]} intensity={1.0} color="#60a5fa" />
        <DNAHelix />
      </Canvas>
    </div>
  );
};

export default HeroOrb;
