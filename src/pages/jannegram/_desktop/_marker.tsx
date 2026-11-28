import { useFrame, useThree } from "@react-three/fiber";
import { useRef, useState } from "react";
import * as THREE from "three";
import {
  lensFragmentShader,
  lensVertexShader,
  spillFragmentShader,
  spillVertexShader,
} from "./_marker-shader";
import {
  getFacing,
  getWorldUnitsPerPixel,
  latLonToVector3,
  MARKER_ALTITUDE,
  MAX_DISTANCE,
  MIN_DISTANCE,
} from "./_utils";

/** Radius in pixels for the idle, hover and active state. */
const RADIUS = [7, 8.2, 10] as const;

/** Markers shrink when zoomed out, so neighbours stay apart. */
const SCALE_NEAR = 1.15;
const SCALE_FAR = 0.72;

/** How quickly the glow follows a state change, higher is faster. */
const GLOW_SPEED = 14;

const quad = new THREE.PlaneGeometry(2, 2);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// The horizon fade hides markers behind the globe, so they can skip the depth test. That
// keeps the globe's curvature from cutting into the halo.
const materialProps = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendEquation: THREE.AddEquation,
} as const;

type Props = {
  selected?: boolean;
  hover?: boolean;
  lat: number;
  lon: number;
};

function getRadius(glow: number) {
  return glow < 1
    ? THREE.MathUtils.lerp(RADIUS[0], RADIUS[1], glow)
    : THREE.MathUtils.lerp(RADIUS[1], RADIUS[2], glow - 1);
}

export default function Marker({
  selected = false,
  hover = false,
  lat,
  lon,
}: Props) {
  const size = useThree((state) => state.size);

  const lensRef = useRef<THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>>(
    null,
  );
  const spillRef = useRef<
    THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
  >(null);
  const glowRef = useRef(0);

  const [lensUniforms] = useState(() => ({
    uGlow: { value: 0 },
    uFade: { value: 0 },
    uTime: { value: 0 },
    uRadius: { value: RADIUS[0] as number },
    uViewport: { value: new THREE.Vector2(1, 1) },
  }));
  const [spillUniforms] = useState(() => ({
    uGlow: { value: 0 },
    uFade: { value: 0 },
  }));

  const direction = latLonToVector3(lat, lon);
  const position = direction.clone().multiplyScalar(MARKER_ALTITUDE);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    direction,
  );

  useFrame(({ camera, clock }, delta) => {
    const lens = lensRef.current;
    const spill = spillRef.current;
    if (lens == null || spill == null) return;

    const glow = THREE.MathUtils.damp(
      glowRef.current,
      selected ? 2 : hover ? 1 : 0,
      GLOW_SPEED,
      Math.min(delta, 0.05),
    );
    glowRef.current = glow;

    const facing = getFacing(direction, camera);
    const visible = facing > 0;
    lens.visible = visible;
    spill.visible = visible;
    if (!visible) return;

    const scale = THREE.MathUtils.mapLinear(
      camera.position.length(),
      MIN_DISTANCE,
      MAX_DISTANCE,
      SCALE_NEAR,
      SCALE_FAR,
    );

    lens.renderOrder = 2 + glow;
    const { uniforms } = lens.material;
    uniforms.uGlow.value = glow;
    uniforms.uFade.value = facing;
    uniforms.uTime.value = reducedMotion.matches ? 0 : clock.elapsedTime;
    uniforms.uRadius.value = getRadius(glow) * scale;
    uniforms.uViewport.value.set(size.width, size.height);

    spill.scale.setScalar(
      (30 + 10 * glow) *
        scale *
        getWorldUnitsPerPixel(camera.position.distanceTo(position), size.height),
    );
    spill.material.uniforms.uGlow.value = glow;
    spill.material.uniforms.uFade.value = facing;
  });

  return (
    <>
      <mesh
        ref={spillRef}
        geometry={quad}
        position={position}
        quaternion={quaternion}
        renderOrder={1}
      >
        <shaderMaterial
          {...materialProps}
          uniforms={spillUniforms}
          vertexShader={spillVertexShader}
          fragmentShader={spillFragmentShader}
        />
      </mesh>
      <mesh
        ref={lensRef}
        geometry={quad}
        position={position}
        frustumCulled={false}
      >
        <shaderMaterial
          {...materialProps}
          uniforms={lensUniforms}
          vertexShader={lensVertexShader}
          fragmentShader={lensFragmentShader}
        />
      </mesh>
    </>
  );
}
