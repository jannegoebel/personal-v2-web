import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useEffectEvent, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Landmark, Landmarks } from "../jannegram";
import { getFacing, latLonToVector3, MARKER_ALTITUDE } from "./_utils";

/** How close the pointer has to be to a marker, in pixels. */
const HIT_RADIUS = 22;

/** A hovered marker lets go a bit later, so it doesn't flicker at the edge. */
const KEEP_RADIUS = 28;

/** How far the pointer may travel between press and release to still count as a click. */
const CLICK_DISTANCE = 5;

/** Markers closer to the horizon than this have mostly faded out, see `getFacing`. */
const MIN_FACING = 0.25;

type Point = { x: number; y: number };
type Options = {
  landmarks: Landmarks;
  hover: string | null;
  onHover: (id: string | null) => void;
  onSelect: (landmark: Landmark) => void;
};

/**
 * Picks the marker nearest to the pointer on screen. Unlike raycasting the meshes, the
 * target size doesn't depend on how a marker is drawn, and markers behind the globe are
 * never picked.
 */
export function useMarkerPicking({
  landmarks,
  hover,
  onHover,
  onSelect,
}: Options) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  // The same element the orbit controls listen on. They capture the pointer on it, so
  // its children don't receive any events during a drag.
  const element = useThree(
    (state) =>
      (state.events.connected as HTMLElement | undefined) ??
      state.gl.domElement,
  );

  const pointerRef = useRef<Point | null>(null);
  const pressRef = useRef<Point | null>(null);
  const draggingRef = useRef(false);

  const targets = useMemo(
    () =>
      landmarks.map((landmark) => ({
        landmark,
        direction: latLonToVector3(
          landmark.location.latitude,
          landmark.location.longitude,
        ),
      })),
    [landmarks],
  );

  function pick(point: Point): Landmark | null {
    const projected = new THREE.Vector3();
    let nearest: Landmark | null = null;
    let nearestDistance = Infinity;

    for (const { landmark, direction } of targets) {
      if (getFacing(direction, camera) < MIN_FACING) continue;

      projected
        .copy(direction)
        .multiplyScalar(MARKER_ALTITUDE)
        .project(camera);

      const distance = Math.hypot(
        ((projected.x + 1) / 2) * size.width - point.x,
        ((1 - projected.y) / 2) * size.height - point.y,
      );
      const reach = landmark.id === hover ? KEEP_RADIUS : HIT_RADIUS;

      if (distance < reach && distance < nearestDistance) {
        nearest = landmark;
        nearestDistance = distance;
      }
    }

    return nearest;
  }

  // Runs every frame, because the globe also moves below a resting pointer.
  useFrame(() => {
    const picked =
      pointerRef.current == null || draggingRef.current
        ? null
        : pick(pointerRef.current);
    const id = picked?.id ?? null;

    if (id !== hover) onHover(id);
  });

  const handlePointerDown = useEffectEvent(
    (event: PointerEvent, point: Point) => {
      // A second finger or another mouse button is a gesture, never a click.
      if (!event.isPrimary || event.button !== 0) {
        draggingRef.current = true;
        return;
      }

      draggingRef.current = false;
      pressRef.current = point;
    },
  );

  const handlePointerMove = useEffectEvent(
    (event: PointerEvent, point: Point) => {
      if (!event.isPrimary) return;

      // Touch has no hover.
      pointerRef.current = event.pointerType === "touch" ? null : point;

      const press = pressRef.current;
      if (press == null) return;
      if (Math.hypot(point.x - press.x, point.y - press.y) > CLICK_DISTANCE) {
        draggingRef.current = true;
      }
    },
  );

  const handlePointerUp = useEffectEvent(
    (event: PointerEvent, point: Point) => {
      if (!event.isPrimary) return;

      const isClick = pressRef.current != null && !draggingRef.current;
      pressRef.current = null;
      draggingRef.current = false;
      if (!isClick) return;

      const picked = pick(point);
      if (picked != null) onSelect(picked);
    },
  );

  useEffect(() => {
    function getPoint(event: PointerEvent): Point {
      const bounds = element.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    }
    function down(event: PointerEvent) {
      handlePointerDown(event, getPoint(event));
    }
    function move(event: PointerEvent) {
      handlePointerMove(event, getPoint(event));
    }
    function up(event: PointerEvent) {
      handlePointerUp(event, getPoint(event));
    }
    function cancel() {
      pointerRef.current = null;
      pressRef.current = null;
      draggingRef.current = false;
    }
    function leave() {
      pointerRef.current = null;
    }

    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", cancel);
    element.addEventListener("pointerleave", leave);

    return () => {
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", cancel);
      element.removeEventListener("pointerleave", leave);
    };
  }, [element]);
}
