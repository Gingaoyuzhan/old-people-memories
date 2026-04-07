"use client";

import { Suspense, useRef, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, CameraControls, Stars } from "@react-three/drei";
import PhotoFrame from "./PhotoFrame";

export default function Gallery3D({ photos, activePhoto, setActivePhoto }) {
  const radius = 5; // Radius of the curved gallery
  const controlsRef = useRef();

  // Handle cinematic zoom when an activePhoto is selected or deselected
  useEffect(() => {
    if (controlsRef.current) {
      if (activePhoto) {
        // Calculate the photo's approximate position based on its angle
        const index = photos.findIndex((p) => p.id === activePhoto.id);
        const angleStep = Math.PI / (photos.length - 1);
        const angle = Math.PI - index * angleStep;
        
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        
        // Move the camera to look intimately at the photo frame
        // Camera position is moved slightly inwardly and raised a bit, target is exact center of frame
        controlsRef.current.setLookAt(
          x * 0.5, 0.2, z * 0.5, // Eye position
          x, 0, z,               // Target position
          true                   // Enable smooth transition
        );
      } else {
        // Reset to global gallery view
        controlsRef.current.setLookAt(
          0, 0, 0,
          0, 0, -radius,
          true
        );
      }
    }
  }, [activePhoto, photos, radius]);

  // Handle ambient click on canvas (to cancel selection if looking at nothing)
  const handlePointerMissed = () => {
    if (activePhoto) setActivePhoto(null);
  };

  return (
    <Canvas camera={{ position: [0, 0, 0], fov: 60 }} onPointerMissed={handlePointerMissed}>
      <ambientLight intensity={0.2} />
      <pointLight position={[0, 2, 0]} intensity={1} color="#dca54c" />
      
      <color attach="background" args={['#050508']} />
      <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={1} />
      <Environment preset="city" />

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
        // Restrict vertical rotation slightly
        maxPolarAngle={Math.PI / 2 + 0.1}
        minPolarAngle={Math.PI / 2 - 0.1}
        touches={{
          one: 32, // touch rotate
          two: 512, // touch dolly
          three: 0 // touch pan disabled
        }}
        mouseButtons={{
          left: 1, // left rotate
          middle: 0, 
          right: 0,
          wheel: 8 // wheel dolly
        }}
      />
    </Canvas>
  );
}
