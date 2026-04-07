"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useCursor, Text, useTexture } from "@react-three/drei";
import * as THREE from "three";

export default function PhotoFrame({
  position,
  rotation,
  url,
  title,
  date,
  isFeatured = false,
  onClick,
}) {
  const meshRef = useRef();
  const [hovered, setHovered] = useState(false);
  const targetScale = hovered ? 1.05 : 1;
  const texture = useTexture(url);
  const frameColor = hovered ? "#ffdca8" : isFeatured ? "#6b4d20" : "#2a2a2a";
  const emissiveColor = hovered || isFeatured ? "#dca54c" : "#000000";
  const emissiveIntensity = hovered ? 0.5 : isFeatured ? 0.18 : 0;

  useCursor(hovered);

  // Smooth scaling on hover
  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
      
      // Add a tiny bit of floating animation
      meshRef.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * 2 + position[0]) * 0.05;
    }
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={(e) => {
          setHovered(false);
        }}
      >
        {/* Frame Box */}
        <boxGeometry args={[2, 3, 0.1]} />
        <meshStandardMaterial 
          color={frameColor}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
          roughness={0.2}
          metalness={0.8}
        />
        
        {/* Photo Area with Texture */}
        <mesh position={[0, 0.2, 0.06]}>
          <planeGeometry args={[1.8, 2.4]} />
          <meshBasicMaterial map={texture} />
        </mesh>
        
        {/* Title Text */}
        <Text
          position={[0, -1.2, 0.06]}
          fontSize={0.12}
          color="#dca54c"
          anchorX="center"
          anchorY="middle"
          maxWidth={1.8}
        >
          {title}
        </Text>
        
        {/* Date Text */}
        <Text
          position={[0, -1.35, 0.06]}
          fontSize={0.08}
          color="#888"
          anchorX="center"
          anchorY="middle"
        >
          {date}
        </Text>

        {isFeatured ? (
          <Text
            position={[0, 1.34, 0.06]}
            fontSize={0.09}
            color="#f4cd7a"
            anchorX="center"
            anchorY="middle"
          >
            展馆精选
          </Text>
        ) : null}
      </mesh>
    </group>
  );
}
