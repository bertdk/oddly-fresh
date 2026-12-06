import {
  drawPizzaStackOnContext,
  InspectorSpritePose,
  PixelSprite,
} from '../assets/pixelSprites';
import {spriteRegistry} from '../assets/spriteRegistry';
import {GAME_CONFIG, ISO_CONFIG} from '../game/config';
import {gridToScreen, isoDepth} from '../game/isometric';
import {getLevelConfig} from '../game/levels';
import {
  drawEmptyStockSlash,
  drawPixelDirectionalArrow,
  getActiveTutorialGuidance,
} from '../game/tutorial';
import {
  CarriedItem,
  ChefEntity,
  CustomerEntity,
  GameState,
  InspectorEntity,
  StationEntity,
} from '../game/types';

interface RenderableItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

const WALL_HEIGHT = 44;

function drawBackWalls(
  ctx: CanvasRenderingContext2D,
  elapsedTime: number,
  kitchenSplitX: number,
): void {
  const halfW = ISO_CONFIG.TILE_W / 2;
  const halfH = ISO_CONFIG.TILE_H / 2;

  // NW Wall (along gx = 0, from gy = 0 to gy = GRID_ROWS)
  for (let gy = 0; gy < ISO_CONFIG.GRID_ROWS; gy++) {
    const pTop = gridToScreen(0, gy);
    const pBot = gridToScreen(0, gy + 1);
    // Top-left edge of tile (0, gy) goes from pTop to pBot
    const isDoorTile = gy === 4;

    // Wall body (stucco)
    ctx.fillStyle = '#efe0c6';
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.lineTo(pBot.x, pBot.y - WALL_HEIGHT);
    ctx.lineTo(pTop.x, pTop.y - WALL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Wainscoting lower wood trim
    ctx.fillStyle = '#7f4f32';
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.lineTo(pBot.x, pBot.y - 14);
    ctx.lineTo(pTop.x, pTop.y - 14);
    ctx.closePath();
    ctx.fill();

    // Wall outline
    ctx.strokeStyle = '#2b1d19';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pBot.x, pBot.y);
    ctx.lineTo(pBot.x, pBot.y - WALL_HEIGHT);
    ctx.lineTo(pTop.x, pTop.y - WALL_HEIGHT);
    ctx.closePath();
    ctx.stroke();

    if (isDoorTile) {
      // Cozy wooden pizzeria entrance door with glass window
      const midX = (pTop.x + pBot.x) / 2;
      const midY = (pTop.y + pBot.y) / 2;
      const dx = (pBot.x - pTop.x) * 0.34;
      const dy = (pBot.y - pTop.y) * 0.34;

      ctx.fillStyle = '#5c341f';
      ctx.beginPath();
      ctx.moveTo(midX - dx, midY - dy);
      ctx.lineTo(midX + dx, midY + dy);
      ctx.lineTo(midX + dx, midY + dy - 34);
      ctx.lineTo(midX - dx, midY - dy - 34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#2b1d19';
      ctx.stroke();

      // Warm amber glass pane in door
      ctx.fillStyle = '#ffcf70';
      ctx.beginPath();
      ctx.moveTo(midX - dx * 0.65, midY - dy * 0.65 - 16);
      ctx.lineTo(midX + dx * 0.65, midY + dy * 0.65 - 16);
      ctx.lineTo(midX + dx * 0.65, midY + dy * 0.65 - 30);
      ctx.lineTo(midX - dx * 0.65, midY - dy * 0.65 - 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Small red/cream awning trim above entrance
      ctx.fillStyle = '#c83728';
      ctx.beginPath();
      ctx.moveTo(midX - dx * 1.15, midY - dy * 1.15 - 35);
      ctx.lineTo(midX + dx * 1.15, midY + dy * 1.15 - 35);
      ctx.lineTo(midX + dx * 1.15 + 6, midY + dy * 1.15 - 31);
      ctx.lineTo(midX - dx * 1.15 + 6, midY - dy * 1.15 - 31);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (gy === 2) {
      // Cozy framed wall painting in dining room
      const midX = (pTop.x + pBot.x) / 2;
      const midY = (pTop.y + pBot.y) / 2;
      ctx.fillStyle = '#7d4a2b';
      ctx.fillRect(Math.round(midX - 6), Math.round(midY - 30), 12, 11);
      ctx.fillStyle = '#4e8a57';
      ctx.fillRect(Math.round(midX - 4), Math.round(midY - 28), 8, 7);
    }
  }

  // NE Wall (along gy = 0, from gx = 0 to gx = GRID_COLS)
  for (let gx = 0; gx < ISO_CONFIG.GRID_COLS; gx++) {
    const pLeft = gridToScreen(gx, 0);
    const pRight = gridToScreen(gx + 1, 0);
    const isKitchen = gx >= kitchenSplitX;

    ctx.fillStyle = isKitchen ? '#e5dec9' : '#e3ceb0';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y - WALL_HEIGHT);
    ctx.lineTo(pLeft.x, pLeft.y - WALL_HEIGHT);
    ctx.closePath();
    ctx.fill();

    // Lower tile/wood trim
    ctx.fillStyle = isKitchen ? '#788875' : '#694028';
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y - 14);
    ctx.lineTo(pLeft.x, pLeft.y - 14);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#2b1d19';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pLeft.x, pLeft.y);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.lineTo(pRight.x, pRight.y - WALL_HEIGHT);
    ctx.lineTo(pLeft.x, pLeft.y - WALL_HEIGHT);
    ctx.closePath();
    ctx.stroke();

    // Warm string fairy lights along top wall rim
    if (gx % 2 === 0) {
      const flicker = 0.75 + 0.25 * Math.sin(elapsedTime * 3 + gx);
      const midX = (pLeft.x + pRight.x) / 2;
      const midY = (pLeft.y + pRight.y) / 2 - WALL_HEIGHT + 5;
      ctx.fillStyle = `rgba(255, 215, 110, ${flicker.toFixed(2)})`;
      ctx.fillRect(Math.round(midX - 1), Math.round(midY), 3, 3);
    }
  }

  // Top wall cap strip for finished diorama look
  const topCorner = gridToScreen(0, 0);
  const leftCorner = gridToScreen(0, ISO_CONFIG.GRID_ROWS);
  const rightCorner = gridToScreen(ISO_CONFIG.GRID_COLS, 0);
  ctx.strokeStyle = '#5c3824';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y - WALL_HEIGHT);
  ctx.lineTo(topCorner.x, topCorner.y - WALL_HEIGHT);
  ctx.lineTo(rightCorner.x, rightCorner.y - WALL_HEIGHT);
  ctx.stroke();

  // Floor foundation slab thickness along outer SW & SE edges
  const bottomCorner = gridToScreen(ISO_CONFIG.GRID_COLS, ISO_CONFIG.GRID_ROWS);
  const slabH = 10;

  ctx.fillStyle = '#4a3127';
  ctx.beginPath();
  ctx.moveTo(leftCorner.x, leftCorner.y + halfH - 16);
  ctx.lineTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(bottomCorner.x, bottomCorner.y + slabH);
  ctx.lineTo(leftCorner.x, leftCorner.y + slabH);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#38241c';
  ctx.beginPath();
  ctx.moveTo(bottomCorner.x, bottomCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y);
  ctx.lineTo(rightCorner.x, rightCorner.y + slabH);
  ctx.lineTo(bottomCorner.x, bottomCorner.y + slabH);
  ctx.closePath();
  ctx.fill();

  void halfW;
}

function drawTileHighlight(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  color: string,
  fillAlpha: number,
): void {
  const top = gridToScreen(gx, gy);
  const right = gridToScreen(gx + 1, gy);
  const bottom = gridToScreen(gx + 1, gy + 1);
  const left = gridToScreen(gx, gy + 1);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(top.x, top.y);
  ctx.lineTo(right.x, right.y);
  ctx.lineTo(bottom.x, bottom.y);
  ctx.lineTo(left.x, left.y);
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.globalAlpha = fillAlpha;
  ctx.fill();

  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawActiveChefRing(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  accentColor: string,
  elapsedTime: number,
  ringColor = '#ffd43b',
  fillRgba = 'rgba(255, 212, 59, 0.18)',
): void {
  const center = gridToScreen(gx + 0.5, gy + 0.5);
  const pulse = 1 + 0.08 * Math.sin(elapsedTime * 6);
  const rx = 14 * pulse;
  const ry = 7 * pulse;

  ctx.save();
  // Outer dark rim for contrast against stone tile
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + 1, rx + 1.5, ry + 1, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#1c1311';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Player-colored active ring + subtle inner glow
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + 1, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fillRgba;
  ctx.fill();
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Small inner dot accent in chef color on front edge
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + 1, rx - 3, ry - 1.5, 0, 0, Math.PI * 2);
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.8;
  ctx.stroke();
  ctx.restore();
}

function drawFloorItemTargetRing(
  ctx: CanvasRenderingContext2D,
  gx: number,
  gy: number,
  elapsedTime: number,
  ringColor = '#ffd43b',
  fillRgba = 'rgba(255, 212, 59, 0.25)',
): void {
  const center = gridToScreen(gx + 0.5, gy + 0.5);
  const pulse = 1 + 0.1 * Math.sin(elapsedTime * 7);
  const rx = 12 * pulse;
  const ry = 6 * pulse;

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(center.x, center.y + 1, rx + 1.5, ry + 1, 0, 0, Math.PI * 2);
  ctx.strokeStyle = '#1c1311';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(center.x, center.y + 1, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fillRgba;
  ctx.fill();
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

const CHEST_DIGIT_BITMAPS: Record<1 | 2 | 3, readonly string[]> = {
  1: [
    '.#.',
    '##.',
    '.#.',
    '.#.',
    '###',
  ],
  2: [
    '###',
    '..#',
    '###',
    '#..',
    '###',
  ],
  3: [
    '###',
    '..#',
    '###',
    '..#',
    '###',
  ],
};

function drawChefChestNumber(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  chefNum: 1 | 2 | 3,
): void {
  const rows = CHEST_DIGIT_BITMAPS[chefNum];
  const ix = Math.round(x);
  const iy = Math.round(y);
  ctx.fillStyle = '#2b1d19';
  for (let row = 0; row < rows.length; row++) {
    const line = rows[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === '#') {
        ctx.fillRect(ix + col, iy + row, 1, 1);
      }
    }
  }
}

function drawCarriedItemOnContext(
  ctx: CanvasRenderingContext2D,
  sprites: Record<string, PixelSprite>,
  item: CarriedItem,
  x: number,
  y: number,
  surface: 'counter' | 'floor',
): void {
  if (item.kind === 'pizza') {
    drawPizzaStackOnContext(
      ctx,
      sprites,
      x,
      surface === 'floor' ? y - 4 : y,
      item.pizza.layers,
      item.pizza.bakeState,
    );
    return;
  }

  if (item.kind === 'container') {
    const fill = Math.max(0, Math.min(4, item.container.fill));
    const itemSprite =
      item.container.containerType === 'bottle'
        ? sprites[`bottle_fill_${fill}`]
        : sprites[`bag_fill_${fill}`];
    if (itemSprite) {
      const yOffset = surface === 'floor' ? -2 : 2;
      ctx.drawImage(
        itemSprite.canvas,
        Math.round(x - itemSprite.anchorX),
        Math.round(y + yOffset - itemSprite.anchorY),
      );
    }
    return;
  }

  const pSprite = sprites[`portion_${item.ingredient}`];
  if (pSprite) {
    const yOffset = surface === 'floor' ? -5 : -2;
    ctx.drawImage(
      pSprite.canvas,
      Math.round(x - pSprite.anchorX),
      Math.round(y + yOffset - pSprite.anchorY),
    );
  }
}

function drawPixelBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  bgColor: string,
  borderColor: string,
  textColor: string,
): void {
  ctx.save();
  ctx.font = 'bold 10px "JetBrains Mono", monospace';
  const metrics = ctx.measureText(text);
  const padX = 5;
  const w = Math.ceil(metrics.width + padX * 2);
  const h = 15;
  const rx = Math.round(x - w / 2);
  const ry = Math.round(y - h);

  ctx.fillStyle = borderColor;
  ctx.fillRect(rx - 1, ry - 1, w + 2, h + 2);
  ctx.fillStyle = bgColor;
  ctx.fillRect(rx, ry, w, h);

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, Math.round(x), Math.round(ry + h / 2 + 0.5));
  ctx.restore();
}

function drawOvenProgressBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  progress: number,
  isCooked: boolean,
): void {
  const w = 34;
  const h = 7;
  const rx = Math.round(x - w / 2);
  const ry = Math.round(y);

  ctx.fillStyle = '#2b1d19';
  ctx.fillRect(rx - 1, ry - 1, w + 2, h + 2);
  ctx.fillStyle = '#473028';
  ctx.fillRect(rx, ry, w, h);

  const fillW = Math.round(w * Math.min(1, Math.max(0, progress)));
  ctx.fillStyle = isCooked ? '#8ce99a' : '#ffb703';
  ctx.fillRect(rx, ry, fillW, h);
}

interface MachineLabelFadeState {
  lastElapsedTime: number;
  ovenAlpha: number;
  grinderLoadedAlpha: number;
}

const machineLabelFade: MachineLabelFadeState = {
  lastElapsedTime: 0,
  ovenAlpha: 0,
  grinderLoadedAlpha: 0,
};

function updateMachineLabelFades(state: GameState): void {
  if (
    state.phase === 'START_SCREEN' ||
    state.phase === 'LEVEL_SELECT' ||
    state.elapsedTime < machineLabelFade.lastElapsedTime
  ) {
    machineLabelFade.lastElapsedTime = state.elapsedTime;
    machineLabelFade.ovenAlpha = 0;
    machineLabelFade.grinderLoadedAlpha = 0;
    return;
  }

  const dt = Math.min(0.1, Math.max(0, state.elapsedTime - machineLabelFade.lastElapsedTime));
  machineLabelFade.lastElapsedTime = state.elapsedTime;

  const ovenStation = state.stations.find((s) => s.type === 'PIZZA_OVEN');
  const ovenPizza = ovenStation?.pizza ?? null;
  if (ovenPizza?.bakeState === 'COOKED') {
    machineLabelFade.ovenAlpha = Math.min(1, machineLabelFade.ovenAlpha + dt * 5.0);
  } else if (ovenPizza?.bakeState === 'BAKING') {
    machineLabelFade.ovenAlpha = 0;
  } else {
    machineLabelFade.ovenAlpha = Math.max(0, machineLabelFade.ovenAlpha - dt * 5.5);
  }

  if (state.grinder.status === 'LOADED') {
    machineLabelFade.grinderLoadedAlpha = Math.min(1, machineLabelFade.grinderLoadedAlpha + dt * 5.0);
  } else if (state.grinder.status === 'WORKING') {
    machineLabelFade.grinderLoadedAlpha = 0;
  } else {
    machineLabelFade.grinderLoadedAlpha = Math.max(0, machineLabelFade.grinderLoadedAlpha - dt * 5.5);
  }
}

function getMachineActiveBorderColor(state: GameState, stationId: string): string | null {
  if (state.phase !== 'PLAYING') return null;
  if (state.highlightedPrompt && state.highlightedPrompt.stationId === stationId) {
    return state.highlightedPrompt.canPerform ? '#ffd43b' : '#d99b52';
  }
  if (
    state.gameMode === 'LOCAL_COOP' &&
    state.p2HighlightedPrompt &&
    state.p2HighlightedPrompt.stationId === stationId
  ) {
    return state.p2HighlightedPrompt.canPerform ? '#38bdf8' : '#4a9ab8';
  }
  return null;
}

function drawCrateStyleOutputLabel(
  ctx: CanvasRenderingContext2D,
  icons: PixelSprite[],
  centerX: number,
  centerY: number,
  alpha: number,
  activeBorderColor: string | null,
  slotWidth = 12,
  innerHeight = 12,
): void {
  if (icons.length === 0 || alpha <= 0.01) return;

  const padX = 2;
  const innerW = icons.length * slotWidth + padX * 2;
  const innerH = innerHeight;
  const left = Math.round(centerX - innerW / 2);
  const top = Math.round(centerY - innerH / 2);

  ctx.save();
  ctx.globalAlpha = Math.min(1, Math.max(0, alpha));

  if (activeBorderColor) {
    ctx.fillStyle = '#1c1311';
    ctx.fillRect(left - 2, top - 2, innerW + 4, innerH + 4);
    ctx.fillStyle = activeBorderColor;
    ctx.fillRect(left - 1, top - 1, innerW + 2, innerH + 2);
  } else {
    ctx.fillStyle = '#2b1d19';
    ctx.fillRect(left - 1, top - 1, innerW + 2, innerH + 2);
  }

  ctx.fillStyle = '#fdf6e9';
  ctx.fillRect(left, top, innerW, innerH);
  ctx.fillStyle = '#eadbc3';
  ctx.fillRect(left, top + innerH - 1, innerW, 1);

  for (let i = 0; i < icons.length; i++) {
    const icon = icons[i];
    const slotCenterX = left + padX + i * slotWidth + slotWidth / 2;
    const slotCenterY = top + innerH / 2;
    ctx.drawImage(
      icon.canvas,
      Math.round(slotCenterX - icon.anchorX),
      Math.round(slotCenterY - icon.anchorY),
    );
  }

  ctx.restore();
}

function drawCheeseWedge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  flip: boolean,
): void {
  // 13x9 pixel-art Swiss cheese wedge with outline, sunlit top, golden front face, and holes
  const x0 = Math.round(cx);
  const y0 = Math.round(cy);
  const p = (dx: number, dy: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    const rx = flip ? x0 - dx - w : x0 + dx;
    ctx.fillRect(rx, y0 + dy, w, h);
  };

  // Crisp #2A1A14 silhouette outline
  p(1, -5, 4, 1, '#2A1A14');
  p(-2, -4, 3, 1, '#2A1A14');
  p(5, -4, 1, 2, '#2A1A14');
  p(-5, -3, 3, 1, '#2A1A14');
  p(6, -2, 1, 5, '#2A1A14');
  p(-7, -2, 2, 1, '#2A1A14');
  p(-7, -1, 1, 4, '#2A1A14');
  p(-6, 3, 12, 1, '#2A1A14');

  // Sunlit top beveled triangle (#FBE08A)
  p(1, -4, 4, 1, '#FBE08A');
  p(-2, -3, 7, 1, '#FBE08A');
  p(-5, -2, 11, 1, '#FBE08A');
  p(-6, -1, 12, 1, '#FBE08A');

  // Golden front cut face (#F5B52E) + deeper bottom rim (#D9921E)
  p(-6, 0, 12, 2, '#F5B52E');
  p(-6, 2, 12, 1, '#D9921E');

  // Swiss cheese holes (#DC7F1C) & specular rind dot (#F0C95A)
  p(-2, 0, 2, 2, '#DC7F1C');
  p(2, 1, 2, 1, '#DC7F1C');
  p(2, -2, 2, 1, '#F0C95A');
}

function drawGrinderConnectingTube(
  ctx: CanvasRenderingContext2D,
  trayCenterX: number,
  trayCenterY: number,
  isWorking: boolean,
  elapsedTime: number,
): void {
  // Grinder at (8,5) sits at (+32, -16) relative to Grinder Output tray at (8,6).
  // Grinder SW cast-iron socket is at (trayCenterX + 25, trayCenterY - 39).
  // Tube slopes along the 2:1 isometric axis to an elbow over the tray's NE rim and drops into the basin.
  const grinderShake = isWorking ? (Math.floor(elapsedTime * 24) % 2 === 0 ? -1 : 1) : 0;
  const startX = Math.round(trayCenterX + 25 + grinderShake);
  const startY = Math.round(trayCenterY - 39);
  const elbowX = Math.round(trayCenterX + 11);
  const elbowY = Math.round(trayCenterY - 31);
  const nozzleBottomY = Math.round(trayCenterY - 22);

  // Subtle shadow directly under the spout over the stainless basin
  ctx.fillStyle = 'rgba(28, 19, 17, 0.28)';
  ctx.fillRect(elbowX - 4, nozzleBottomY + 1, 8, 3);

  // 1. Sloped steel tube connecting grinder socket -> elbow
  const steps = Math.max(1, Math.abs(startX - elbowX));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = Math.round(startX + (elbowX - startX) * t);
    const py = Math.round(startY + (elbowY - startY) * t);

    // Dark outline
    ctx.fillStyle = '#261b18';
    ctx.fillRect(px, py - 4, 1, 8);

    // Copper coupling ring near the grinder socket
    if (i >= 1 && i <= 3) {
      ctx.fillStyle = '#e69453';
      ctx.fillRect(px, py - 3, 1, 2);
      ctx.fillStyle = '#c9783b';
      ctx.fillRect(px, py - 1, 1, 3);
      ctx.fillStyle = '#783f18';
      ctx.fillRect(px, py + 2, 1, 1);
    } else {
      ctx.fillStyle = '#b8c3cc';
      ctx.fillRect(px, py - 3, 1, 1);
      ctx.fillStyle = '#8b959e';
      ctx.fillRect(px, py - 2, 1, 3);
      ctx.fillStyle = '#565d63';
      ctx.fillRect(px, py + 1, 1, 2);
    }
  }

  // 2. Grinder-side mounting flange collar
  ctx.fillStyle = '#261b18';
  ctx.fillRect(startX - 1, startY - 5, 4, 10);
  ctx.fillStyle = '#c9783b';
  ctx.fillRect(startX, startY - 4, 2, 8);
  ctx.fillStyle = '#e69453';
  ctx.fillRect(startX, startY - 4, 2, 2);

  // 3. Elbow + vertical drop chute into the stainless collection basin
  const dropHeight = nozzleBottomY - elbowY;
  ctx.fillStyle = '#261b18';
  ctx.fillRect(elbowX - 4, elbowY - 4, 8, dropHeight + 4);

  // Brushed steel elbow & vertical pipe shading
  ctx.fillStyle = '#b8c3cc';
  ctx.fillRect(elbowX - 3, elbowY - 3, 2, dropHeight + 1);
  ctx.fillStyle = '#8b959e';
  ctx.fillRect(elbowX - 1, elbowY - 3, 3, dropHeight + 1);
  ctx.fillStyle = '#565d63';
  ctx.fillRect(elbowX + 2, elbowY - 2, 1, dropHeight);

  // Copper nozzle collar rim & dark open chute mouth
  ctx.fillStyle = '#261b18';
  ctx.fillRect(elbowX - 5, nozzleBottomY - 3, 10, 4);
  ctx.fillStyle = '#c9783b';
  ctx.fillRect(elbowX - 4, nozzleBottomY - 2, 8, 2);
  ctx.fillStyle = '#e69453';
  ctx.fillRect(elbowX - 4, nozzleBottomY - 2, 3, 1);
  ctx.fillStyle = '#1c1311';
  ctx.fillRect(elbowX - 3, nozzleBottomY, 6, 1);

  // 4. Subtle animated flow pulse & falling bits when actively grinding
  if (isWorking) {
    const flowPhase = (elapsedTime * 2.8) % 1;
    const fx = Math.round(startX + (elbowX - startX) * flowPhase);
    const fy = Math.round(startY + (elbowY - startY) * flowPhase);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(fx, fy - 1, 2, 2);

    const dropOffset = Math.floor((elapsedTime * 18) % 4);
    ctx.fillStyle = '#e88272';
    ctx.fillRect(elbowX - 1, nozzleBottomY + dropOffset, 2, 2);
  }
}

function drawOrderBubble(
  ctx: CanvasRenderingContext2D,
  sprites: Record<string, PixelSprite>,
  x: number,
  y: number,
  recipeId = 'margherita',
): void {
  // Compact pixel speech bubble with mini pizza icon
  const w = 26;
  const h = 18;
  const rx = Math.round(x - w / 2);
  const ry = Math.round(y - h);

  ctx.fillStyle = '#2b1d19';
  ctx.fillRect(rx - 1, ry - 1, w + 2, h + 2);
  ctx.fillStyle = '#fff9ed';
  ctx.fillRect(rx, ry, w, h);
  // Little tail
  ctx.fillStyle = '#2b1d19';
  ctx.fillRect(Math.round(x - 2), ry + h, 4, 3);
  ctx.fillStyle = '#fff9ed';
  ctx.fillRect(Math.round(x - 1), ry + h, 2, 2);

  // Mini pixel pizza inside bubble
  const cx = Math.round(x);
  const cy = Math.round(ry + 9);
  ctx.fillStyle = '#d6893a';
  ctx.fillRect(cx - 6, cy - 4, 12, 8);
  ctx.fillStyle = '#c83728';
  ctx.fillRect(cx - 4, cy - 3, 8, 6);
  ctx.fillStyle = '#ffd55a';
  ctx.fillRect(cx - 3, cy - 2, 6, 4);
  if (recipeId === 'meat_pizza') {
    ctx.fillStyle = '#b83227';
    ctx.fillRect(cx - 3, cy - 1, 2, 2);
    ctx.fillRect(cx + 1, cy, 2, 2);
  } else if (recipeId === 'sausage_pizza') {
    ctx.fillStyle = '#8f3b26';
    ctx.fillRect(cx - 3, cy - 1, 2, 2);
    ctx.fillRect(cx + 1, cy - 2, 2, 2);
    ctx.fillStyle = '#f0cfb6';
    ctx.fillRect(cx - 2, cy, 1, 1);
  } else {
    ctx.fillStyle = '#439448';
    ctx.fillRect(cx - 1, cy - 1, 2, 2);
  }
  void sprites;
}

function drawDeadGhostHalo(ctx: CanvasRenderingContext2D, x: number, y: number, elapsedTime: number): void {
  const bob = Math.round(Math.sin(elapsedTime * 4) * 2);
  const cx = Math.round(x);
  const cy = Math.round(y + bob);

  // Cute cartoon halo + floating spirit puff (zero gore)
  ctx.fillStyle = '#2b1d19';
  ctx.fillRect(cx - 7, cy - 3, 14, 5);
  ctx.fillStyle = '#e5dbff';
  ctx.fillRect(cx - 6, cy - 2, 12, 3);
  ctx.fillStyle = '#2b1d19';
  ctx.fillRect(cx - 4, cy - 1, 8, 1);
}

function drawInspectorPatienceBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ins: InspectorEntity,
  elapsedTime: number,
): void {
  const barW = 28;
  const barH = 4;
  const left = Math.round(x - barW / 2) + 2;
  const hy = Math.round(y);
  const ratio = ins.maxPatience > 0 ? Math.min(1, Math.max(0, ins.patience / ins.maxPatience)) : 0;

  // Badge icon box on left matching Normal / Impatient / Suspicious / Discovery
  ctx.fillStyle = '#1c1311';
  ctx.fillRect(left - 7, hy - 1, 6, 6);
  ctx.fillStyle =
    ins.behaviorState === 'DISCOVERY' || ins.patience <= 0
      ? '#ff4d4d'
      : ratio < GAME_CONFIG.INSPECTOR_IMPATIENT_THRESHOLD_RATIO
        ? '#ffa94d'
        : '#51cf66';
  ctx.fillRect(left - 6, hy, 4, 4);

  // Bar background
  ctx.fillStyle = '#1c1311';
  ctx.fillRect(left - 1, hy - 1, barW + 2, barH + 2);
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(left, hy, barW, barH);

  // Fill color reflects remaining patience (green >= 50%, amber < 50%, crimson at 0%/discovery)
  const fillColor =
    ins.behaviorState === 'DISCOVERY'
      ? Math.floor(elapsedTime * 10) % 2 === 0
        ? '#ff3b3b'
        : '#ffd43b'
      : ins.patience <= 0
        ? '#ff4d4d'
        : ratio < GAME_CONFIG.INSPECTOR_IMPATIENT_THRESHOLD_RATIO
          ? '#ffa94d'
          : '#51cf66';
  ctx.fillStyle = fillColor;
  ctx.fillRect(left, hy, Math.round(barW * ratio), barH);

  // 50% Impatient threshold tick
  ctx.fillStyle = '#1c1311';
  ctx.fillRect(left + Math.round(barW * GAME_CONFIG.INSPECTOR_IMPATIENT_THRESHOLD_RATIO), hy, 1, barH);
}

export function renderGameCanvas(ctx: CanvasRenderingContext2D, state: GameState): void {
  spriteRegistry.ensureInitialized();
  const sprites = spriteRegistry.getAll();
  const level = getLevelConfig(state.levelId);
  updateMachineLabelFades(state);

  ctx.imageSmoothingEnabled = false;

  // 1. Cozy espresso backdrop
  ctx.fillStyle = '#1c1311';
  ctx.fillRect(0, 0, ISO_CONFIG.CANVAS_W, ISO_CONFIG.CANVAS_H);

  // Subtle warm radial glow behind pizzeria
  const grad = ctx.createRadialGradient(
    ISO_CONFIG.CANVAS_W * 0.5,
    ISO_CONFIG.CANVAS_H * 0.52,
    40,
    ISO_CONFIG.CANVAS_W * 0.5,
    ISO_CONFIG.CANVAS_H * 0.52,
    360,
  );
  grad.addColorStop(0, '#33221c');
  grad.addColorStop(1, '#1c1311');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, ISO_CONFIG.CANVAS_W, ISO_CONFIG.CANVAS_H);

  // 2. Draw floor tiles (grid 0..9 x 0..7)
  for (let gy = 0; gy < ISO_CONFIG.GRID_ROWS; gy++) {
    for (let gx = 0; gx < ISO_CONFIG.GRID_COLS; gx++) {
      // Tile diamond top-vertex is (gx, gy), center is (gx + 0.5, gy + 0.5)
      const center = gridToScreen(gx + 0.5, gy + 0.5);
      let spriteKey = gx < level.layout.kitchenSplitX ? 'floor_dining' : 'floor_kitchen';
      if (gx === 0 && gy === 4) spriteKey = 'floor_welcome_mat';
      if (gx === 1 && gy === 4) spriteKey = 'floor_wait_rug';

      const tileSprite = sprites[spriteKey];
      if (tileSprite) {
        ctx.drawImage(
          tileSprite.canvas,
          Math.round(center.x - tileSprite.anchorX),
          Math.round(center.y - tileSprite.anchorY),
        );
      }
    }
  }

  // 3. Draw back walls, door, fairy lights & slab foundation
  drawBackWalls(ctx, state.elapsedTime, level.layout.kitchenSplitX);

  // 4. Draw interaction highlights on floor before depth-sorted props
  if (state.phase === 'PLAYING') {
    const promptsToDraw: Array<{
      prompt: NonNullable<GameState['highlightedPrompt']>;
      performColor: string;
      blockedColor: string;
      floorFill: string;
    }> = [];

    if (state.highlightedPrompt) {
      promptsToDraw.push({
        prompt: state.highlightedPrompt,
        performColor: '#ffd43b',
        blockedColor: '#d99b52',
        floorFill: 'rgba(255, 212, 59, 0.25)',
      });
    }
    if (state.gameMode === 'LOCAL_COOP' && state.p2HighlightedPrompt) {
      promptsToDraw.push({
        prompt: state.p2HighlightedPrompt,
        performColor: '#38bdf8',
        blockedColor: '#4a9ab8',
        floorFill: 'rgba(56, 189, 248, 0.25)',
      });
    }

    for (const entry of promptsToDraw) {
      const p = entry.prompt;
      if (p.targetKind === 'STATION') {
        const pulse = 0.22 + 0.1 * Math.sin(state.elapsedTime * 6);
        const color = p.canPerform ? entry.performColor : entry.blockedColor;
        drawTileHighlight(ctx, p.tile.x, p.tile.y, color, pulse);
        if (p.stationType === 'SERVING_COUNTER') {
          const regTile = level.layout.servingRegisterTile;
          drawTileHighlight(ctx, regTile.x, regTile.y, color, pulse * 0.75);
        }
      } else if (p.targetKind === 'FLOOR_ITEM' && p.pos) {
        drawFloorItemTargetRing(
          ctx,
          p.pos.x,
          p.pos.y,
          state.elapsedTime,
          entry.performColor,
          entry.floorFill,
        );
      }
    }
  }

  // 4b. Draw active player floor selection markers beneath feet
  const p1Chef = state.chefs[state.activeChefIndex];
  if (p1Chef) {
    drawActiveChefRing(
      ctx,
      p1Chef.pos.x,
      p1Chef.pos.y,
      p1Chef.appearance.accentColor,
      state.elapsedTime,
      '#ffd43b',
      'rgba(255, 212, 59, 0.18)',
    );
  }
  if (state.gameMode === 'LOCAL_COOP' && state.p2ActiveChefIndex !== null) {
    const p2Chef = state.chefs[state.p2ActiveChefIndex];
    if (p2Chef) {
      drawActiveChefRing(
        ctx,
        p2Chef.pos.x,
        p2Chef.pos.y,
        p2Chef.appearance.accentColor,
        state.elapsedTime,
        '#38bdf8',
        'rgba(56, 189, 248, 0.18)',
      );
    }
  }

  // 5. Collect depth-sorted renderables (props, stations, floor items, chef, customers)
  const renderables: RenderableItem[] = [];
  const stationByTile = new Map<string, StationEntity>();
  for (const st of state.stations) {
    stationByTile.set(`${st.tile.x},${st.tile.y}`, st);
  }

  for (const prop of level.layout.staticProps) {
    const center = gridToScreen(prop.gx + 0.5, prop.gy + 0.5);
    const sprite = sprites[`prop_${prop.kind}`];
    if (!sprite) continue;
    const station = stationByTile.get(`${prop.gx},${prop.gy}`);

    renderables.push({
      depth: isoDepth(prop.gx + 0.5, prop.gy + 0.5, prop.sortBias ?? 0),
      draw: (c) => {
        const isGrinderWorking =
          station?.type === 'GRINDER_STATION' && state.grinder.status === 'WORKING';
        const shakeX = isGrinderWorking ? (Math.floor(state.elapsedTime * 24) % 2 === 0 ? -1 : 1) : 0;

        c.drawImage(
          sprite.canvas,
          Math.round(center.x - sprite.anchorX + shakeX),
          Math.round(center.y - sprite.anchorY),
        );

        // Render pizza or placed item resting on any Prep Counter or Serving Counter
        if (station && (station.type === 'PREP_COUNTER' || station.type === 'SERVING_COUNTER')) {
          if (station.pizza) {
            drawPizzaStackOnContext(c, sprites, center.x, center.y - 21, station.pizza.layers, station.pizza.bakeState);
          } else if (station.placedItem) {
            drawCarriedItemOnContext(c, sprites, station.placedItem, center.x, center.y - 21, 'counter');
          }
        }

        // Render physical Dough Bags (up to 9 stocked on rack, fullest drawn in front)
        if (station && station.type === 'DOUGH_STORAGE') {
          const bags = state.containerStorages.bag.containers;
          if (bags.length > 0) {
            const sorted = [...bags].sort((a, b) => a.fill - b.fill);
            const rackSlots: Array<[number, number]> = [
              [-7, -29],
              [7, -29],
              [-6, -24],
              [0, -22],
            ];
            const visibleCount = Math.min(rackSlots.length, sorted.length);
            const startSlot = rackSlots.length - visibleCount;
            const visibleBags = sorted.slice(sorted.length - visibleCount);
            for (let idx = 0; idx < visibleBags.length; idx++) {
              const bag = visibleBags[idx];
              const [ox, oy] = rackSlots[startSlot + idx];
              const clampedFill = Math.max(0, Math.min(4, bag.fill));
              const bagSprite = sprites[`bag_fill_${clampedFill}`];
              if (bagSprite) {
                c.drawImage(
                  bagSprite.canvas,
                  Math.round(center.x + ox - bagSprite.anchorX),
                  Math.round(center.y + oy - bagSprite.anchorY),
                );
              }
            }
          }
          const isDoughEmpty =
            state.containerStorages.bag.containers.length === 0 ||
            state.containerStorages.bag.containers.every((cnt) => cnt.fill === 0);
          if (isDoughEmpty) {
            drawEmptyStockSlash(c, center.x, center.y, 'left');
          }
        }

        // Render physical Glass Sauce Bottles (up to 9 stocked on rack, fullest drawn in front)
        if (station && station.type === 'SAUCE_STORAGE') {
          const bottles = state.containerStorages.bottle.containers;
          if (bottles.length > 0) {
            const sorted = [...bottles].sort((a, b) => a.fill - b.fill);
            const rackSlots: Array<[number, number]> = [
              [-7, -29],
              [7, -29],
              [-6, -24],
              [0, -22],
            ];
            const visibleCount = Math.min(rackSlots.length, sorted.length);
            const startSlot = rackSlots.length - visibleCount;
            const visibleBottles = sorted.slice(sorted.length - visibleCount);
            for (let idx = 0; idx < visibleBottles.length; idx++) {
              const bottle = visibleBottles[idx];
              const [ox, oy] = rackSlots[startSlot + idx];
              const clampedFill = Math.max(0, Math.min(4, bottle.fill));
              const bottleSprite = sprites[`bottle_fill_${clampedFill}`];
              if (bottleSprite) {
                c.drawImage(
                  bottleSprite.canvas,
                  Math.round(center.x + ox - bottleSprite.anchorX),
                  Math.round(center.y + oy - bottleSprite.anchorY),
                );
              }
            }
          }
          const isSauceEmpty =
            state.containerStorages.bottle.containers.length === 0 ||
            state.containerStorages.bottle.containers.every((cnt) => cnt.fill === 0);
          if (isSauceEmpty) {
            drawEmptyStockSlash(c, center.x, center.y, 'left');
          }
        }

        // Render physical visible items inside Cheese / Meat / Sausage Crates
        if (
          station &&
          (station.type === 'CHEESE_CRATE' ||
            station.type === 'MEAT_CRATE' ||
            station.type === 'SAUSAGE_CRATE')
        ) {
          const ing =
            station.type === 'CHEESE_CRATE'
              ? 'cheese'
              : station.type === 'MEAT_CRATE'
                ? 'meat'
                : 'sausage';
          const count = state.crates[ing].count;
          const visiblePieces = Math.min(6, count);

          if (ing === 'cheese') {
            const wedgePriority: Array<{ox: number; oy: number; flip: boolean}> = [
              {ox: 0, oy: -21, flip: false},
              {ox: -6, oy: -22, flip: true},
              {ox: 6, oy: -22, flip: false},
              {ox: -4, oy: -26, flip: false},
              {ox: 4, oy: -26, flip: true},
              {ox: 0, oy: -29, flip: false},
            ];
            const activeWedges = wedgePriority
              .slice(0, visiblePieces)
              .sort((a, b) => a.oy - b.oy);
            for (const wedge of activeWedges) {
              drawCheeseWedge(c, center.x + wedge.ox, center.y + wedge.oy, wedge.flip);
            }
          } else {
            const portionSprite = sprites[`portion_${ing}`];
            if (portionSprite) {
              const stackPriority: Array<[number, number]> = [
                [0, -21],
                [-6, -22],
                [6, -22],
                [-4, -26],
                [4, -26],
                [0, -29],
              ];
              const activeSlots = stackPriority
                .slice(0, visiblePieces)
                .sort((a, b) => a[1] - b[1]);
              for (const [ox, oy] of activeSlots) {
                c.drawImage(
                  portionSprite.canvas,
                  Math.round(center.x + ox - portionSprite.anchorX),
                  Math.round(center.y + oy - portionSprite.anchorY),
                );
              }
            }
          }

          if (count === 0) {
            const face = station.type === 'CHEESE_CRATE' ? 'left' : 'right';
            drawEmptyStockSlash(c, center.x, center.y, face);
          }
        }

        // Render Grinder Output connecting tube + physical items using the new sprites
        if (station && station.type === 'GRINDER_OUTPUT') {
          drawGrinderConnectingTube(
            c,
            center.x,
            center.y,
            state.grinder.status === 'WORKING',
            state.elapsedTime,
          );

          const out = state.grinderOutput;
          const drawTrayItem = (spriteKey: string, count: number, x: number, y: number) => {
            if (count <= 0) return;
            const itemSprite = sprites[spriteKey];
            if (!itemSprite) return;
            if (count > 1) {
              c.drawImage(
                itemSprite.canvas,
                Math.round(x - 3 - itemSprite.anchorX),
                Math.round(y - 2 - itemSprite.anchorY),
              );
              c.drawImage(
                itemSprite.canvas,
                Math.round(x + 2 - itemSprite.anchorX),
                Math.round(y + 1 - itemSprite.anchorY),
              );
            } else {
              c.drawImage(
                itemSprite.canvas,
                Math.round(x - itemSprite.anchorX),
                Math.round(y - itemSprite.anchorY),
              );
            }
          };

          drawTrayItem('icon_dough', out.dough, center.x - 1, center.y - 24);
          drawTrayItem('icon_sauce', out.sauce, center.x - 13, center.y - 18);
          drawTrayItem('portion_meat', out.meat, center.x + 10, center.y - 15);
          drawTrayItem('portion_sausage', out.sausage, center.x - 1, center.y - 11);
        }

        // Brick Oven: animated flames while baking; static crate-style pizza label at oven entrance when ready
        if (station && station.type === 'PIZZA_OVEN') {
          const mouthX = center.x - 11;
          const mouthY = center.y - 21;

          if (station.pizza?.bakeState === 'BAKING') {
            const flicker = 0.55 + 0.35 * Math.sin(state.elapsedTime * 18);
            const tongue = Math.floor(state.elapsedTime * 14) % 2 === 0 ? 1 : 0;
            // Warm outer flame glow inside oven mouth
            c.fillStyle = `rgba(255, 123, 35, ${flicker.toFixed(2)})`;
            c.fillRect(Math.round(mouthX - 6), Math.round(mouthY - 4), 12, 7);
            // Bright inner flame tongues
            c.fillStyle = '#ffd43b';
            c.fillRect(Math.round(mouthX - 4), Math.round(mouthY - 2 - tongue), 3, 4 + tongue);
            c.fillRect(Math.round(mouthX + 1), Math.round(mouthY - 3 + tongue), 3, 4);
            drawOvenProgressBar(c, center.x, center.y - 62, station.pizza.bakeProgress, false);
          } else if (machineLabelFade.ovenAlpha > 0.01) {
            const readyPizzaIcon = sprites['icon_oven_pizza'];
            if (readyPizzaIcon) {
              drawCrateStyleOutputLabel(
                c,
                [readyPizzaIcon],
                mouthX,
                center.y - 19,
                machineLabelFade.ovenAlpha,
                getMachineActiveBorderColor(state, station.id),
                17,
                12,
              );
            }
          }
        }

        // Grinder states: IDLE, LOADED (static crate-style crank label), WORKING (shake + progress bar)
        if (station && station.type === 'GRINDER_STATION') {
          if (state.grinder.status === 'LOADED') {
            // Cartoon bundle peeking from copper hopper
            c.fillStyle = '#2b1d19';
            c.fillRect(Math.round(center.x - 6), Math.round(center.y - 45), 12, 7);
            c.fillStyle = '#d8c7a8';
            c.fillRect(Math.round(center.x - 5), Math.round(center.y - 44), 10, 5);
          }

          if (state.grinder.status === 'WORKING') {
            // Spinning crank pixel indicator + progress bar
            const spinY = Math.floor(state.elapsedTime * 12) % 2 === 0 ? -34 : -28;
            c.fillStyle = '#ffd43b';
            c.fillRect(Math.round(center.x - 16 + shakeX), Math.round(center.y + spinY), 3, 3);
            drawOvenProgressBar(c, center.x, center.y - 53, state.grinder.progress, false);
          } else if (machineLabelFade.grinderLoadedAlpha > 0.01) {
            const crankIcon = sprites['icon_grinder_crank'];
            if (crankIcon) {
              drawCrateStyleOutputLabel(
                c,
                [crankIcon],
                center.x,
                center.y - 54,
                machineLabelFade.grinderLoadedAlpha,
                getMachineActiveBorderColor(state, station.id),
                12,
                12,
              );
            }
          }
        }
      },
    });
  }

  // Chefs (3 independent chefs rendered at their exact positions)
  for (let chefIdx = 0; chefIdx < state.chefs.length; chefIdx++) {
    const chef = state.chefs[chefIdx];
    const screen = gridToScreen(chef.pos.x + 0.5, chef.pos.y + 0.5);
    const frame: 0 | 1 = chef.isMoving ? (Math.floor(chef.animTimer) % 2 === 0 ? 0 : 1) : 0;
    const pose = chef.isMoving ? 'walk' : 'stand';
    const holdTag = chef.holding ? '_hold' : '';
    const variant = chef.appearance.variantIndex;
    const key = `chef_${variant}_${chef.facing}_${pose}${holdTag}_${frame}`;
    const sprite = sprites[key] ?? sprites[`chef_${variant}_${chef.facing}_${pose}${holdTag}_0`];

    renderables.push({
      depth: isoDepth(chef.pos.x + 0.5, chef.pos.y + 0.5, 0.05),
      draw: (c) => {
        const bobY = pose === 'walk' && frame === 1 ? -1 : 0;
        if (sprite) {
          c.drawImage(sprite.canvas, Math.round(screen.x - sprite.anchorX), Math.round(screen.y - sprite.anchorY));
        }
        if (chefIdx < 3 && (chef.facing === 'SE' || chef.facing === 'SW')) {
          const chestX = chef.facing === 'SW' ? Math.round(screen.x) + 1 : Math.round(screen.x) - 4;
          const chestY = Math.round(screen.y) - 20 + bobY;
          drawChefChestNumber(c, chestX, chestY, (chefIdx + 1) as 1 | 2 | 3);
        }
        if (chef.holding) {
          const holdDx = chef.facing === 'SW' || chef.facing === 'NW' ? -9 : 9;

          if (chef.holding.kind === 'pizza') {
            drawPizzaStackOnContext(
              c,
              sprites,
              screen.x + holdDx,
              screen.y - 19 + bobY,
              chef.holding.pizza.layers,
              chef.holding.pizza.bakeState,
            );
          } else if (chef.holding.kind === 'container') {
            const cont = chef.holding.container;
            const fill = Math.max(0, Math.min(4, cont.fill));
            const itemSprite =
              cont.containerType === 'bottle'
                ? sprites[`bottle_fill_${fill}`]
                : sprites[`bag_fill_${fill}`];
            if (itemSprite) {
              c.drawImage(
                itemSprite.canvas,
                Math.round(screen.x + holdDx - itemSprite.anchorX),
                Math.round(screen.y - 12 + bobY - itemSprite.anchorY),
              );
            }
          } else if (chef.holding.kind === 'portion') {
            const pSprite = sprites[`portion_${chef.holding.ingredient}`];
            if (pSprite) {
              c.drawImage(
                pSprite.canvas,
                Math.round(screen.x + holdDx - pSprite.anchorX),
                Math.round(screen.y - 18 + bobY - pSprite.anchorY),
              );
            }
          }
        }
      },
    });
  }

  // Recovery Waiter
  {
    const rw = state.recoveryWorker;
    const screen = gridToScreen(rw.pos.x + 0.5, rw.pos.y + 0.5);
    const isWalking =
      rw.waypoints.length > 0 &&
      (rw.state === 'IDLE' ||
        rw.state === 'COLLECTING' ||
        rw.state === 'TRANSPORTING' ||
        rw.state === 'RETURNING');
    const frame: 0 | 1 = isWalking ? (Math.floor(rw.animTimer) % 2 === 0 ? 0 : 1) : 0;
    const pose = isWalking ? 'walk' : 'stand';
    const carryTag = rw.carryingCustomer ? '_carry' : '';
    const key = `recovery_${rw.facing}_${pose}${carryTag}_${frame}`;
    const sprite = sprites[key] ?? sprites[`recovery_${rw.facing}_${pose}${carryTag}_0`];

    renderables.push({
      depth: isoDepth(rw.pos.x + 0.5, rw.pos.y + 0.5, 0.045),
      draw: (c) => {
        if (sprite) {
          c.drawImage(sprite.canvas, Math.round(screen.x - sprite.anchorX), Math.round(screen.y - sprite.anchorY));
        }
        if (rw.carryingCustomer) {
          const carriedKey = `carried_dead_customer_${rw.carryingCustomer.appearance.variantIndex}`;
          const carriedSprite = sprites[carriedKey];
          if (carriedSprite) {
            const bobY = pose === 'walk' && frame === 1 ? -1 : 0;
            const offsetX = rw.facing === 'SW' || rw.facing === 'NW' ? -3 : 3;
            c.drawImage(
              carriedSprite.canvas,
              Math.round(screen.x + offsetX - carriedSprite.anchorX),
              Math.round(screen.y - 21 + bobY - carriedSprite.anchorY),
            );
          }
        }
      },
    });
  }

  // Customers (animations & carried pizza preserved; zero floating UI above heads)
  for (const cust of state.customers) {
    const screen = gridToScreen(cust.pos.x + 0.5, cust.pos.y + 0.5);
    const isDead = cust.state === 'DEAD';
    const isSitting = cust.state === 'SITTING_ORDERING' || cust.state === 'WAITING_FOR_FOOD';
    const isWalking =
      cust.state === 'ENTERING' ||
      cust.state === 'WALKING_TO_TABLE' ||
      cust.state === 'WALKING_TO_COUNTER' ||
      cust.state === 'LEAVING';
    const frame: 0 | 1 = isWalking ? (Math.floor(cust.animTimer) % 2 === 0 ? 0 : 1) : 0;
    const pose = isSitting ? 'sit' : isWalking ? 'walk' : 'stand';
    const holdTag = cust.carryingPizza ? '_hold' : '';

    const key = isDead
      ? `dead_customer_${cust.appearance.variantIndex}`
      : `customer_${cust.appearance.variantIndex}_${cust.facing}_${pose}${holdTag}_${frame}`;
    const sprite = isDead
      ? sprites[key]
      : (sprites[key] ?? sprites[`customer_${cust.appearance.variantIndex}_${cust.facing}_${pose}${holdTag}_0`]);

    renderables.push({
      depth: isoDepth(cust.pos.x + 0.5, cust.pos.y + 0.5, 0.04),
      draw: (c) => {
        if (sprite) {
          c.drawImage(sprite.canvas, Math.round(screen.x - sprite.anchorX), Math.round(screen.y - sprite.anchorY));
        }
        if (cust.carryingPizza) {
          const holdDx = cust.facing === 'SW' || cust.facing === 'NW' ? -9 : 9;
          const bobY = pose === 'walk' && frame === 1 ? -1 : 0;
          drawPizzaStackOnContext(
            c,
            sprites,
            screen.x + holdDx,
            screen.y - 19 + bobY,
            cust.carryingPizza.layers,
            cust.carryingPizza.bakeState,
          );
        }

        if (isDead) {
          drawDeadGhostHalo(c, screen.x, screen.y - 42, state.elapsedTime);
        }
      },
    });
  }

  // Health Inspector (distinct character with state-specific poses & cues)
  {
    const ins = state.inspector;
    if (state.inspectorEnabled && ins.hasArrived && ins.locomotionState !== 'LEFT_CLEAN' && ins.locomotionState !== 'OFFSITE') {
      const screen = gridToScreen(ins.pos.x + 0.5, ins.pos.y + 0.5);
      const isWalking = ins.waypoints.length > 0 && ins.behaviorState !== 'DISCOVERY';
      const isSeated =
        ins.locomotionState === 'SITTING_ORDERING' ||
        ins.locomotionState === 'WAITING_FOR_FOOD' ||
        ins.locomotionState === 'EATING';

      let pose: InspectorSpritePose = 'stand';
      if (ins.behaviorState === 'DISCOVERY') {
        pose = 'shocked';
      } else if (ins.locomotionState === 'UPSET_REACTING') {
        pose = 'impatient';
      } else if (
        ins.locomotionState === 'INVESTIGATING_KITCHEN' ||
        ins.locomotionState === 'FOLLOWING_TO_KITCHEN'
      ) {
        pose = isWalking ? 'investigate_walk' : 'investigate_stand';
      } else if (ins.behaviorState === 'SUSPICIOUS' && !isWalking) {
        pose = 'notes';
      } else if (ins.behaviorState === 'IMPATIENT' && !isWalking) {
        pose = 'impatient';
      } else if (ins.locomotionState === 'EATING') {
        pose = 'eat';
      } else if (isWalking) {
        pose = 'walk';
      } else if (isSeated) {
        pose = 'sit';
      }

      const animatedPoses = new Set<InspectorSpritePose>([
        'walk',
        'investigate_walk',
        'eat',
        'impatient',
        'notes',
        'shocked',
      ]);
      const frame: 0 | 1 = animatedPoses.has(pose)
        ? Math.floor(ins.animTimer) % 2 === 0
          ? 0
          : 1
        : 0;
      const key = `inspector_${ins.facing}_${pose}_${frame}`;
      const sprite = sprites[key] ?? sprites[`inspector_${ins.facing}_${pose}_0`];

      renderables.push({
        depth: isoDepth(ins.pos.x + 0.5, ins.pos.y + 0.5, 0.046),
        draw: (c) => {
          if (sprite) {
            c.drawImage(
              sprite.canvas,
              Math.round(screen.x - sprite.anchorX),
              Math.round(screen.y - sprite.anchorY),
            );
          }

          if (ins.carryingPizza && ins.locomotionState === 'RETURNING_TO_TABLE') {
            const holdDx = ins.facing === 'SW' || ins.facing === 'NW' ? -9 : 9;
            const bobY = pose === 'walk' && frame === 1 ? -1 : 0;
            drawPizzaStackOnContext(
              c,
              sprites,
              screen.x + holdDx,
              screen.y - 19 + bobY,
              ins.carryingPizza.layers,
              ins.carryingPizza.bakeState,
            );
          }

          // Overhead patience bar while waiting / following / inspecting
          const showPatienceBar =
            ins.locomotionState === 'WAITING_FOR_FOOD' ||
            ins.locomotionState === 'FOLLOWING_TO_KITCHEN' ||
            ins.locomotionState === 'INVESTIGATING_KITCHEN' ||
            ins.locomotionState === 'UPSET_REACTING' ||
            ins.behaviorState === 'DISCOVERY';
          if (showPatienceBar) {
            drawInspectorPatienceBar(c, screen.x, screen.y - 54, ins, state.elapsedTime);
          }

          const bob = Math.round(Math.sin(state.elapsedTime * 4.5) * 1.5);
          if (ins.behaviorState === 'DISCOVERY') {
            const shoutTxt =
              Math.floor(state.elapsedTime * 4) % 2 === 0 ? 'SHUT IT DOWN!' : 'CLOSED!!';
            drawPixelBadge(
              c,
              screen.x,
              screen.y - 60 + bob,
              shoutTxt,
              '#c83728',
              '#ffd43b',
              '#fff9ed',
            );
          } else if (ins.locomotionState === 'UPSET_REACTING') {
            drawPixelBadge(
              c,
              screen.x,
              screen.y - 60 + bob,
              'TOO SLOW! HMPH!',
              '#d97706',
              '#1c1311',
              '#fff9ed',
            );
          } else if (ins.locomotionState === 'FOLLOWING_TO_KITCHEN') {
            drawPixelBadge(
              c,
              screen.x,
              screen.y - 60 + bob,
              'HEY! WAIT THERE!',
              '#c83728',
              '#1c1311',
              '#fff9ed',
            );
          } else if (ins.locomotionState === 'INVESTIGATING_KITCHEN') {
            drawPixelBadge(
              c,
              screen.x,
              screen.y - 60 + bob,
              'CHECKING KITCHEN',
              '#d94824',
              '#1c1311',
              '#fff9ed',
            );
          } else if (ins.locomotionState === 'LEAVING_CLEAN' && ins.visitOutcome === 'SATISFIED') {
            drawPixelBadge(
              c,
              screen.x,
              screen.y - 52,
              'PASSED!',
              '#2f8a3e',
              '#1c1311',
              '#fff9ed',
            );
          } else if (ins.locomotionState === 'LEAVING_CLEAN' && ins.visitOutcome === 'FAILED_INSPECTION') {
            drawPixelBadge(
              c,
              screen.x,
              screen.y - 52,
              'BE BACK SOON!',
              '#d97706',
              '#1c1311',
              '#fff9ed',
            );
          } else if (ins.behaviorState === 'IMPATIENT') {
            const clockTxt = Math.floor(state.elapsedTime * 2) % 2 === 0 ? 'HURRY!' : 'WAIT...';
            drawPixelBadge(
              c,
              screen.x,
              screen.y - 56 + bob,
              clockTxt,
              '#d97706',
              '#1c1311',
              '#fff9ed',
            );
          } else if (ins.locomotionState === 'WAITING_FOR_FOOD' && ins.order) {
            drawOrderBubble(c, sprites, screen.x, screen.y - 56 + bob, ins.order.recipeId);
          }
        },
      });
    }
  }

  // Highlight discovered evidence tile during discovery beat
  if (
    state.inspector.behaviorState === 'DISCOVERY' &&
    state.inspector.discoveryEvidencePos
  ) {
    const ep = state.inspector.discoveryEvidencePos;
    const pulse = 0.25 + 0.2 * Math.abs(Math.sin(state.elapsedTime * 10));
    drawTileHighlight(ctx, Math.floor(ep.x), Math.floor(ep.y), '#ff4d4d', pulse);
  }

  // Floor items placed by chefs
  for (const fi of state.floorItems) {
    const screen = gridToScreen(fi.pos.x + 0.5, fi.pos.y + 0.5);
    renderables.push({
      depth: isoDepth(fi.pos.x + 0.5, fi.pos.y + 0.5, -0.02),
      draw: (c) => {
        c.save();
        c.fillStyle = 'rgba(28, 19, 17, 0.35)';
        c.beginPath();
        c.ellipse(Math.round(screen.x), Math.round(screen.y + 2), 8, 4, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();

        drawCarriedItemOnContext(c, sprites, fi.item, screen.x, screen.y, 'floor');
      },
    });
  }

  renderables.sort((a, b) => a.depth - b.depth);
  for (const item of renderables) {
    item.draw(ctx);
  }

  // 6. Floating Key Prompts over Highlighted Targets (P1 [E] gold, P2 [O] cyan)
  if (state.phase === 'PLAYING') {
    const guidance = getActiveTutorialGuidance(state);
    const guidanceStationId = guidance?.stationId;
    const guidanceFloorItemId = guidance?.floorItemId;

    const p1Prompt = state.highlightedPrompt?.canPerform ? state.highlightedPrompt : null;
    const p2Prompt =
      state.gameMode === 'LOCAL_COOP' && state.p2HighlightedPrompt?.canPerform
        ? state.p2HighlightedPrompt
        : null;

    const sameTarget = Boolean(
      p1Prompt &&
        p2Prompt &&
        p1Prompt.targetKind === p2Prompt.targetKind &&
        ((p1Prompt.targetKind === 'STATION' && p1Prompt.stationId === p2Prompt.stationId) ||
          (p1Prompt.targetKind === 'FLOOR_ITEM' && p1Prompt.floorItemId === p2Prompt.floorItemId)),
    );

    const drawKeyPrompt = (
      p: NonNullable<GameState['highlightedPrompt']>,
      bgColor: string,
      dx: number,
    ) => {
      // If this prompt's target is currently handled by the tutorial arrow/badge, skip here
      if (
        (guidanceStationId && p.targetKind === 'STATION' && p.stationId === guidanceStationId) ||
        (guidanceFloorItemId && p.targetKind === 'FLOOR_ITEM' && p.floorItemId === guidanceFloorItemId)
      ) {
        return;
      }

      if (p.targetKind === 'STATION') {
        const isMachine =
          p.stationType === 'PIZZA_OVEN' ||
          p.stationType === 'GRINDER_STATION' ||
          p.stationType === 'GRINDER_OUTPUT';
        if (!isMachine) {
          const sc = gridToScreen(p.tile.x + 0.5, p.tile.y + 0.5);
          const bob = Math.round(Math.sin(state.elapsedTime * 7) * 2);
          const yBase =
            p.stationType === 'SAUCE_STORAGE' || p.stationType === 'DOUGH_STORAGE'
              ? sc.y - 54
              : sc.y - 44;
          drawPixelBadge(ctx, sc.x + dx, yBase + bob, `[${p.keyHint}]`, bgColor, '#2b1d19', '#1c1311');
        }
      } else if (p.targetKind === 'FLOOR_ITEM' && p.pos) {
        const sc = gridToScreen(p.pos.x + 0.5, p.pos.y + 0.5);
        const bob = Math.round(Math.sin(state.elapsedTime * 7) * 2);
        drawPixelBadge(ctx, sc.x + dx, sc.y - 22 + bob, `[${p.keyHint}]`, bgColor, '#2b1d19', '#1c1311');
      }
    };

    if (p1Prompt) {
      drawKeyPrompt(p1Prompt, '#ffd43b', sameTarget ? -12 : 0);
    }
    if (p2Prompt) {
      drawKeyPrompt(p2Prompt, '#38bdf8', sameTarget ? 12 : 0);
    }
  }

  // 7. Oven Steam / Smoke Particles
  for (const pt of state.particles) {
    const sc = gridToScreen(pt.pos.x + 0.5, pt.pos.y + 0.5);
    const alpha = Math.max(0, pt.life / pt.maxLife) * 0.75;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(Math.round(sc.x - 2), Math.round(sc.y - pt.zOffset), 4, 4);
    ctx.restore();
  }

  // 8. Floating Feedback Popups (+$18, Dough, Order Up!, etc.)
  for (const fb of state.feedbacks) {
    const sc = gridToScreen(fb.pos.x + 0.5, fb.pos.y + 0.5);
    const alpha = Math.min(1, (fb.life / fb.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 12px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1c1311';
    ctx.fillText(fb.text, Math.round(sc.x + 1), Math.round(sc.y - fb.zOffset + 1));
    ctx.fillStyle = fb.color;
    ctx.fillText(fb.text, Math.round(sc.x), Math.round(sc.y - fb.zOffset));
    ctx.restore();
  }

  // 9. Subtle non-text visual warning border pulse when inspector turns suspicious or discovers secret
  if (
    state.phase === 'PLAYING' &&
    (state.inspector.suspiciousAlertTimer > 0 ||
      state.inspector.locomotionState === 'FOLLOWING_TO_KITCHEN' ||
      state.inspector.locomotionState === 'INVESTIGATING_KITCHEN' ||
      state.inspector.behaviorState === 'DISCOVERY')
  ) {
    const isCritical = state.inspector.behaviorState === 'DISCOVERY';
    const pulseAlpha = isCritical
      ? 0.35 + 0.3 * Math.abs(Math.sin(state.elapsedTime * 9))
      : state.inspector.locomotionState === 'INVESTIGATING_KITCHEN' ||
          state.inspector.locomotionState === 'FOLLOWING_TO_KITCHEN'
        ? 0.22 + 0.16 * Math.abs(Math.sin(state.elapsedTime * 6))
        : 0.22 * (state.inspector.suspiciousAlertTimer / 2.5);
    ctx.save();
    ctx.strokeStyle = isCritical
      ? `rgba(220, 53, 40, ${pulseAlpha.toFixed(2)})`
      : `rgba(255, 165, 35, ${pulseAlpha.toFixed(2)})`;
    ctx.lineWidth = isCritical ? 7 : 4;
    ctx.strokeRect(2, 2, ISO_CONFIG.CANVAS_W - 4, ISO_CONFIG.CANVAS_H - 4);
    ctx.restore();
  }

  // 10. Contextual visual tutorial guidance (one arrow at a time with optional text & appended interaction key)
  if (state.phase === 'PLAYING') {
    const guidance = getActiveTutorialGuidance(state);
    if (guidance) {
      const p1Ready = Boolean(
        state.highlightedPrompt?.canPerform &&
          ((guidance.stationId && state.highlightedPrompt.stationId === guidance.stationId) ||
            (guidance.floorItemId && state.highlightedPrompt.floorItemId === guidance.floorItemId)),
      );
      const p2Ready = Boolean(
        state.gameMode === 'LOCAL_COOP' &&
          state.p2HighlightedPrompt?.canPerform &&
          ((guidance.stationId && state.p2HighlightedPrompt.stationId === guidance.stationId) ||
            (guidance.floorItemId && state.p2HighlightedPrompt.floorItemId === guidance.floorItemId)),
      );

      const p1Key = `[${state.highlightedPrompt?.keyHint ?? 'E'}]`;
      const p2Key = `[${state.p2HighlightedPrompt?.keyHint ?? 'O'}]`;
      let keyPart = '';
      if (p1Ready && p2Ready) {
        keyPart = p1Key === p2Key ? p1Key : `${p1Key} ${p2Key}`;
      } else if (p1Ready) {
        keyPart = p1Key;
      } else if (p2Ready) {
        keyPart = p2Key;
      }

      let label: string | null = null;
      if (guidance.text && keyPart) {
        label = `${guidance.text} ${keyPart}`;
      } else if (guidance.text) {
        label = guidance.text;
      } else if (keyPart) {
        label = keyPart;
      }

      drawPixelDirectionalArrow(
        ctx,
        guidance.screenX,
        guidance.screenY,
        state.elapsedTime,
        guidance.isThreat,
        label,
      );
    }
  }
}

export function unusedTypeGuard(_c?: ChefEntity, _cu?: CustomerEntity): void {
  // keeps type imports clean if referenced externally
}
