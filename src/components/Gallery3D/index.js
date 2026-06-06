"use client";

import { Suspense, useRef, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, CameraControls, Stars } from "@react-three/drei";
import PhotoFrame from "./PhotoFrame";

/**
 * 升级版 3D 画廊 — 增强光照、星空、聚光灯、地面反射
 */
export default function Gallery3D({ photos, activePhoto, setActivePhoto }) {
  const radius = 5;
  const controlsRef = useRef();

  // 电影化的相机过渡
  useEffect(() => {
    if (controlsRef.current) {
      if (activePhoto) {
        const index = photos.findIndex((p) => p.id === activePhoto.id);
        const angleStep = Math.PI / (photos.length - 1);
        const angle = Math.PI - index * angleStep;

        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;

        controlsRef.current.setLookAt(
          x * 0.5, 0.3, z * 0.5,
          x, 0, z,
          true
        );
      } else {
        controlsRef.current.setLookAt(
          0, 0, 0,
          0, 0, -radius,
          true
        );
      }
    }
  }, [activePhoto, photos, radius]);

  const handlePointerMissed = () => {
    if (activePhoto) setActivePhoto(null);
  };

  return (
    <Canvas camera={{ position: [0, 0, 0], fov: 60 }} onPointerMissed={handlePointerMissed}>
      {/* 环境光 */}
      <ambientLight intensity={0.15} />

      {/* 主暖光 */}
      <pointLight position={[0, 3, 0]} intensity={1.2} color="#dca54c" decay={2} />

      {/* 辅助冷光 — 增加空间层次 */}
      <pointLight position={[-4, 1, -3]} intensity={0.3} color="#8b6cc1" decay={2} />

      {/* 当前选中照片的聚光灯 */}
      {activePhoto && (() => {
        const index = photos.findIndex((p) => p.id === activePhoto.id);
        if (index < 0) return null;
        const angleStep = Math.PI / (photos.length - 1);
        const angle = Math.PI - index * angleStep;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        return (
          <spotLight
            position={[x * 0.3, 3, z * 0.3]}
            target-position={[x, 0, z]}
            intensity={2}
            angle={0.4}
            penumbra={0.8}
            color="#ffecd2"
            decay={2}
          />
        );
      })()}

      {/* 深空背景 */}
      <color attach="background" args={["#030308"]} />
      <Stars
        radius={120}
        depth={60}
        count={4000}
        factor={4}
        saturation={0.1}
        fade
        speed={0.6}
      />

      {/* 移除导致网络加载失败的 Environment preset，改用局部照明系统 */}

      {/* 地面反射平面 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.8, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial
          color="#050508"
          metalness={0.8}
          roughness={0.3}
          transparent
          opacity={0.4}
        />
      </mesh>

      {/* 照片相框 */}
      {photos.map((photo, index) => {
        const angleStep = Math.PI / (photos.length - 1);
        const angle = Math.PI - index * angleStep;

        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const y = 0;

        const rotationY = -angle - Math.PI / 2;
        const isActive = activePhoto?.id === photo.id;

        return (
          <Suspense key={photo.id} fallback={null}>
            <PhotoFrame
              position={[x, y, z]}
              rotation={[0, rotationY, 0]}
              title={photo.title}
              date={photo.date}
              url={photo.imageUrl}
              isFeatured={photo.featured}
              isActive={isActive}
              onClick={() => {
                setActivePhoto(photo);
              }}
            />
          </Suspense>
        );
      })}

      <CameraControls
        ref={controlsRef}
        minDistance={1}
        maxDistance={8}
        maxPolarAngle={Math.PI / 2 + 0.1}
        minPolarAngle={Math.PI / 2 - 0.1}
        smoothTime={0.35}
        touches={{
          one: 32,
          two: 512,
          three: 0,
        }}
        mouseButtons={{
          left: 1,
          middle: 0,
          right: 0,
          wheel: 8,
        }}
      />
    </Canvas>
  );
}
