import {ISO_CONFIG} from './config';
import {FacingDirection, GridPoint} from './types';

/**
 * Converts 2:1 dimetric grid coordinates (gx, gy) into logical canvas pixel coordinates.
 * (0, 0) is the top diamond vertex; +gx goes down-right (SE), +gy goes down-left (SW).
 */
export function gridToScreen(gx: number, gy: number): {x: number; y: number} {
  const halfW = ISO_CONFIG.TILE_W / 2;
  const halfH = ISO_CONFIG.TILE_H / 2;
  return {
    x: ISO_CONFIG.ORIGIN_X + (gx - gy) * halfW,
    y: ISO_CONFIG.ORIGIN_Y + (gx + gy) * halfH,
  };
}

/**
 * Converts screen-space directional vector (dx, dy) from WASD input
 * into 2:1 isometric grid space velocity so W moves straight UP on screen,
 * S moves straight DOWN, A moves straight LEFT, and D moves straight RIGHT.
 */
export function screenInputToGridVelocity(sx: number, sy: number): GridPoint {
  if (sx === 0 && sy === 0) return {x: 0, y: 0};

  // Inverse of:
  // screenDx = (dgx - dgy) * 32
  // screenDy = (dgx + dgy) * 16
  // => dgx ~ sx / 2 + sy
  // => dgy ~ -sx / 2 + sy
  // Normalize in screen space first so diagonal screen movement has unit screen speed.
  const sLen = Math.hypot(sx, sy);
  const nsx = sx / sLen;
  const nsy = sy / sLen;

  // Map unit screen vector into grid space scaled for pleasant perceived speed
  const gx = nsx * 0.65 + nsy * 0.95;
  const gy = -nsx * 0.65 + nsy * 0.95;
  return {x: gx, y: gy};
}

export function gridVectorToFacing(dx: number, dy: number, fallback: FacingDirection): FacingDirection {
  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return fallback;
  // Determine dominant isometric cardinal direction
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? 'SE' : 'NW';
  }
  return dy > 0 ? 'SW' : 'NE';
}

export function gridDistance(a: GridPoint, b: GridPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Depth sorting key in 2:1 isometric projection:
 * objects further down-screen (higher gx + gy) draw on top.
 */
export function isoDepth(gx: number, gy: number, bias = 0): number {
  return gx + gy + bias;
}
