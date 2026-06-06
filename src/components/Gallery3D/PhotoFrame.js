"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useCursor, Text, useTexture } from "@react-three/drei";
import * as THREE from "three";

/**
 * 升级版照片相框 — 双层结构、发光效果、选中态光芒
 */
export default function PhotoFrame({
  position,
  rotation,
  url,
  title,
  date,
  isFeatured = false,
  isActive = false,
  onClick,
}) {
  const meshRef = useRef();
  const glowRef = useRef();
  const [hovered, setHovered] = useState(false);
  const targetScale = isActive ? 1.1 : hovered ? 1.06 : 1;
  const texture = useTexture(url);

  // 动态颜色
  const frameColor = isActive
    ? "#9a7a3a"
    : hovered
      ? "#ffdca8"
      : isFeatured
        ? "#6b4d20"
        : "#1e1e28";

  const emissiveColor = isActive || hovered || isFeatured ? "#dca54c" : "#000000";
  const emissiveIntensity = isActive ? 0.6 : hovered ? 0.4 : isFeatured ? 0.15 : 0;

  useCursor(hovered);

  // 平滑缩放 + 浮动动画
  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.scale.lerp(
        new THREE.Vector3(targetScale, targetScale, targetScale),
        0.08
      );

      // 浮动动画
      meshRef.current.position.y =
        position[1] +
        Math.sin(state.clock.elapsedTime * 1.5 + position[0] * 2) * 0.04;
    }

    // 选中态的发光环
    if (glowRef.current) {
      const glowOpacity = isActive ? 0.3 + Math.sin(state.clock.elapsedTime * 2) * 0.15 : 0;
      glowRef.current.material.opacity = glowOpacity;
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
        onPointerOut={() => {
          setHovered(false);
        }}
      >
        {/* 外框 */}
        <boxGeometry args={[2.1, 3.15, 0.12]} />
        <meshStandardMaterial
          color={frameColor}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
          roughness={0.2}
          metalness={0.85}
        />

        {/* 内衬 — 增加层次感 */}
        <mesh position={[0, 0.1, 0.04]}>
          <boxGeometry args={[1.9, 2.6, 0.03]} />
          <meshStandardMaterial
            color="#0a0a0f"
            roughness={0.9}
            metalness={0.1}
          />
        </mesh>

        {/* 照片贴图 */}
        <mesh position={[0, 0.2, 0.07]}>
          <planeGeometry args={[1.78, 2.38]} />
          <meshBasicMaterial map={texture} />
        </mesh>

        {/* 标题文字 */}
        <Text
          position={[0, -1.22, 0.07]}
          fontSize={0.11}
          color="#dca54c"
          anchorX="center"
          anchorY="middle"
          maxWidth={1.8}
          font="/fonts/NotoSerifSC-Bold.otf"
        >
          {title}
        </Text>

        {/* 日期文字 */}
        <Text
          position={[0, -1.38, 0.07]}
          fontSize={0.075}
          color="#888"
          anchorX="center"
          anchorY="middle"
        >
          {date}
        </Text>

        {/* 精选标识 */}
        {isFeatured ? (
          <Text
            position={[0, 1.38, 0.07]}
            fontSize={0.085}
            color="#f4cd7a"
            anchorX="center"
            anchorY="middle"
          >
            ✦ 展馆精选
          </Text>
        ) : null}
      </mesh>

      {/* 选中态发光环 */}
      <mesh ref={glowRef} position={[0, 0, -0.02]}>
        <planeGeometry args={[2.6, 3.6]} />
        <meshBasicMaterial
          color="#dca54c"
          transparent
          opacity={0}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );
}
