import { STAGE_COORDINATES } from '../contracts';

export const { masterArtWidth: MENU_WIDTH, masterArtHeight: MENU_HEIGHT } = STAGE_COORDINATES;
export const MENU_KNOB = { x: 694, y: 433 };
export const HAND_PIVOT = { x: 945, y: 420 };
export const HAND_SCALE = 0.17;
export const HAND_SIZE = 1254;

export const OPENING = {
  approach: 200,
  approachEnd: 1630,
  reach: 1560,
  contact: 2280,
  cut: 2600,
  blackout: 520,
  fade: 800,
};

const idleZoom = 1.05;
export const CENTER_CAMERA = {
  x: (1 - idleZoom) * MENU_WIDTH / 2,
  y: (1 - idleZoom) * MENU_HEIGHT / 2,
  zoom: idleZoom,
  rotation: 0,
};

const closeZoom = 2.7;
const closeCamera = { x: 400 - MENU_KNOB.x * closeZoom, y: 610 - MENU_KNOB.y * closeZoom };
const mix = (from: number, to: number, fraction: number) => from + (to - from) * fraction;
export const clampUnit = (fraction: number) => Math.max(0, Math.min(1, fraction));

export function ease(fraction: number) {
  const x = clampUnit(fraction);
  return x * x * (3 - 2 * x);
}

export function approachCamera(from: typeof CENTER_CAMERA, elapsed: number) {
  const p = ease((elapsed - OPENING.approach) / (OPENING.approachEnd - OPENING.approach));
  const bob = 3 * Math.sin(p * Math.PI * 4) * Math.sin(p * Math.PI);
  return {
    x: mix(from.x, closeCamera.x, p),
    y: mix(from.y, closeCamera.y, p) + bob,
    zoom: mix(from.zoom, closeZoom, p),
    rotation: mix(from.rotation, 0, p),
  };
}

export function applyMenuCamera(element: HTMLElement, { x, y, zoom, rotation }: typeof CENTER_CAMERA) {
  element.style.transform = `translate(${x}px, ${y}px) scale(${zoom}) rotate(${rotation}deg)`;
}
