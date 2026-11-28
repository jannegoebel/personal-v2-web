import * as THREE from "three";
import type { Landmarks } from "../jannegram";

export const FOV = 50;

/** How far the globe rises up the canvas, as a fraction of the canvas height. */
const DOME_HEIGHT_DEFAULT = 0.5;
const DOME_HEIGHT_MAX = 1;

// A taller dome needs a closer camera, so the default framing is the far end of the range.
export const MAX_DISTANCE = getCameraDistance(DOME_HEIGHT_DEFAULT, FOV);
export const MIN_DISTANCE = getCameraDistance(DOME_HEIGHT_MAX, FOV);

/** Distance of a marker to the globe's centre, just above the surface. */
export const MARKER_ALTITUDE = 1.004;

export function latLonToVector3(lat: number, lon: number, radius = 1) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);

  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

/**
 * Camera distance at which the globe's silhouette rises `domeHeight` times the canvas
 * height above the canvas' bottom edge.
 *
 * Assumes a bottom anchored camera (see `BottomAnchor` in `_canvas.tsx`): the globe's
 * centre sits on the bottom edge, so the visible dome is exactly the silhouette's radius.
 */
export function getCameraDistance(
  domeHeight: number,
  fov: number,
  radius = 1,
): number {
  const halfFov = THREE.MathUtils.degToRad(fov) / 2;
  const silhouetteAngle = Math.atan(2 * domeHeight * Math.tan(halfFov));

  return radius / Math.sin(silhouetteAngle);
}

export function getCenterCameraPosition(
  landmarks: Landmarks,
  distance: number,
  yOffset = 0.4,
): THREE.Vector3 {
  // An empty list has no centre to average, so fall back to (0, 0).
  const length = landmarks.length || 1;

  const latitude =
    landmarks.reduce((acc, mark) => acc + mark.location.latitude, 0) / length;
  const longitude =
    landmarks.reduce((acc, mark) => acc + mark.location.longitude, 0) / length;

  const centerPoint = latLonToVector3(latitude, longitude);

  // The offset tilts the camera below the landmarks' centre, which lifts them off the
  // bottom edge and into the visible dome.
  return new THREE.Vector3(centerPoint.x, centerPoint.y - yOffset, centerPoint.z)
    .normalize()
    .multiplyScalar(distance);
}

/**
 * How far a point on the globe is turned towards the camera, from 0 at the horizon and
 * beyond to 1 a little inside of it.
 */
export function getFacing(
  direction: THREE.Vector3,
  camera: THREE.Camera,
): number {
  const distance = camera.position.length();
  const horizon = 1 / distance;

  return THREE.MathUtils.clamp(
    (direction.dot(camera.position) / distance - horizon) / 0.12,
    0,
    1,
  );
}

/** Size of a screen pixel in world units, at the given distance to the camera. */
export function getWorldUnitsPerPixel(
  distance: number,
  canvasHeight: number,
): number {
  const halfFov = THREE.MathUtils.degToRad(FOV) / 2;

  return (2 * Math.tan(halfFov) * distance) / canvasHeight;
}
