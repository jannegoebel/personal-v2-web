/** Half the size of the marker's quad, in dot radii. Leaves room for the halo. */
const EXTENT = 5;

/** 0 is a crisp glass bead, 1 is fully blurred. */
const SOFTNESS = 0.2;

/** How much an idle marker blends into the globe, from 0 (opaque) to 1 (barely there). */
const IDLE_BLEND = 0.25;

const float = (value: number) => value.toFixed(4);

/**
 * Draws the quad facing the camera at a size in screen pixels, so a marker stays the same
 * size and shape wherever it sits on the globe.
 */
export const lensVertexShader = /* glsl */ `
  uniform float uRadius;
  uniform vec2 uViewport;
  varying vec2 vPoint;

  void main() {
    vPoint = position.xy * ${float(EXTENT)};

    vec4 center = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    center.xy += vPoint * uRadius * 2.0 / uViewport * center.w;
    gl_Position = center;
  }
`;

/**
 * A convex bead with a halo. `uGlow` runs from 0 (idle) over 1 (hover) to 2 (active).
 * Colors are written as sRGB with premultiplied alpha.
 */
export const lensFragmentShader = /* glsl */ `
  uniform float uGlow;
  uniform float uFade;
  uniform float uTime;
  varying vec2 vPoint;

  const float SOFTNESS = ${float(SOFTNESS)};
  const float IDLE_BLEND = ${float(IDLE_BLEND)};

  const vec3 ORANGE = vec3(1.0, 0.412, 0.0);
  const vec3 AMBER = vec3(1.0, 0.62, 0.2);
  const vec3 PEACH = vec3(1.0, 0.84, 0.655);
  const vec3 HOT = vec3(1.0, 0.965, 0.9);

  /** Blends between a value for idle, hover and active. */
  float byState(float idle, float hovered, float selected) {
    return mix(mix(idle, hovered, min(uGlow, 1.0)), selected, max(uGlow - 1.0, 0.0));
  }

  void main() {
    float radius = length(vPoint);
    float pixel = fwidth(radius);
    float outside = max(radius - 1.0, 0.0);
    float rest = IDLE_BLEND * (1.0 - smoothstep(0.0, 1.0, uGlow));

    // The bead's surface, as if the disc was the front of a sphere.
    float scale = mix(1.0, 1.35, SOFTNESS);
    float depth = sqrt(max(0.0, 1.0 - pow(radius / scale, 2.0)));
    vec3 normal = vec3(vPoint / scale, depth);
    float body = 1.0 - smoothstep(
      1.0 - mix(pixel, 0.8, SOFTNESS),
      1.0 + mix(pixel, 0.35, SOFTNESS),
      radius
    );

    // Light gathering inside the bead, opposite of the highlight.
    vec3 gatherDirection = normalize(mix(
      vec3(0.4, -0.6, 0.45),
      vec3(-0.3, 0.4, 0.85),
      smoothstep(0.0, 0.6, SOFTNESS)
    ));
    float gathered = smoothstep(mix(0.25, -0.35, SOFTNESS), 1.0, dot(normal, gatherDirection));
    vec3 color = mix(vec3(0.10, 0.03, 0.0), vec3(0.32, 0.09, 0.0), depth);
    color += vec3(0.34, 0.12, 0.01) * SOFTNESS;
    color += ORANGE * gathered * (0.45 + 0.35 * uGlow);
    color += AMBER * gathered * gathered * (0.18 + 0.3 * uGlow);

    // The core heats up towards the active state.
    vec3 core = mix(ORANGE, mix(AMBER, HOT, smoothstep(0.8, 2.0, uGlow)), smoothstep(0.3, 1.0, depth));
    color = mix(color, core, smoothstep(0.0, 1.0, depth) * min(0.5 * uGlow, 0.95));

    float rim = pow(1.0 - depth, mix(2.2, 1.6, SOFTNESS));
    color += mix(ORANGE, PEACH, 0.25 + 0.2 * uGlow) * rim * (0.75 + 0.2 * uGlow) * mix(1.0, 0.3, SOFTNESS);

    vec3 light = normalize(vec3(-0.45, 0.62, 0.64));
    float highlight = pow(max(reflect(-light, normal).z, 0.0), mix(26.0, 4.0, SOFTNESS));
    color += vec3(1.0, 0.82, 0.6) * highlight * mix(0.7, 0.06, smoothstep(0.0, 0.7, SOFTNESS));

    color = mix(color, color * vec3(0.82, 0.74, 0.68), rest);
    float alpha = 1.0 - rest * mix(0.45, 0.8, smoothstep(0.2, 1.0, depth));

    float breathe = 1.0 + 0.07 * sin(uTime * 2.2) * smoothstep(1.0, 2.0, uGlow);
    float halo = byState(0.22, 0.42, 0.75) * exp(-outside * byState(3.0, 1.8, 1.0)) * breathe;
    halo *= 1.0 - 0.85 * rest;
    halo *= 1.0 - smoothstep(${float(EXTENT * 0.35)}, ${float(EXTENT * 0.96)}, radius);
    halo *= 1.0 - body;

    // A faint shadow around the bead, and a partly opaque halo, keep the marker readable
    // on snow and deserts.
    float shadow = mix(0.35, 0.16, SOFTNESS) * (1.0 - 0.7 * IDLE_BLEND * (1.0 - min(uGlow, 1.0)));
    shadow *= exp(-outside * 5.0) * (1.0 - body) * max(0.0, 1.0 - 0.5 * uGlow);

    vec4 bead = vec4(clamp(color, 0.0, 1.0) * alpha, alpha) * body;
    vec4 surrounding = vec4(ORANGE * halo, halo * 0.72 + shadow * (1.0 - halo));

    gl_FragColor = (bead + surrounding * (1.0 - body)) * uFade;
  }
`;

export const spillVertexShader = /* glsl */ `
  varying vec2 vPoint;

  void main() {
    vPoint = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** The light a marker spills onto the ground. */
export const spillFragmentShader = /* glsl */ `
  uniform float uGlow;
  uniform float uFade;
  varying vec2 vPoint;

  void main() {
    float radius = length(vPoint);
    float light = exp(-radius * radius * 5.0) * (0.1 + 0.12 * uGlow + 0.136 * uGlow * uGlow);
    light *= 1.0 - smoothstep(0.85, 1.0, radius);

    gl_FragColor = vec4(vec3(1.0, 0.45, 0.05) * light, light * 0.6) * uFade;
  }
`;
