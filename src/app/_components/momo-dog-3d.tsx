"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Momo, the golden retriever, in 3D: breathing slowly (chest rising and
 * falling, a small head tilt) on the Ask Momo button. three.js and the model
 * (public/models/momo/momo-dog.glb, 0.8 MB) load only after the page is idle,
 * so pages open as fast as before; until then (or with no WebGL) the flat
 * logo shows. The animation pauses while the tab is hidden, and stays still
 * for people who prefer reduced motion.
 */
export function MomoDog3D({
  fallback,
  size = 56,
  hd = false,
  talking = false,
  zoom = 1,
  full = false,
  bark = 0,
}: {
  fallback: React.ReactNode;
  size?: number;
  /** The sharper model (512 px textures, 1 MB) for big views. */
  hd?: boolean;
  /** Nods and bobs as if speaking. */
  talking?: boolean;
  /** >1 frames closer (head and shoulders). */
  zoom?: number;
  /** Frame the whole dog, centered (for big views without a circle). */
  full?: boolean;
  /** Change this number to make Momo bark ("woof woof": two quick head pops). */
  bark?: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const talkingRef = useRef(talking);
  talkingRef.current = talking;
  const barkStart = useRef(-1);
  useEffect(() => {
    if (bark > 0) barkStart.current = performance.now();
  }, [bark]);

  useEffect(() => {
    let stopped = false;
    let cleanup: (() => void) | null = null;

    const start = async () => {
      const el = host.current;
      if (!el || stopped) return;
      try {
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
        if (stopped) return;

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(size, size);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        const scene = new THREE.Scene();
        scene.add(new THREE.HemisphereLight(0xffffff, 0xd6b98c, 2.2));
        const sun = new THREE.DirectionalLight(0xffffff, 1.6);
        sun.position.set(1.5, 2, 2);
        scene.add(sun);
        const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50);

        const gltf = await new GLTFLoader().loadAsync(hd ? "/models/momo/momo-dog-hd.glb" : "/models/momo/momo-dog.glb");
        if (stopped) {
          renderer.dispose();
          return;
        }
        const dog = gltf.scene;
        scene.add(dog);

        // Frame the dog: a 3/4 view of the head and shoulders.
        const box = new THREE.Box3().setFromObject(dog);
        const center = box.getCenter(new THREE.Vector3());
        const height = box.max.y - box.min.y;
        const look = new THREE.Vector3(center.x, box.min.y + height * 0.58, center.z);
        if (full) {
          // The whole dog, centered, a slight 3/4 view from a little above.
          const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
          const dist = (radius / Math.sin(((camera.fov / 2) * Math.PI) / 180)) * 0.84;
          const dir = new THREE.Vector3(0.35, 0.18, 1).normalize();
          camera.position.copy(center).addScaledVector(dir, dist);
          camera.lookAt(center);
        } else {
          const d = 1.75 / zoom;
          camera.position.set(center.x + height * 0.55 * (d / 1.75), box.min.y + height * 0.75, center.z + height * d);
          camera.lookAt(look);
        }

        const bone = (name: string) => dog.getObjectByName(name) ?? dog.getObjectByName(name.replace(":", ""));
        const chest = bone("mixamorig:Spine2");
        const belly = bone("mixamorig:Spine1");
        const head = bone("mixamorig:Head");
        const headRot = head ? head.rotation.clone() : null;
        const baseY = dog.position.y;

        el.appendChild(renderer.domElement);
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        setReady(true);

        const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const clock = new THREE.Clock();
        let raf = 0;
        const frame = () => {
          raf = requestAnimationFrame(frame);
          if (document.hidden) return;
          const t = still ? 0 : clock.getElapsedTime();
          // One breath about every 3.2 seconds.
          const b = (Math.sin((t * Math.PI * 2) / 3.2) + 1) / 2;
          chest?.scale.set(1 + 0.045 * b, 1 + 0.02 * b, 1 + 0.045 * b);
          belly?.scale.set(1 + 0.03 * b, 1, 1 + 0.03 * b);
          if (head && headRot) {
            // Talking: quick little nods; otherwise a slow, calm tilt.
            const talk = talkingRef.current && !still ? Math.sin(t * 11) * 0.06 + Math.sin(t * 4.3) * 0.03 : 0;
            head.rotation.x = headRot.x - 0.04 * b + talk;
            head.rotation.z = headRot.z + 0.05 * Math.sin(t * 0.7);
          }
          // Barking: two quick "woofs", the head pops up and the body hops.
          const since = (performance.now() - barkStart.current) / 1000;
          const woof = barkStart.current >= 0 && since < 0.84 && !still ? Math.sin((Math.PI * (since % 0.42)) / 0.42) : 0;
          if (head && headRot) head.rotation.x -= 0.32 * woof;
          dog.position.y = baseY + 0.006 * b + 0.018 * woof;
          renderer.render(scene, camera);
        };
        frame();

        cleanup = () => {
          cancelAnimationFrame(raf);
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch {
        // No WebGL or the model didn't load: keep the flat logo.
      }
    };

    // Load after the page has settled.
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    const id = w.requestIdleCallback ? w.requestIdleCallback(() => void start()) : window.setTimeout(() => void start(), 1500);
    return () => {
      stopped = true;
      if (!w.requestIdleCallback) window.clearTimeout(id);
      cleanup?.();
    };
  }, [size, hd, zoom, full]);

  return (
    <span className="relative inline-block aspect-square max-w-full" style={{ width: size }}>
      <span className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`}>{fallback}</span>
      <span ref={host} className={`absolute inset-0 transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`} />
    </span>
  );
}
