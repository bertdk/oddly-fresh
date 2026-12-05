import {
  ChefAppearance,
  CrateIngredient,
  CustomerAppearance,
  FacingDirection,
  IngredientId,
  PizzaBakeState,
} from '../game/types';
import {
  createLabelIconCanvas,
  createShearedPlacardCanvas,
  ingredientIdToLabelKey,
} from './ingredientLabels';

export interface PixelSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  anchorX: number;
  anchorY: number;
}

const OUTLINE = '#2b1d19';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

/**
 * Draws an isometric box prism with top diamond and left/right vertical faces.
 */
function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  halfW: number,
  halfH: number,
  height: number,
  topColor: string,
  topHighlight: string,
  leftColor: string,
  rightColor: string,
  borderColor = OUTLINE,
) {
  // Top diamond
  for (let dy = -halfH; dy <= halfH; dy++) {
    const span = Math.floor(halfW * (1 - Math.abs(dy) / halfH));
    for (let dx = -span; dx <= span; dx++) {
      const isEdge = Math.abs(dx) >= span - 1 || Math.abs(dy) === halfH;
      if (isEdge) {
        px(ctx, cx + dx, topY + dy, borderColor);
      } else if (dx < 0 && dy < 0) {
        px(ctx, cx + dx, topY + dy, topHighlight);
      } else {
        px(ctx, cx + dx, topY + dy, topColor);
      }
    }
  }

  // Front-left face (SW) & Front-right face (SE)
  for (let x = -halfW; x <= halfW; x++) {
    const bottomOffset = Math.floor(halfH * (1 - Math.abs(x) / halfW));
    const startY = topY + bottomOffset;
    const isLeft = x < 0;
    const isCenterEdge = x === 0;
    const isOuterEdge = Math.abs(x) >= halfW - 1;
    const faceColor = isLeft ? leftColor : rightColor;

    for (let h = 1; h <= height; h++) {
      const yy = startY + h;
      if (isOuterEdge || isCenterEdge || h === height) {
        px(ctx, cx + x, yy, borderColor);
      } else {
        px(ctx, cx + x, yy, faceColor);
      }
    }
  }
}

export function createFloorTileSprite(kind: 'dining' | 'kitchen' | 'welcome_mat' | 'wait_rug'): PixelSprite {
  const [canvas, ctx] = makeCanvas(64, 32);

  for (let y = 0; y < 32; y++) {
    const row = y < 16 ? y : 31 - y;
    const startX = 32 - (row + 1) * 2;
    const endX = 32 + (row + 1) * 2 - 1;

    for (let x = startX; x <= endX; x++) {
      const dx = x - 32;
      const dy = y - 16;

      // Deterministic subtle organic pixel grain (no grid lines)
      const hash = ((x * 73 + y * 139) ^ (x * y)) & 31;

      if (kind === 'dining') {
        if (hash === 3) {
          px(ctx, x, y, '#c2653e');
        } else if (hash === 19) {
          px(ctx, x, y, '#d9835b');
        } else {
          px(ctx, x, y, '#cf734b');
        }
      } else if (kind === 'kitchen') {
        if (hash === 5) {
          px(ctx, x, y, '#d5ded1');
        } else if (hash === 21) {
          px(ctx, x, y, '#eef2ea');
        } else {
          px(ctx, x, y, '#e2e8dd');
        }
      } else if (kind === 'welcome_mat') {
        if (Math.abs(dx) < 20 && Math.abs(dy) < 10) {
          if (Math.abs(dx) >= 18 || Math.abs(dy) >= 8) {
            px(ctx, x, y, '#e5b869');
          } else {
            px(ctx, x, y, '#9e3329');
          }
        } else {
          px(ctx, x, y, '#cf734b');
        }
      } else {
        // wait_rug
        if (Math.abs(dx) < 22 && Math.abs(dy) < 11) {
          if (Math.abs(dx) >= 20 || Math.abs(dy) >= 9) {
            px(ctx, x, y, '#d9a441');
          } else {
            px(ctx, x, y, '#b24333');
          }
        } else {
          px(ctx, x, y, '#cf734b');
        }
      }
    }
  }

  return {canvas, width: 64, height: 32, anchorX: 32, anchorY: 16};
}

export function createPropSprite(kind: string): PixelSprite {
  const [canvas, ctx] = makeCanvas(68, 86);
  const cx = 34;
  const baseY = 66; // Center of tile diamond on base

  switch (kind) {
    case 'TABLE_DINING': {
      // Wooden pedestal legs
      drawIsoBox(ctx, cx, baseY - 10, 7, 4, 12, '#6f4229', '#8a5637', '#5a331d', '#442514');
      // Table top with red/white Italian checkered cloth
      const topY = baseY - 18;
      drawIsoBox(ctx, cx, topY, 24, 12, 5, '#f8efe0', '#ffffff', '#b83227', '#8f231a');
      // Red/white checker on top diamond
      for (let dy = -10; dy <= 10; dy++) {
        const span = Math.floor(22 * (1 - Math.abs(dy) / 11));
        for (let dx = -span; dx <= span; dx++) {
          const check = ((Math.floor((dx + 24) / 6) + Math.floor((dy + 12) / 3)) & 1) === 0;
          px(ctx, cx + dx, topY + dy, check ? '#c9382b' : '#fbf4e6');
        }
      }
      // Small brass candle + warm flame in center
      px(ctx, cx - 2, topY - 4, OUTLINE, 4, 5);
      px(ctx, cx - 1, topY - 3, '#f5e6c8', 2, 3);
      px(ctx, cx - 1, topY - 5, '#ffb703', 2, 2);
      px(ctx, cx, topY - 6, '#fff3b0', 1, 1);
      break;
    }

    case 'CHAIR_DINING_BACK':
    case 'CHAIR_DINING_SEAT': {
      // Cozy wooden bistro chair with red seat cushion
      const seatY = baseY - 8;
      // Legs
      px(ctx, cx - 8, seatY + 2, OUTLINE, 3, 10);
      px(ctx, cx + 6, seatY + 2, OUTLINE, 3, 10);
      px(ctx, cx - 7, seatY + 2, '#6f4229', 1, 9);
      px(ctx, cx + 7, seatY + 2, '#54301b', 1, 9);
      // Seat
      drawIsoBox(ctx, cx, seatY, 12, 6, 3, '#b83227', '#d9483b', '#6f4229', '#4f2d1a');
      // Backrest (on NE edge for seat, SW edge for back chair)
      if (kind === 'CHAIR_DINING_SEAT') {
        // Backrest towards SW (bottom-left) so customer faces NE towards table
        px(ctx, cx - 10, seatY - 7, OUTLINE, 3, 10);
        px(ctx, cx - 9, seatY - 6, '#875334', 1, 8);
        px(ctx, cx - 1, seatY - 2, OUTLINE, 3, 10);
        px(ctx, cx, seatY - 1, '#6f4229', 1, 8);
        px(ctx, cx - 10, seatY - 7, OUTLINE, 11, 4);
        px(ctx, cx - 9, seatY - 6, '#9c623e', 9, 2);
      } else {
        // Backrest towards NE (top-right)
        px(ctx, cx - 1, seatY - 12, OUTLINE, 3, 11);
        px(ctx, cx + 8, seatY - 8, OUTLINE, 3, 11);
        px(ctx, cx, seatY - 11, '#875334', 1, 9);
        px(ctx, cx + 9, seatY - 7, '#6f4229', 1, 9);
        px(ctx, cx - 1, seatY - 12, OUTLINE, 11, 4);
        px(ctx, cx, seatY - 11, '#9c623e', 9, 2);
      }
      break;
    }

    case 'BENCH_WAITING': {
      drawIsoBox(ctx, cx, baseY - 10, 22, 11, 10, '#a6683f', '#bd7b4f', '#7d4a2b', '#5e351d');
      // Red cushioned pad on bench top
      drawIsoBox(ctx, cx, baseY - 13, 17, 8, 3, '#b83a2d', '#d14b3c', '#8c281e', '#6e1d15');
      break;
    }

    case 'PLANT_OLIVE':
    case 'HERB_PLANTER': {
      // Terracotta pot
      drawIsoBox(ctx, cx, baseY - 12, 12, 6, 12, '#b35737', '#cc6b47', '#9c4427', '#75301a');
      // Soil
      drawIsoBox(ctx, cx, baseY - 12, 9, 4, 1, '#4f3325', '#5e3e2d', '#4f3325', '#4f3325');
      // Lush pixel foliage
      const greens = ['#2f5e34', '#437c47', '#62a359', '#83c26e'];
      const blobs = [
        [0, -24, 9],
        [-7, -20, 6],
        [7, -19, 6],
        [0, -30, 6],
      ];
      for (const [bx, by, r] of blobs) {
        for (let yy = -r; yy <= r; yy++) {
          for (let xx = -r; xx <= r; xx++) {
            const d = xx * xx + yy * yy;
            if (d <= r * r) {
              const isEdge = d >= (r - 1.2) * (r - 1.2);
              const color = isEdge
                ? OUTLINE
                : yy < -1 && xx < 1
                  ? greens[3]
                  : yy < 2
                    ? greens[2]
                    : greens[1];
              px(ctx, cx + bx + xx, baseY + by + yy, color);
            }
          }
        }
      }
      break;
    }

    case 'DIVIDER_WALL': {
      drawIsoBox(ctx, cx, baseY - 22, 28, 14, 22, '#e6d0b1', '#f5e4c8', '#b55b3d', '#8c4128');
      // Brick accent stripes
      for (let i = -20; i <= 20; i += 8) {
        px(ctx, cx + i, baseY - 6 + Math.abs(i) / 2, '#99462b', 4, 2);
      }
      break;
    }

    case 'DIVIDER_MENU': {
      drawIsoBox(ctx, cx, baseY - 24, 28, 14, 24, '#e6d0b1', '#f5e4c8', '#b55b3d', '#8c4128');
      // Menu chalkboard on top
      drawIsoBox(ctx, cx, baseY - 36, 14, 7, 13, '#7d4a2b', '#9c623e', '#26332c', '#1c2621');
      // Tiny chalk lines
      px(ctx, cx - 10, baseY - 30, '#e8e2d0', 6, 1);
      px(ctx, cx - 10, baseY - 27, '#e8e2d0', 4, 1);
      px(ctx, cx + 3, baseY - 29, '#f2b84b', 5, 1);
      break;
    }

    case 'COUNTER_SERVING': {
      // Oak base with crisp cream marble top for serving pizzas
      drawIsoBox(ctx, cx, baseY - 20, 29, 14, 20, '#f4ede1', '#ffffff', '#8f5937', '#6b3f24');
      // Brass trim line
      for (let x = -27; x <= 27; x++) {
        const yy = baseY - 17 + Math.floor(14 * (1 - Math.abs(x) / 29));
        px(ctx, cx + x, yy, '#d9a441');
      }
      break;
    }

    case 'COUNTER_REGISTER': {
      drawIsoBox(ctx, cx, baseY - 20, 29, 14, 20, '#f4ede1', '#ffffff', '#8f5937', '#6b3f24');
      // Brass cash register + order bell
      drawIsoBox(ctx, cx - 2, baseY - 29, 10, 5, 8, '#d49a35', '#f2c15a', '#a87420', '#7d5313');
      // Small silver service bell
      px(ctx, cx + 11, baseY - 24, OUTLINE, 6, 4);
      px(ctx, cx + 12, baseY - 23, '#dce3ea', 4, 2);
      px(ctx, cx + 13, baseY - 25, '#ffffff', 2, 1);
      break;
    }

    case 'PREP_BENCH': {
      // Marble pizza prep station
      drawIsoBox(ctx, cx, baseY - 20, 29, 14, 20, '#efe9df', '#ffffff', '#7e8e7b', '#60705e');
      // Tomato sauce bowl (red) & mozzarella bowl (cream) on back corner
      drawIsoBox(ctx, cx - 12, baseY - 26, 6, 3, 3, '#c83728', '#e64d3d', '#9e7c5a', '#785a3d');
      drawIsoBox(ctx, cx + 10, baseY - 27, 6, 3, 3, '#fff6d6', '#ffffff', '#9e7c5a', '#785a3d');
      // Flour dusting specks in center
      px(ctx, cx - 3, baseY - 21, '#ffffff', 2, 1);
      px(ctx, cx + 2, baseY - 19, '#ffffff', 2, 1);
      break;
    }

    case 'SHELF_INGREDIENTS': {
      drawIsoBox(ctx, cx, baseY - 20, 29, 14, 20, '#a66d43', '#bf8254', '#7d4d2c', '#5e371d');
      // Flour sack
      drawIsoBox(ctx, cx - 9, baseY - 29, 8, 4, 8, '#f0e6d2', '#ffffff', '#cfc1a7', '#a6967c');
      // Tomato cans
      drawIsoBox(ctx, cx + 8, baseY - 28, 5, 3, 7, '#c83728', '#e64d3d', '#a3281b', '#7a1c12');
      break;
    }

    case 'COUNTER_PEEL': {
      drawIsoBox(ctx, cx, baseY - 20, 29, 14, 20, '#e3d8c6', '#f5eee1', '#7e8e7b', '#60705e');
      // Wooden pizza peel resting on top
      drawIsoBox(ctx, cx - 2, baseY - 23, 11, 6, 2, '#c48449', '#db9a5c', '#8c5627', '#6e411a');
      px(ctx, cx + 9, baseY - 27, OUTLINE, 10, 3);
      px(ctx, cx + 10, baseY - 26, '#c48449', 8, 1);
      break;
    }

    case 'STORAGE_DOUGH': {
      // Wooden flour-bag rack with 2:1 sheared isometric Flour placard on visible SW (left) face
      drawIsoBox(ctx, cx, baseY - 23, 26, 13, 23, '#c4935e', '#d9a973', '#8c5a32', '#6b4222');
      // Inner tray recess on top
      drawIsoBox(ctx, cx, baseY - 23, 20, 10, 1, '#9c6c3e', '#b07d4b', '#9c6c3e', '#9c6c3e');
      ctx.drawImage(createShearedPlacardCanvas('flour', 'left'), cx - 23, baseY - 20);
      break;
    }

    case 'STORAGE_SAUCE': {
      // Sage & oak bottle stand with 2:1 sheared isometric Sauce placard on visible SW (left) face
      drawIsoBox(ctx, cx, baseY - 23, 26, 13, 23, '#d8dfd3', '#edf2e9', '#6e806b', '#52614f');
      // Circular bottle cradle ring on top
      drawIsoBox(ctx, cx, baseY - 23, 13, 6, 1, '#7d4a2b', '#9c623e', '#7d4a2b', '#7d4a2b');
      ctx.drawImage(createShearedPlacardCanvas('sauce', 'left'), cx - 23, baseY - 20);
      break;
    }

    case 'CRATE_CHEESE':
    case 'CRATE_MEAT':
    case 'CRATE_SAUSAGE': {
      // Open-top wooden crate with dark interior cavity
      drawIsoBox(ctx, cx, baseY - 23, 26, 13, 23, '#b87d48', '#cf9259', '#8a5429', '#663c1b');
      // Dark crate hollow on top diamond so visible items look recessed inside
      for (let dy = -10; dy <= 10; dy++) {
        const span = Math.floor(20 * (1 - Math.abs(dy) / 11));
        for (let dx = -span; dx <= span; dx++) {
          px(ctx, cx + dx, baseY - 23 + dy, dy < -2 ? '#3d2516' : '#573621');
        }
      }

      // Isometric 2:1 sheared placard placed on the unobstructed camera-facing side of each crate:
      // Cheese sits on back wall (SW/left face visible); Meat & Sausage sit along gx=8 (SE/right face visible)
      if (kind === 'CRATE_CHEESE') {
        ctx.drawImage(createShearedPlacardCanvas('cheese', 'left'), cx - 23, baseY - 20);
      } else if (kind === 'CRATE_MEAT') {
        ctx.drawImage(createShearedPlacardCanvas('meat', 'right'), cx + 4, baseY - 20);
      } else {
        ctx.drawImage(createShearedPlacardCanvas('sausage', 'right'), cx + 4, baseY - 20);
      }
      break;
    }

    case 'OVEN_BRICK': {
      // Iconic brick pizza oven base + dome + chimney + SW arched fire opening
      drawIsoBox(ctx, cx, baseY - 22, 29, 14, 22, '#d4b48c', '#e6c9a3', '#a34832', '#7a311f');
      // Brick dome on top
      drawIsoBox(ctx, cx + 1, baseY - 38, 23, 11, 15, '#c45a3d', '#de7252', '#9e3e28', '#782b19');
      // Stone chimney pipe
      drawIsoBox(ctx, cx + 8, baseY - 54, 6, 3, 16, '#6e6560', '#8a807a', '#574f4b', '#3f3936');
      // Arched oven mouth facing SW (front-left face)
      for (let x = -18; x <= -4; x++) {
        const yBase = baseY - 21 + Math.floor(14 * (1 - Math.abs(x) / 29));
        const archH = Math.abs(x + 11) <= 4 ? 10 : 7;
        for (let h = 0; h <= archH; h++) {
          const yy = yBase - h;
          if (h === archH || x === -18 || x === -4) {
            px(ctx, cx + x, yy, OUTLINE);
          } else {
            px(ctx, cx + x, yy, h < 3 ? '#ff7b29' : '#241614');
          }
        }
      }
      break;
    }

    case 'FIREWOOD_STACK': {
      drawIsoBox(ctx, cx, baseY - 12, 22, 11, 12, '#7d4f32', '#996442', '#5c3620', '#422514');
      // Log ends on front-left face
      for (const [lx, ly] of [
        [-14, -6],
        [-7, -3],
        [-11, -10],
      ]) {
        px(ctx, cx + lx, baseY + ly, OUTLINE, 6, 5);
        px(ctx, cx + lx + 1, baseY + ly + 1, '#deb887', 4, 3);
      }
      break;
    }

    case 'GRINDER_MACHINE': {
      // Stainless & sage kitchen stand
      drawIsoBox(ctx, cx, baseY - 18, 26, 13, 18, '#cfd6cf', '#e9eee8', '#758573', '#566454');
      // Cast-iron grinder body on top
      drawIsoBox(ctx, cx, baseY - 30, 12, 6, 12, '#626870', '#818994', '#4b5057', '#35393f');
      // Copper funnel hopper on top
      drawIsoBox(ctx, cx, baseY - 39, 14, 7, 8, '#c9783b', '#e69453', '#a35b27', '#783f18');
      // Dark hopper opening
      drawIsoBox(ctx, cx, baseY - 39, 9, 4, 1, '#261b18', '#332521', '#261b18', '#261b18');
      // Side crank handle
      px(ctx, cx - 15, baseY - 29, OUTLINE, 5, 3);
      px(ctx, cx - 14, baseY - 28, '#d9a441', 3, 1);
      px(ctx, cx - 16, baseY - 33, OUTLINE, 3, 6);
      px(ctx, cx - 15, baseY - 32, '#c83728', 1, 4);
      // Output socket flange on SW face facing the ingredient collection tray
      px(ctx, cx - 10, baseY - 26, OUTLINE, 6, 6);
      px(ctx, cx - 9, baseY - 25, '#98a1ab', 4, 4);
      px(ctx, cx - 8, baseY - 24, '#261b18', 2, 2);
      break;
    }

    case 'GRINDER_OUTPUT_TRAY': {
      // Stainless collection table beside the grinder
      drawIsoBox(ctx, cx, baseY - 16, 27, 13, 16, '#d9dfe2', '#eef3f5', '#7f8c96', '#5e6b75');
      // Steel collection basin lip on top
      drawIsoBox(ctx, cx, baseY - 16, 21, 10, 1, '#9aa5ad', '#b8c3cc', '#9aa5ad', '#9aa5ad');
      // Front amber indicator strip
      px(ctx, cx - 14, baseY - 7, OUTLINE, 8, 4);
      px(ctx, cx - 13, baseY - 6, '#d9a441', 6, 2);
      break;
    }
  }

  return {canvas, width: 68, height: 86, anchorX: 34, anchorY: 66};
}

/**
 * Reusable modular pizza layer sprite (30x18 isometric ellipse).
 * Layers combine cleanly without needing separate monolithic images per recipe!
 */
export function createPizzaLayerSprite(layer: IngredientId | 'baked_crust'): PixelSprite {
  const [canvas, ctx] = makeCanvas(32, 20);
  const cx = 16;
  const cy = 10;

  if (layer === 'dough') {
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -12; dx <= 12; dx++) {
        const d = (dx * dx) / 144 + (dy * dy) / 36;
        if (d <= 1.0) {
          const isEdge = d > 0.78;
          px(ctx, cx + dx, cy + dy, isEdge ? OUTLINE : d > 0.62 ? '#e3c798' : '#f7e5be');
        }
      }
    }
  } else if (layer === 'sauce') {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -9; dx <= 9; dx++) {
        const d = (dx * dx) / 81 + (dy * dy) / 16;
        if (d <= 0.92) {
          px(ctx, cx + dx, cy + dy, (dx + dy) % 3 === 0 ? '#b3281b' : '#d63929');
        }
      }
    }
  } else if (layer === 'cheese') {
    const blobs = [
      [-4, -1],
      [3, -2],
      [0, 1],
      [-5, 2],
      [5, 1],
      [1, -2],
    ];
    for (const [bx, by] of blobs) {
      px(ctx, cx + bx, cy + by, '#fff8db', 3, 2);
      px(ctx, cx + bx + 1, cy + by, '#f5e1a4', 1, 1);
    }
  } else if (layer === 'meat') {
    const cuts = [
      [-6, -1],
      [4, -1],
      [-1, 2],
      [2, 1],
    ];
    for (const [mx, my] of cuts) {
      px(ctx, cx + mx, cy + my, '#E8505E', 3, 2);
      px(ctx, cx + mx, cy + my, '#F2C896', 1, 1);
      px(ctx, cx + mx + 2, cy + my + 1, '#B8303F', 1, 1);
    }
  } else if (layer === 'sausage') {
    const slices = [
      [-6, -1],
      [3, -2],
      [-1, 2],
      [5, 1],
    ];
    for (const [sx, sy] of slices) {
      px(ctx, cx + sx, cy + sy, '#C9472F', 3, 2);
      px(ctx, cx + sx, cy + sy, '#F5A07F', 2, 1);
      px(ctx, cx + sx + 2, cy + sy + 1, '#8E3A2E', 1, 1);
    }
  } else if (layer === 'baked_crust') {
    // Baked Margherita finish: golden blistered crust + melted bubbly cheese + basil specks
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -12; dx <= 12; dx++) {
        const d = (dx * dx) / 144 + (dy * dy) / 36;
        if (d <= 1.0) {
          if (d > 0.8) {
            px(ctx, cx + dx, cy + dy, OUTLINE);
          } else if (d > 0.56) {
            // Golden-brown crust rim with subtle char spots
            const charSpot = (dx * 7 + dy * 13) % 11 === 0;
            px(ctx, cx + dx, cy + dy, charSpot ? '#8c441c' : '#d6893a');
          } else {
            // Melted golden cheese & tomato peeks
            const tomatoPeek = (dx + dy * 2) % 7 === 0;
            px(ctx, cx + dx, cy + dy, tomatoPeek ? '#c83728' : '#ffd55a');
          }
        }
      }
    }
    // Fresh basil leaf accents
    px(ctx, cx - 3, cy - 1, '#3b8c47', 2, 2);
    px(ctx, cx + 3, cy + 1, '#3b8c47', 2, 2);
    px(ctx, cx, cy - 2, '#4ea85a', 2, 1);
  }

  return {canvas, width: 32, height: 20, anchorX: 16, anchorY: 10};
}

/**
 * Glass tomato sauce bottle with 5 distinct visual fill states matching the tomato label palette:
 * 0 = empty, 1 = nearly empty, 2 = half full, 3 = mostly full, 4 = full.
 */
export function createSauceBottleSprite(fill: 0 | 1 | 2 | 3 | 4): PixelSprite {
  const [canvas, ctx] = makeCanvas(20, 26);
  const cx = 10;
  const baseY = 23;

  // Cork & bottle neck
  px(ctx, cx - 2, baseY - 21, OUTLINE, 4, 3);
  px(ctx, cx - 1, baseY - 20, '#b87a42', 2, 2);
  px(ctx, cx - 3, baseY - 18, OUTLINE, 6, 4);
  px(ctx, cx - 2, baseY - 17, '#c7e5f2', 4, 3);

  // Glass bottle body (outline + translucent glass)
  px(ctx, cx - 5, baseY - 14, OUTLINE, 10, 14);
  px(ctx, cx - 4, baseY - 13, '#bfe0ee', 8, 12);
  px(ctx, cx - 3, baseY - 12, '#e6f6fc', 2, 10);

  // Rich tomato-red sauce liquid fill (0..4 => 0, 2, 5, 8, 11 px tall)
  const liquidHeights = [0, 2, 5, 8, 11];
  const h = liquidHeights[fill];
  if (h > 0) {
    const topY = baseY - 1 - h;
    px(ctx, cx - 4, topY, '#D63A2F', 8, h);
    px(ctx, cx + 1, topY, '#A8281F', 3, h);
    px(ctx, cx - 3, topY, '#F27A6B', 4, 1);
  }

  // Mini cream tomato-emblem label on bottle front so it visually echoes the Sauce crate placard
  px(ctx, cx - 3, baseY - 9, '#2A1A14', 6, 6);
  px(ctx, cx - 2, baseY - 8, '#F6EBD0', 4, 4);
  px(ctx, cx - 1, baseY - 8, '#3E8E41', 2, 1);
  px(ctx, cx - 1, baseY - 7, '#D63A2F', 2, 2);

  // Clear vertical glass glint
  px(ctx, cx - 3, baseY - 12, '#ffffff', 1, 9);

  return {canvas, width: 20, height: 26, anchorX: 10, anchorY: 22};
}

/**
 * Burlap flour/dough sack with 5 distinct visual fill states matching the Flour label sack:
 * 0 = empty (collapsed), 1 = nearly empty, 2 = half full, 3 = mostly full, 4 = full.
 */
export function createDoughBagSprite(fill: 0 | 1 | 2 | 3 | 4): PixelSprite {
  const [canvas, ctx] = makeCanvas(24, 24);
  const cx = 12;
  const baseY = 22;

  if (fill === 0) {
    // Collapsed empty folded amber-tan burlap sack
    px(ctx, cx - 7, baseY - 6, OUTLINE, 14, 6);
    px(ctx, cx - 6, baseY - 5, '#D9823A', 12, 4);
    px(ctx, cx - 6, baseY - 5, '#EDA05A', 4, 2);
    px(ctx, cx - 6, baseY - 3, '#B86A30', 12, 2);
    px(ctx, cx - 3, baseY - 5, '#E8A25C', 6, 1);
    return {canvas, width: 24, height: 24, anchorX: 12, anchorY: 20};
  }

  // Bag expands in height & plumpness from fill 1..4
  const bodyHeights = [0, 7, 10, 13, 15];
  const halfWidths = [0, 6, 7, 7, 8];
  const h = bodyHeights[fill];
  const hw = halfWidths[fill];

  // Warm amber-tan burlap body matching the Flour sack icon
  px(ctx, cx - hw, baseY - h, OUTLINE, hw * 2, h);
  px(ctx, cx - hw + 1, baseY - h + 1, '#D9823A', hw * 2 - 2, h - 2);
  px(ctx, cx - hw + 1, baseY - h + 1, '#EDA05A', 2, h - 3);
  px(ctx, cx + 1, baseY - h + 1, '#B86A30', hw - 2, h - 2);
  px(ctx, cx - hw + 2, baseY - 2, '#B86A30', hw * 2 - 4, 1);

  // Rolled sack collar
  const collarY = baseY - h;
  px(ctx, cx - 5, collarY - 2, OUTLINE, 10, 3);
  px(ctx, cx - 4, collarY - 1, '#E8A25C', 8, 2);

  // Wheat stalk emblem on front matching the Flour label
  if (h >= 9) {
    const wy = baseY - Math.floor(h / 2) - 2;
    px(ctx, cx - 2, wy, '#F4F4EE', 1, 4);
    px(ctx, cx - 3, wy + 1, '#F4F4EE', 3, 1);
    px(ctx, cx + 1, wy + 2, '#F4F4EE', 3, 1);
  }
  // Open white flour mound at top when mostly full or full
  if (fill >= 3) {
    const moundW = fill === 4 ? 8 : 6;
    px(ctx, cx - moundW / 2 - 1, collarY - 4, OUTLINE, moundW + 2, 3);
    px(ctx, cx - moundW / 2, collarY - 3, '#F4F4EE', moundW, 2);
    px(ctx, cx + 1, collarY - 3, '#C9CCD2', Math.max(1, moundW / 2 - 1), 2);
  }

  return {canvas, width: 24, height: 24, anchorX: 12, anchorY: 20};
}

/**
 * Carried ingredient portion sprite (Cheese, Meat, Sausage) matching the 16x16 label icons.
 */
export function createPortionSprite(ingredient: CrateIngredient): PixelSprite {
  const [canvas, ctx] = makeCanvas(16, 16);
  ctx.drawImage(createLabelIconCanvas(ingredientIdToLabelKey(ingredient)), 0, 0);
  return {canvas, width: 16, height: 16, anchorX: 8, anchorY: 8};
}

/**
 * 16x16 Flour sack icon for Grinder Output indicator.
 */
export function createDoughIconSprite(): PixelSprite {
  const [canvas, ctx] = makeCanvas(16, 16);
  ctx.drawImage(createLabelIconCanvas('flour'), 0, 0);
  return {canvas, width: 16, height: 16, anchorX: 8, anchorY: 8};
}

/**
 * 16x16 Tomato sauce icon for Grinder Output indicator.
 */
export function createSauceIconSprite(): PixelSprite {
  const [canvas, ctx] = makeCanvas(16, 16);
  ctx.drawImage(createLabelIconCanvas('sauce'), 0, 0);
  return {canvas, width: 16, height: 16, anchorX: 8, anchorY: 8};
}

/**
 * Crisp baked Margherita pizza icon sized cleanly for the crate-style oven entrance label.
 */
export function createOvenReadyPizzaIconSprite(): PixelSprite {
  const [canvas, ctx] = makeCanvas(16, 10);
  const cx = 8;
  const cy = 5;

  // Isometric baked crust ellipse (15x9)
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -7; dx <= 7; dx++) {
      const d = (dx * dx) / 49 + (dy * dy) / 16;
      if (d <= 1.0) {
        const color = d > 0.72 ? OUTLINE : d > 0.5 ? '#d6893a' : '#c83728';
        px(ctx, cx + dx, cy + dy, color);
      }
    }
  }
  // Golden melted cheese + basil leaves
  px(ctx, cx - 4, cy - 2, '#ffd55a', 8, 4);
  px(ctx, cx - 3, cy - 2, '#fff3b0', 5, 1);
  px(ctx, cx - 2, cy - 1, '#3b8c47', 2, 2);
  px(ctx, cx + 2, cy, '#3b8c47', 2, 1);

  return {canvas, width: 16, height: 10, anchorX: 8, anchorY: 5};
}

/**
 * Crisp crank/turn icon designed to sit natively on a cream crate-style label.
 */
export function createGrinderCrankIconSprite(): PixelSprite {
  const [canvas, ctx] = makeCanvas(12, 12);
  const cx = 6;
  const cy = 6;

  // Dark espresso circular crank arrow
  px(ctx, cx - 3, cy - 4, OUTLINE, 6, 2);
  px(ctx, cx - 4, cy - 2, OUTLINE, 2, 4);
  px(ctx, cx - 3, cy + 2, OUTLINE, 6, 2);
  // Warm brass highlight along top arc
  px(ctx, cx - 2, cy - 3, '#c9783b', 4, 1);
  // Arrowhead on right
  px(ctx, cx + 1, cy - 5, OUTLINE, 2, 4);
  px(ctx, cx + 3, cy - 4, OUTLINE, 1, 2);

  return {canvas, width: 12, height: 12, anchorX: 6, anchorY: 6};
}

/**
 * Generates crisp pixel-art character sprites (Chef or Customer) with facing & pose.
 */
export function createCharacterSprite(options: {
  role: 'chef' | 'customer';
  facing: FacingDirection;
  frame: 0 | 1;
  pose: 'stand' | 'walk' | 'sit';
  holding?: boolean;
  appearance?: CustomerAppearance;
  chefAppearance?: ChefAppearance;
}): PixelSprite {
  const [canvas, ctx] = makeCanvas(36, 52);
  const cx = 18;
  const footY = 44;

  const {role, facing, frame, pose, holding = false, appearance, chefAppearance} = options;
  const bob = pose === 'walk' && frame === 1 ? -1 : 0;
  const sitOffset = pose === 'sit' ? 5 : 0;

  // Soft ground shadow oval
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -8; dx <= 8; dx++) {
      if ((dx * dx) / 64 + (dy * dy) / 9 <= 1) {
        px(ctx, cx + dx, footY + 1 + dy, 'rgba(30, 18, 14, 0.35)');
      }
    }
  }

  const isChef = role === 'chef';
  const skin = isChef ? (chefAppearance?.skinColor ?? '#f5c7a3') : (appearance?.skinColor ?? '#f3c6a5');
  const shirt = isChef ? '#f9f6f0' : (appearance?.shirtColor ?? '#3f72af');
  const shirtShadow = isChef ? '#dcd5c7' : (appearance?.shirtShadow ?? '#2a4f7c');
  const pants = isChef ? '#363b47' : '#3d342f';
  const hair = isChef ? (chefAppearance?.hairColor ?? '#5c3a28') : (appearance?.hairColor ?? '#4b2e20');
  const chefAccent = chefAppearance?.accentColor ?? '#c83728';
  const chefAccentDark = chefAppearance?.accentDark ?? '#a3281b';

  const faceLeft = facing === 'SW' || facing === 'NW';
  const faceBack = facing === 'NE' || facing === 'NW';

  const bodyY = footY - 12 + bob + sitOffset;

  // Legs (tucked if sitting, alternating stride if walking)
  const stride = pose === 'walk' ? (frame === 0 ? 2 : -2) : 0;
  if (pose === 'sit') {
    // Sitting legs tucked forward
    px(ctx, cx - 5, footY - 7, OUTLINE, 10, 6);
    px(ctx, cx - 4, footY - 6, pants, 8, 4);
    px(ctx, cx - 5, footY - 2, '#241a17', 4, 3);
    px(ctx, cx + 1, footY - 2, '#241a17', 4, 3);
  } else {
    // Left leg
    px(ctx, cx - 5, footY - 10 + (stride > 0 ? -1 : 0), OUTLINE, 5, 10);
    px(ctx, cx - 4, footY - 9 + (stride > 0 ? -1 : 0), pants, 3, 7);
    px(ctx, cx - 4, footY - 2 + (stride > 0 ? -1 : 0), '#241a17', 3, 2);
    // Right leg
    px(ctx, cx + 1, footY - 10 + (stride < 0 ? -1 : 0), OUTLINE, 5, 10);
    px(ctx, cx + 2, footY - 9 + (stride < 0 ? -1 : 0), pants, 3, 7);
    px(ctx, cx + 2, footY - 2 + (stride < 0 ? -1 : 0), '#241a17', 3, 2);
  }

  // Torso
  px(ctx, cx - 7, bodyY - 13, OUTLINE, 14, 15);
  px(ctx, cx - 6, bodyY - 12, shirt, 12, 13);
  // Shading on right side
  px(ctx, cx + 2, bodyY - 12, shirtShadow, 4, 13);

  if (isChef) {
    // Distinct chef neckerchief + apron waist sash
    px(ctx, cx - 3, bodyY - 12, chefAccent, 6, 3);
    px(ctx, cx - 1, bodyY - 9, chefAccentDark, 2, 2);
    px(ctx, cx - 6, bodyY - 2, chefAccent, 12, 2);
    px(ctx, cx + 2, bodyY - 2, chefAccentDark, 4, 2);
    // Chef buttons
    if (!faceBack) {
      px(ctx, cx - 1, bodyY - 6, '#8a8275', 1, 1);
      px(ctx, cx - 1, bodyY - 4, '#8a8275', 1, 1);
    }
  }

  // Arms
  if (holding) {
    // Arms reaching forward to hold pizza
    const armDx = faceLeft ? -9 : 5;
    px(ctx, cx + armDx, bodyY - 10, OUTLINE, 5, 6);
    px(ctx, cx + armDx + 1, bodyY - 9, shirt, 3, 4);
  } else {
    const swing = pose === 'walk' ? (frame === 0 ? 1 : -1) : 0;
    px(ctx, cx - 9, bodyY - 11 + swing, OUTLINE, 3, 10);
    px(ctx, cx - 8, bodyY - 10 + swing, shirt, 2, 7);
    px(ctx, cx - 8, bodyY - 3 + swing, skin, 2, 2);

    px(ctx, cx + 6, bodyY - 11 - swing, OUTLINE, 3, 10);
    px(ctx, cx + 7, bodyY - 10 - swing, shirtShadow, 2, 7);
    px(ctx, cx + 7, bodyY - 3 - swing, skin, 2, 2);
  }

  // Head
  const headY = bodyY - 25;
  px(ctx, cx - 6, headY, OUTLINE, 12, 12);
  px(ctx, cx - 5, headY + 1, skin, 10, 10);

  // Hair
  if (faceBack) {
    px(ctx, cx - 5, headY + 1, hair, 10, 9);
  } else {
    px(ctx, cx - 5, headY + 1, hair, 10, 3);
    // Eyes
    const eyeOffset = faceLeft ? -2 : 1;
    px(ctx, cx - 2 + eyeOffset, headY + 6, OUTLINE, 2, 2);
    px(ctx, cx + 2 + eyeOffset, headY + 6, OUTLINE, 2, 2);
    // Rosy cheeks
    px(ctx, cx - 3 + eyeOffset, headY + 8, '#e89582', 1, 1);
    px(ctx, cx + 3 + eyeOffset, headY + 8, '#e89582', 1, 1);
  }

  // Chef toque hat with distinct team color band
  if (isChef) {
    px(ctx, cx - 6, headY - 8, OUTLINE, 12, 9);
    px(ctx, cx - 5, headY - 7, '#ffffff', 10, 7);
    px(ctx, cx - 7, headY - 6, OUTLINE, 14, 5);
    px(ctx, cx - 6, headY - 5, '#ffffff', 12, 4);
    px(ctx, cx - 5, headY - 2, chefAccent, 10, 2);
  }

  return {canvas, width: 36, height: 52, anchorX: 18, anchorY: 44};
}

export function drawPizzaStackOnContext(
  ctx: CanvasRenderingContext2D,
  sprites: Record<string, PixelSprite>,
  x: number,
  y: number,
  layers: IngredientId[],
  bakeState: PizzaBakeState,
) {
  if (bakeState === 'COOKED') {
    const baked = sprites['pizza_baked'];
    if (baked) {
      ctx.drawImage(baked.canvas, Math.round(x - baked.anchorX), Math.round(y - baked.anchorY));
    }
    if (layers.includes('meat')) {
      const meatLayer = sprites['pizza_meat'];
      if (meatLayer) {
        ctx.drawImage(meatLayer.canvas, Math.round(x - meatLayer.anchorX), Math.round(y - meatLayer.anchorY));
      }
    }
    if (layers.includes('sausage')) {
      const sausageLayer = sprites['pizza_sausage'];
      if (sausageLayer) {
        ctx.drawImage(
          sausageLayer.canvas,
          Math.round(x - sausageLayer.anchorX),
          Math.round(y - sausageLayer.anchorY),
        );
      }
    }
    return;
  }

  for (const layer of layers) {
    const sp = sprites[`pizza_${layer}`];
    if (sp) {
      ctx.drawImage(sp.canvas, Math.round(x - sp.anchorX), Math.round(y - sp.anchorY));
    }
  }
}

/**
 * Cute, non-graphic cartoon representation of a deceased customer slumped in their chair.
 */
export function createDeadCustomerSprite(appearance: CustomerAppearance): PixelSprite {
  const [canvas, ctx] = makeCanvas(36, 52);
  const cx = 18;
  const footY = 44;
  const sitOffset = 6;
  const bodyY = footY - 12 + sitOffset;

  // Ground shadow
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -8; dx <= 8; dx++) {
      if ((dx * dx) / 64 + (dy * dy) / 9 <= 1) {
        px(ctx, cx + dx, footY + 1 + dy, 'rgba(30, 18, 14, 0.35)');
      }
    }
  }

  // Sitting legs
  px(ctx, cx - 5, footY - 7, OUTLINE, 10, 6);
  px(ctx, cx - 4, footY - 6, '#3d342f', 8, 4);

  // Slumped torso
  px(ctx, cx - 7, bodyY - 11, OUTLINE, 14, 13);
  px(ctx, cx - 6, bodyY - 10, appearance.shirtColor, 12, 11);
  px(ctx, cx + 2, bodyY - 10, appearance.shirtShadow, 4, 11);

  // Pale lavender-tinted cartoon face slumped forward
  const headY = bodyY - 21;
  px(ctx, cx - 6, headY, OUTLINE, 12, 11);
  px(ctx, cx - 5, headY + 1, '#c9c2db', 10, 9);
  px(ctx, cx - 5, headY + 1, appearance.hairColor, 10, 3);

  // Cartoon X eyes
  px(ctx, cx - 4, headY + 5, OUTLINE, 1, 1);
  px(ctx, cx - 2, headY + 5, OUTLINE, 1, 1);
  px(ctx, cx - 3, headY + 6, OUTLINE, 1, 1);
  px(ctx, cx - 4, headY + 7, OUTLINE, 1, 1);
  px(ctx, cx - 2, headY + 7, OUTLINE, 1, 1);

  px(ctx, cx + 1, headY + 5, OUTLINE, 1, 1);
  px(ctx, cx + 3, headY + 5, OUTLINE, 1, 1);
  px(ctx, cx + 2, headY + 6, OUTLINE, 1, 1);
  px(ctx, cx + 1, headY + 7, OUTLINE, 1, 1);
  px(ctx, cx + 3, headY + 7, OUTLINE, 1, 1);

  return {canvas, width: 36, height: 52, anchorX: 18, anchorY: 44};
}

/**
 * Horizontal non-graphic cartoon sprite of the exact deceased customer carried across the waiter's arms.
 */
export function createCarriedDeadCustomerSprite(appearance: CustomerAppearance): PixelSprite {
  const [canvas, ctx] = makeCanvas(38, 22);
  const cx = 19;
  const cy = 11;

  // Legs/trousers extending to the right
  px(ctx, cx + 3, cy - 3, OUTLINE, 11, 7);
  px(ctx, cx + 4, cy - 2, '#3d342f', 8, 5);
  // Shoes
  px(ctx, cx + 11, cy - 3, '#241a17', 3, 3);
  px(ctx, cx + 11, cy + 1, '#241a17', 3, 3);

  // Shirt torso in the middle
  px(ctx, cx - 6, cy - 5, OUTLINE, 11, 10);
  px(ctx, cx - 5, cy - 4, appearance.shirtColor, 9, 8);
  px(ctx, cx - 5, cy + 1, appearance.shirtShadow, 9, 3);

  // Pale lavender-tinted head on the left
  px(ctx, cx - 15, cy - 6, OUTLINE, 10, 11);
  px(ctx, cx - 14, cy - 5, '#c9c2db', 8, 9);
  // Hair on top/left of head
  px(ctx, cx - 14, cy - 5, appearance.hairColor, 3, 9);
  px(ctx, cx - 12, cy - 5, appearance.hairColor, 5, 2);

  // Cartoon X eye
  px(ctx, cx - 11, cy - 2, OUTLINE, 1, 1);
  px(ctx, cx - 9, cy - 2, OUTLINE, 1, 1);
  px(ctx, cx - 10, cy - 1, OUTLINE, 1, 1);
  px(ctx, cx - 11, cy, OUTLINE, 1, 1);
  px(ctx, cx - 9, cy, OUTLINE, 1, 1);

  return {canvas, width: 38, height: 22, anchorX: 19, anchorY: 11};
}

/**
 * Autonomous recovery waiter in classic Italian pizzeria attire (white shirt, vest, bow tie, apron).
 */
export function createRecoveryWorkerSprite(options: {
  facing: FacingDirection;
  frame: 0 | 1;
  pose: 'stand' | 'walk';
  carrying: boolean;
}): PixelSprite {
  const [canvas, ctx] = makeCanvas(40, 54);
  const cx = 20;
  const footY = 46;

  const {facing, frame, pose, carrying} = options;
  const bob = pose === 'walk' && frame === 1 ? -1 : 0;
  const faceLeft = facing === 'SW' || facing === 'NW';
  const faceBack = facing === 'NE' || facing === 'NW';

  // Soft ground shadow
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -8; dx <= 8; dx++) {
      if ((dx * dx) / 64 + (dy * dy) / 9 <= 1) {
        px(ctx, cx + dx, footY + 1 + dy, 'rgba(30, 18, 14, 0.35)');
      }
    }
  }

  const skin = '#f2c4a2';
  const shirt = '#faf6ee';
  const vest = '#2f2928';
  const vestShadow = '#211c1b';
  const pants = '#262120';
  const hair = '#3b251c';
  const apron = '#efe9dc';
  const bodyY = footY - 12 + bob;
  const stride = pose === 'walk' ? (frame === 0 ? 2 : -2) : 0;

  // Legs (black dress trousers)
  px(ctx, cx - 5, footY - 10 + (stride > 0 ? -1 : 0), OUTLINE, 5, 10);
  px(ctx, cx - 4, footY - 9 + (stride > 0 ? -1 : 0), pants, 3, 7);
  px(ctx, cx - 4, footY - 2 + (stride > 0 ? -1 : 0), '#141110', 3, 2);

  px(ctx, cx + 1, footY - 10 + (stride < 0 ? -1 : 0), OUTLINE, 5, 10);
  px(ctx, cx + 2, footY - 9 + (stride < 0 ? -1 : 0), pants, 3, 7);
  px(ctx, cx + 2, footY - 2 + (stride < 0 ? -1 : 0), '#141110', 3, 2);

  // Torso (white dress shirt + dark vest + crisp waist apron)
  px(ctx, cx - 7, bodyY - 13, OUTLINE, 14, 15);
  px(ctx, cx - 6, bodyY - 12, vest, 12, 9);
  px(ctx, cx + 2, bodyY - 12, vestShadow, 4, 9);
  if (!faceBack) {
    // White shirt V-front & red bow tie
    px(ctx, cx - 2, bodyY - 12, shirt, 4, 5);
    px(ctx, cx - 3, bodyY - 12, '#c83728', 6, 2);
    px(ctx, cx - 1, bodyY - 11, '#8f2217', 2, 1);
  }
  // White waiter waist apron
  px(ctx, cx - 6, bodyY - 4, apron, 12, 5);
  px(ctx, cx + 2, bodyY - 4, '#d8d0c1', 4, 5);

  // Head
  const headY = bodyY - 25;
  px(ctx, cx - 6, headY, OUTLINE, 12, 12);
  px(ctx, cx - 5, headY + 1, skin, 10, 10);

  if (faceBack) {
    px(ctx, cx - 5, headY + 1, hair, 10, 9);
  } else {
    px(ctx, cx - 5, headY + 1, hair, 10, 3);
    const eyeOffset = faceLeft ? -2 : 1;
    px(ctx, cx - 2 + eyeOffset, headY + 6, OUTLINE, 2, 2);
    px(ctx, cx + 2 + eyeOffset, headY + 6, OUTLINE, 2, 2);
    px(ctx, cx - 3 + eyeOffset, headY + 8, '#e89582', 1, 1);
    px(ctx, cx + 3 + eyeOffset, headY + 8, '#e89582', 1, 1);
  }

  // Arms
  if (carrying) {
    // Both arms reaching forward to cradle the guest
    const armDx = faceLeft ? -9 : 5;
    px(ctx, cx + armDx, bodyY - 10, OUTLINE, 5, 6);
    px(ctx, cx + armDx + 1, bodyY - 9, shirt, 3, 4);
  } else {
    const swing = pose === 'walk' ? (frame === 0 ? 1 : -1) : 0;
    // Left arm
    px(ctx, cx - 9, bodyY - 11 + swing, OUTLINE, 3, 10);
    px(ctx, cx - 8, bodyY - 10 + swing, shirt, 2, 7);
    px(ctx, cx - 8, bodyY - 3 + swing, skin, 2, 2);

    // Right arm holding a small silver serving tray
    px(ctx, cx + 6, bodyY - 11 - swing, OUTLINE, 3, 9);
    px(ctx, cx + 7, bodyY - 10 - swing, shirt, 2, 6);
    px(ctx, cx + 7, bodyY - 4 - swing, skin, 2, 2);
    // Silver tray balanced on hand
    px(ctx, cx + 4, bodyY - 11 - swing, OUTLINE, 10, 3);
    px(ctx, cx + 5, bodyY - 10 - swing, '#dce3ea', 8, 1);
  }

  return {canvas, width: 40, height: 54, anchorX: 20, anchorY: 46};
}

export type InspectorSpritePose =
  | 'stand'
  | 'walk'
  | 'sit'
  | 'eat'
  | 'impatient'
  | 'notes'
  | 'investigate_stand'
  | 'investigate_walk'
  | 'shocked';

/**
 * Generates crisp pixel-art Health Inspector sprites with distinct animations for every state:
 * normal/eating, impatient watch-check, suspicious note-taking, kitchen clipboard investigation, and discovery shock.
 */
export function createInspectorSprite(options: {
  facing: FacingDirection;
  pose: InspectorSpritePose;
  frame: 0 | 1;
}): PixelSprite {
  const [canvas, ctx] = makeCanvas(40, 54);
  const cx = 20;
  const footY = 46;

  const {facing, pose, frame} = options;
  const isWalking = pose === 'walk' || pose === 'investigate_walk';
  const isSeated = pose === 'sit' || pose === 'eat' || pose === 'impatient';
  const bob = isWalking && frame === 1 ? -1 : pose === 'shocked' && frame === 1 ? -1 : 0;
  const sitOffset = isSeated ? 5 : 0;
  const shakeX = pose === 'shocked' ? (frame === 1 ? 1 : -1) : 0;

  // Soft ground shadow oval
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -8; dx <= 8; dx++) {
      if ((dx * dx) / 64 + (dy * dy) / 9 <= 1) {
        px(ctx, cx + dx, footY + 1 + dy, 'rgba(30, 18, 14, 0.35)');
      }
    }
  }

  const skin = '#eec3a3';
  const coat = '#3a4b5e';
  const coatShadow = '#283544';
  const shirt = '#f5f2eb';
  const tie = '#c47b27';
  const pants = '#222831';
  const hair = '#4a3d38';

  const faceLeft = facing === 'SW' || facing === 'NW';
  const faceBack = facing === 'NE' || facing === 'NW';
  const bodyY = footY - 12 + bob + sitOffset;

  // Legs (tap foot in impatient pose, stride in walk poses)
  const stride = isWalking ? (frame === 0 ? 2 : -2) : 0;
  if (isSeated) {
    px(ctx, cx - 5, footY - 7, OUTLINE, 10, 6);
    px(ctx, cx - 4, footY - 6, pants, 8, 4);
    const tapY = pose === 'impatient' && frame === 1 ? -1 : 0;
    px(ctx, cx - 5, footY - 2, '#171a20', 4, 3);
    px(ctx, cx + 1, footY - 2 + tapY, '#171a20', 4, 3);
  } else {
    px(ctx, cx - 5, footY - 10 + (stride > 0 ? -1 : 0), OUTLINE, 5, 10);
    px(ctx, cx - 4, footY - 9 + (stride > 0 ? -1 : 0), pants, 3, 7);
    px(ctx, cx - 4, footY - 2 + (stride > 0 ? -1 : 0), '#171a20', 3, 2);

    px(ctx, cx + 1, footY - 10 + (stride < 0 ? -1 : 0), OUTLINE, 5, 10);
    px(ctx, cx + 2, footY - 9 + (stride < 0 ? -1 : 0), pants, 3, 7);
    px(ctx, cx + 2, footY - 2 + (stride < 0 ? -1 : 0), '#171a20', 3, 2);
  }

  // Torso (official slate trench coat + white shirt + amber tie)
  px(ctx, cx - 7 + shakeX, bodyY - 13, OUTLINE, 14, 15);
  px(ctx, cx - 6 + shakeX, bodyY - 12, coat, 12, 13);
  px(ctx, cx + 2 + shakeX, bodyY - 12, coatShadow, 4, 13);
  if (!faceBack) {
    px(ctx, cx - 2 + shakeX, bodyY - 12, shirt, 4, 7);
    px(ctx, cx - 1 + shakeX, bodyY - 12, tie, 2, 6);
  }

  // Arms & state-specific props (pizza slice / wristwatch / clipboard)
  if (pose === 'shocked') {
    px(ctx, cx - 10 + shakeX, bodyY - 21, OUTLINE, 4, 10);
    px(ctx, cx - 9 + shakeX, bodyY - 20, coat, 2, 7);
    px(ctx, cx - 9 + shakeX, bodyY - 22, skin, 2, 2);

    px(ctx, cx + 6 + shakeX, bodyY - 21, OUTLINE, 4, 10);
    px(ctx, cx + 7 + shakeX, bodyY - 20, coatShadow, 2, 7);
    px(ctx, cx + 7 + shakeX, bodyY - 22, skin, 2, 2);
  } else if (pose === 'eat') {
    const sliceDx = faceLeft ? -8 : 3;
    px(ctx, cx + sliceDx, bodyY - 14 - (frame === 1 ? 1 : 0), OUTLINE, 6, 5);
    px(ctx, cx + sliceDx + 1, bodyY - 13 - (frame === 1 ? 1 : 0), '#ffd55a', 4, 3);
    px(ctx, cx + sliceDx + 1, bodyY - 13 - (frame === 1 ? 1 : 0), '#c83728', 2, 2);
  } else if (pose === 'impatient') {
    px(ctx, cx - 10, bodyY - 15, OUTLINE, 4, 6);
    px(ctx, cx - 9, bodyY - 14, coat, 2, 4);
    px(ctx, cx - 7, bodyY - 15, '#ffd43b', 2, 2);
    px(ctx, cx + 6, bodyY - 11, OUTLINE, 3, 8);
    px(ctx, cx + 7, bodyY - 10, coatShadow, 2, 6);
  } else if (pose === 'notes' || pose === 'investigate_stand' || pose === 'investigate_walk') {
    const boardDx = faceLeft ? -11 : 3;
    const penBounce = frame === 1 ? -1 : 0;
    px(ctx, cx + boardDx, bodyY - 13, OUTLINE, 9, 9);
    px(ctx, cx + boardDx + 1, bodyY - 12, '#9c6234', 7, 7);
    px(ctx, cx + boardDx + 2, bodyY - 11, '#fdf6e9', 5, 5);
    px(ctx, cx + boardDx + 3, bodyY - 12, '#b8b0a4', 3, 1);
    px(ctx, cx + boardDx + 3 + (frame === 1 ? 1 : 0), bodyY - 9 + penBounce, '#c83728', 2, 1);
  } else {
    const swing = isWalking ? (frame === 0 ? 1 : -1) : 0;
    px(ctx, cx - 9, bodyY - 11 + swing, OUTLINE, 3, 10);
    px(ctx, cx - 8, bodyY - 10 + swing, coat, 2, 7);
    px(ctx, cx - 8, bodyY - 3 + swing, skin, 2, 2);

    px(ctx, cx + 6, bodyY - 11 - swing, OUTLINE, 3, 10);
    px(ctx, cx + 7, bodyY - 10 - swing, coatShadow, 2, 7);
    px(ctx, cx + 7, bodyY - 3 - swing, skin, 2, 2);
  }

  // Head
  const headY = bodyY - 25;
  px(ctx, cx - 6 + shakeX, headY, OUTLINE, 12, 12);
  px(ctx, cx - 5 + shakeX, headY + 1, pose === 'shocked' ? '#f2a499' : skin, 10, 10);

  if (faceBack) {
    px(ctx, cx - 5 + shakeX, headY + 1, hair, 10, 9);
  } else {
    px(ctx, cx - 5 + shakeX, headY + 1, hair, 10, 3);
    const eyeOffset = faceLeft ? -2 : 1;
    if (pose === 'shocked') {
      // Furrowed angry eyebrows + intense glaring eyes + wide shouting mouth
      px(ctx, cx - 3 + eyeOffset + shakeX, headY + 4, OUTLINE, 2, 1);
      px(ctx, cx - 1 + eyeOffset + shakeX, headY + 5, OUTLINE, 1, 1);
      px(ctx, cx + 2 + eyeOffset + shakeX, headY + 4, OUTLINE, 2, 1);
      px(ctx, cx + 1 + eyeOffset + shakeX, headY + 5, OUTLINE, 1, 1);

      px(ctx, cx - 3 + eyeOffset + shakeX, headY + 5, '#ffffff', 2, 2);
      px(ctx, cx + 2 + eyeOffset + shakeX, headY + 5, '#ffffff', 2, 2);
      px(ctx, cx - 2 + eyeOffset + shakeX, headY + 6, OUTLINE, 1, 1);
      px(ctx, cx + 2 + eyeOffset + shakeX, headY + 6, OUTLINE, 1, 1);

      px(ctx, cx - 2 + eyeOffset + shakeX, headY + 8, OUTLINE, 4, 3);
      px(ctx, cx - 1 + eyeOffset + shakeX, headY + 9, '#ff8787', 2, 1);
    } else {
      px(ctx, cx - 3 + eyeOffset + shakeX, headY + 5, OUTLINE, 3, 3);
      px(ctx, cx + 1 + eyeOffset + shakeX, headY + 5, OUTLINE, 3, 3);
      px(ctx, cx - 2 + eyeOffset + shakeX, headY + 6, '#dbe9f5', 1, 1);
      px(ctx, cx + 2 + eyeOffset + shakeX, headY + 6, '#dbe9f5', 1, 1);
      px(ctx, cx + eyeOffset + shakeX, headY + 6, OUTLINE, 1, 1);
      px(ctx, cx - 2 + eyeOffset + shakeX, headY + 9, hair, 5, 1);
    }
  }

  // Official peaked Health Inspector cap with gold shield
  px(ctx, cx - 6 + shakeX, headY - 6, OUTLINE, 12, 7);
  px(ctx, cx - 5 + shakeX, headY - 5, '#2b394a', 10, 5);
  px(ctx, cx - 7 + shakeX, headY - 2, OUTLINE, 14, 3);
  px(ctx, cx - 6 + shakeX, headY - 1, '#1a232e', 12, 2);
  if (!faceBack) {
    px(ctx, cx - 1 + shakeX, headY - 4, '#ffd43b', 2, 2);
  }

  return {canvas, width: 40, height: 54, anchorX: 20, anchorY: 46};
}
