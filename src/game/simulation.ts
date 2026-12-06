import {
  CHEF_APPEARANCES,
  CUSTOMER_APPEARANCES,
  DiningSeatConfig,
  GAME_CONFIG,
  INGREDIENT_DISPLAY_NAMES,
  ISO_CONFIG,
  RECIPES,
} from './config';
import {getLevelConfig, LevelConfig} from './levels';
import {createInitialTutorialState, updateTutorialState} from './tutorial';
import {gridDistance, gridVectorToFacing, screenInputToGridVelocity} from './isometric';
import {
  CarriedItem,
  ChefEntity,
  ContainerItem,
  ContainerType,
  CrateIngredient,
  CustomerEntity,
  FacingDirection,
  FloorItem,
  GameMode,
  GamePhase,
  GameState,
  GridPoint,
  InputState,
  InspectorEntity,
  InteractionPrompt,
  LevelId,
  OrderTicket,
  PizzaItem,
  PizzaRecipe,
  StationEntity,
} from './types';

let idCounter = 1;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter}`;
}

export function createInitialGameState(
  phase: GamePhase = 'START_SCREEN',
  gameMode: GameMode = 'SINGLE_PLAYER',
  levelId: LevelId = 1,
): GameState {
  const level = getLevelConfig(levelId);
  const chefs: ChefEntity[] = level.layout.chefSpawns.map((spawn, idx) => ({
    id: `chef_${idx + 1}`,
    pos: {...spawn.pos},
    facing: spawn.facing,
    isMoving: false,
    animTimer: 0,
    holding: null,
    appearance: CHEF_APPEARANCES[idx % CHEF_APPEARANCES.length],
  }));

  const stations: StationEntity[] = level.layout.stations.map((cfg) => ({
    id: cfg.id,
    type: cfg.type,
    label: cfg.label,
    tile: {...cfg.tile},
    interactionTiles: cfg.interactionTiles.map((t) => ({...t})),
    pizza: null,
    placedItem: null,
  }));

  const inspector: InspectorEntity = {
    id: 'inspector_1',
    hasArrived: false,
    nextArrivalSec: level.inspectorArrivalSec,
    visitOutcome: 'NONE',
    behaviorState: 'NORMAL',
    locomotionState: 'OFFSITE',
    seatId: null,
    pos: {...level.layout.inspectorWaypoints.SPAWN},
    facing: 'SE',
    waypoints: [],
    stateTimer: 0,
    animTimer: 0,
    scanTimer: 0,
    suspicion: 0,
    maxSuspicion: GAME_CONFIG.INSPECTOR_MAX_SUSPICION,
    patience: GAME_CONFIG.INSPECTOR_MAX_PATIENCE,
    maxPatience: GAME_CONFIG.INSPECTOR_MAX_PATIENCE,
    order: null,
    carryingPizza: null,
    claimedPizzaId: null,
    suspiciousAlertTimer: 0,
    discoveryTimer: 0,
    discoveryReason: null,
    discoveryEvidencePos: null,
    followTargetKind: 'NONE',
    cleanInspectTimer: 0,
  };

  return {
    phase,
    gameMode,
    levelId: level.id,
    shiftOutcome: 'IN_PROGRESS',
    stats: {
      moneyEarned: 0,
      targetMoney: level.targetMoney,
      customersServed: 0,
      customersStarved: 0,
      customersProcessed: 0,
      totalCustomersSpawned: 0,
      timeRemainingSec: level.shiftDurationSec,
      shiftDurationSec: level.shiftDurationSec,
    },
    tutorialState: createInitialTutorialState(),
    crates: {
      cheese: {ingredient: 'cheese', count: level.startingCrates.cheese},
      meat: {ingredient: 'meat', count: level.startingCrates.meat},
      sausage: {ingredient: 'sausage', count: level.startingCrates.sausage},
    },
    containerStorages: {
      bag: {
        containerType: 'bag',
        containers: Array.from({length: level.startingContainerCount.bag}, (_, idx) => ({
          id: nextId('bag'),
          containerType: 'bag' as const,
          fill: idx === 0 ? level.startingContainerFill.bag : 0,
          maxFill: GAME_CONFIG.CONTAINER_MAX_FILL,
          needsReturn: false,
        })),
      },
      bottle: {
        containerType: 'bottle',
        containers: Array.from({length: level.startingContainerCount.bottle}, (_, idx) => ({
          id: nextId('bottle'),
          containerType: 'bottle' as const,
          fill: idx === 0 ? level.startingContainerFill.bottle : 0,
          maxFill: GAME_CONFIG.CONTAINER_MAX_FILL,
          needsReturn: false,
        })),
      },
    },
    grinderOutput: {
      dough: 0,
      sauce: 0,
      meat: 0,
      sausage: 0,
    },
    chefs,
    activeChefIndex: 0,
    p2ActiveChefIndex: gameMode === 'LOCAL_COOP' ? 1 : null,
    customers: [],
    inspectorEnabled: level.inspectorEnabled,
    inspector,
    recoveryWorker: {
      id: 'recovery_1',
      state: 'IDLE',
      pos: {...level.layout.recoveryWaypoints.IDLE_SPOT},
      facing: 'NW',
      waypoints: [],
      stateTimer: 0.4,
      animTimer: 0,
      idlePatrolIndex: 0,
      targetCustomerId: null,
      carryingCustomer: null,
      queue: [],
    },
    grinder: {
      status: 'IDLE',
      progress: 0,
      bodyCustomerId: null,
    },
    stations,
    floorItems: [],
    activeOrder: null,
    highlightedPrompt: null,
    p2HighlightedPrompt: null,
    p1InputDevice: 'keyboard',
    p2InputDevice: 'keyboard',
    nextCustomerDelay: level.customerInitialDelaySec,
    nextCustomerNumber: 1,
    feedbacks: [],
    particles: [],
    pendingSounds: [],
    shiftEndingSoundTriggered: false,
    statusHint: null,
    statusHintTimer: 0,
    elapsedTime: 0,
  };
}

function isPositionBlocked(level: LevelConfig, x: number, y: number, radius: number): boolean {
  if (
    x - radius < 0.08 ||
    x + radius > ISO_CONFIG.GRID_COLS - 0.58 ||
    y - radius < 0.08 ||
    y + radius > ISO_CONFIG.GRID_ROWS - 0.58
  ) {
    return true;
  }

  for (const prop of level.layout.staticProps) {
    if (!prop.solid) continue;
    const minX = prop.gx - 0.44;
    const maxX = prop.gx + 0.44;
    const minY = prop.gy - 0.44;
    const maxY = prop.gy + 0.44;

    const closestX = Math.max(minX, Math.min(x, maxX));
    const closestY = Math.max(minY, Math.min(y, maxY));
    const dx = x - closestX;
    const dy = y - closestY;
    if (dx * dx + dy * dy < radius * radius) {
      return true;
    }
  }

  return false;
}

function isPositionBlockedForChef(
  state: GameState,
  chef: ChefEntity,
  x: number,
  y: number,
  radius: number,
): boolean {
  const level = getLevelConfig(state.levelId);
  if (isPositionBlocked(level, x, y, radius)) {
    return true;
  }

  for (const other of state.chefs) {
    if (other.id === chef.id) continue;
    const curDist = Math.hypot(chef.pos.x - other.pos.x, chef.pos.y - other.pos.y);
    const nextDist = Math.hypot(x - other.pos.x, y - other.pos.y);
    if (nextDist < 0.52 && nextDist < curDist) {
      return true;
    }
  }

  return false;
}

function moveChef(state: GameState, chef: ChefEntity, dt: number, input: InputState): void {
  const keySx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const keySy = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const ax = input.analogX ?? 0;
  const ay = input.analogY ?? 0;

  let sx = keySx;
  let sy = keySy;
  let speedScale = 1.0;

  if (keySx === 0 && keySy === 0 && (ax !== 0 || ay !== 0)) {
    sx = ax;
    sy = ay;
    const mag = Math.min(1, Math.hypot(ax, ay));
    speedScale = Math.min(1, mag / 0.85);
  }

  if (sx === 0 && sy === 0) {
    chef.isMoving = false;
    return;
  }

  const vel = screenInputToGridVelocity(sx, sy);
  const stepX = vel.x * GAME_CONFIG.CHEF_SPEED * speedScale * dt;
  const stepY = vel.y * GAME_CONFIG.CHEF_SPEED * speedScale * dt;

  chef.facing = gridVectorToFacing(stepX, stepY, chef.facing);

  const r = GAME_CONFIG.CHEF_RADIUS;
  let moved = false;

  if (!isPositionBlockedForChef(state, chef, chef.pos.x + stepX, chef.pos.y, r)) {
    chef.pos.x += stepX;
    moved = true;
  }
  if (!isPositionBlockedForChef(state, chef, chef.pos.x, chef.pos.y + stepY, r)) {
    chef.pos.y += stepY;
    moved = true;
  }

  chef.isMoving = moved;
  if (moved) {
    chef.animTimer += dt * 8.5 * Math.max(0.45, speedScale);
  }
}

export function getPlayerKeyHint(state: GameState, player: 1 | 2): string {
  if (player === 2) {
    return state.p2InputDevice === 'gamepad' ? 'A' : 'O';
  }
  return state.p1InputDevice === 'gamepad' ? 'A' : 'E';
}

function refreshPlayerPrompts(state: GameState): void {
  const p1Chef = state.chefs[state.activeChefIndex];
  state.highlightedPrompt = p1Chef
    ? findBestStationPrompt(state, p1Chef, getPlayerKeyHint(state, 1))
    : null;

  if (state.gameMode === 'LOCAL_COOP' && state.p2ActiveChefIndex !== null) {
    const p2Chef = state.chefs[state.p2ActiveChefIndex];
    state.p2HighlightedPrompt = p2Chef
      ? findBestStationPrompt(state, p2Chef, getPlayerKeyHint(state, 2))
      : null;
  } else {
    state.p2HighlightedPrompt = null;
  }
}

export function setGameMode(state: GameState, mode: GameMode): void {
  state.gameMode = mode;

  if (state.activeChefIndex < 0 || state.activeChefIndex >= state.chefs.length) {
    state.activeChefIndex = 0;
  }

  if (mode === 'SINGLE_PLAYER') {
    if (state.p2ActiveChefIndex !== null && state.chefs[state.p2ActiveChefIndex]) {
      state.chefs[state.p2ActiveChefIndex].isMoving = false;
    }
    state.p2ActiveChefIndex = null;
    state.p2HighlightedPrompt = null;
  } else {
    if (
      state.p2ActiveChefIndex === null ||
      state.p2ActiveChefIndex < 0 ||
      state.p2ActiveChefIndex >= state.chefs.length ||
      state.p2ActiveChefIndex === state.activeChefIndex
    ) {
      const nextP2 = state.chefs.findIndex((_, idx) => idx !== state.activeChefIndex);
      state.p2ActiveChefIndex = nextP2 >= 0 ? nextP2 : null;
    }
  }

  if (state.phase === 'PLAYING') {
    refreshPlayerPrompts(state);
  }
}

export function switchActiveChef(state: GameState, targetIndex: number): boolean {
  if (state.phase !== 'PLAYING') return false;
  if (targetIndex < 0 || targetIndex >= state.chefs.length) return false;
  if (state.gameMode === 'LOCAL_COOP' && targetIndex === state.p2ActiveChefIndex) {
    return false;
  }

  for (const chef of state.chefs) {
    chef.isMoving = false;
  }

  const targetChef = state.chefs[targetIndex];
  if (state.activeChefIndex === targetIndex) {
    state.highlightedPrompt = findBestStationPrompt(state, targetChef, 'E');
    return false;
  }

  state.activeChefIndex = targetIndex;
  state.statusHint = null;
  state.statusHintTimer = 0;
  refreshPlayerPrompts(state);
  state.pendingSounds.push('SWITCH_CHEF');
  return true;
}

export function swapPlayerChef(state: GameState, player: 1 | 2): boolean {
  if (state.phase !== 'PLAYING' || state.gameMode !== 'LOCAL_COOP') return false;

  const unassignedIdx = state.chefs.findIndex(
    (_, idx) => idx !== state.activeChefIndex && idx !== state.p2ActiveChefIndex,
  );
  if (unassignedIdx < 0) return false;

  if (player === 1) {
    const prevChef = state.chefs[state.activeChefIndex];
    if (prevChef) prevChef.isMoving = false;
    state.activeChefIndex = unassignedIdx;
  } else {
    if (state.p2ActiveChefIndex !== null) {
      const prevChef = state.chefs[state.p2ActiveChefIndex];
      if (prevChef) prevChef.isMoving = false;
    }
    state.p2ActiveChefIndex = unassignedIdx;
  }

  state.statusHint = null;
  state.statusHintTimer = 0;
  refreshPlayerPrompts(state);
  state.pendingSounds.push('SWITCH_CHEF');
  return true;
}

function facingToGridUnit(facing: FacingDirection): GridPoint {
  switch (facing) {
    case 'SE':
      return {x: 1, y: 0};
    case 'NW':
      return {x: -1, y: 0};
    case 'SW':
      return {x: 0, y: 1};
    case 'NE':
      return {x: 0, y: -1};
  }
}

function getCrateIngredientForStation(type: StationEntity['type']): CrateIngredient | null {
  if (type === 'CHEESE_CRATE') return 'cheese';
  if (type === 'MEAT_CRATE') return 'meat';
  if (type === 'SAUSAGE_CRATE') return 'sausage';
  return null;
}

function getContainerTypeForStation(type: StationEntity['type']): ContainerType | null {
  if (type === 'DOUGH_STORAGE') return 'bag';
  if (type === 'SAUCE_STORAGE') return 'bottle';
  return null;
}

function findBestRackContainerIndex(containers: ContainerItem[]): number {
  if (containers.length === 0) return -1;
  let bestIdx = 0;
  for (let i = 1; i < containers.length; i++) {
    if (containers[i].fill > containers[bestIdx].fill) {
      bestIdx = i;
    }
  }
  return bestIdx;
}

function isCounterStation(type: StationEntity['type']): boolean {
  return type === 'PREP_COUNTER' || type === 'SERVING_COUNTER';
}

function getCarriedItemLabel(item: CarriedItem): string {
  if (item.kind === 'pizza') {
    return RECIPES[item.pizza.recipeId]?.name ?? 'Pizza';
  }
  if (item.kind === 'container') {
    const base = item.container.containerType === 'bag' ? 'Dough Bag' : 'Sauce Bottle';
    return item.container.fill === 0 ? `Empty ${base}` : base;
  }
  return INGREDIENT_DISPLAY_NAMES[item.ingredient];
}

function getCounterItem(station: StationEntity): CarriedItem | null {
  if (station.pizza) {
    return {kind: 'pizza', pizza: station.pizza};
  }
  return station.placedItem ?? null;
}

function setCounterItem(station: StationEntity, item: CarriedItem | null): void {
  if (!item) {
    station.pizza = null;
    station.placedItem = null;
  } else if (item.kind === 'pizza') {
    station.pizza = item.pizza;
    station.placedItem = null;
  } else {
    station.pizza = null;
    station.placedItem = item;
  }
}

function makePrompt(
  station: StationEntity,
  actionLabel: string,
  canPerform: boolean,
  keyHint = 'E',
): InteractionPrompt {
  return {
    targetKind: 'STATION',
    stationId: station.id,
    stationType: station.type,
    actionLabel,
    keyHint,
    canPerform,
    tile: station.tile,
  };
}

function getStationPrompt(
  state: GameState,
  station: StationEntity,
  chef: ChefEntity,
  keyHint = 'E',
): InteractionPrompt {
  const holding = chef.holding;
  const stationPizza = station.pizza;
  const counterItem = getCounterItem(station);

  // 1. Container Storage (Dough Bag Rack / Sauce Bottle Rack)
  const storageContainerType = getContainerTypeForStation(station.type);
  if (storageContainerType) {
    const storage = state.containerStorages[storageContainerType];
    const containerLabel = storageContainerType === 'bag' ? 'Dough Bag' : 'Sauce Bottle';
    const bestIndex = findBestRackContainerIndex(storage.containers);

    if (!holding) {
      if (bestIndex >= 0) {
        const picked = storage.containers[bestIndex];
        const prefix = picked.fill === 0 ? 'Pick up empty' : 'Pick up';
        return makePrompt(station, `${prefix} ${containerLabel}`, true);
      }
      return makePrompt(station, `No ${containerLabel}s left on rack`, false);
    }

    if (holding.kind === 'container' && holding.container.containerType === storageContainerType) {
      return makePrompt(station, `Return ${containerLabel} to rack`, true);
    }

    return makePrompt(station, 'Hands are full', false);
  }

  // 2. Ingredient Crates (Cheese / Meat / Special)
  const crateIng = getCrateIngredientForStation(station.type);
  if (crateIng) {
    const crate = state.crates[crateIng];
    const ingName = INGREDIENT_DISPLAY_NAMES[crateIng];

    if (!holding) {
      if (crate.count > 0) {
        return makePrompt(station, `Take ${ingName} from crate`, true);
      }
      return makePrompt(station, `${ingName} Crate is empty`, false);
    }

    if (holding.kind === 'portion' && holding.ingredient === crateIng) {
      return makePrompt(station, `Return ${ingName} to crate`, true);
    }

    return makePrompt(station, 'Hands are full', false);
  }

  // 3. Prep Counters (Pizza Assembly + General Counter Placement/Swapping)
  if (station.type === 'PREP_COUNTER') {
    if (!counterItem) {
      if (!holding) {
        return makePrompt(station, 'Place dough first (bring Dough Bag)', false);
      }
      if (holding.kind === 'container' && holding.container.containerType === 'bag' && holding.container.fill > 0) {
        return makePrompt(station, 'Place pizza dough on counter', true);
      }
      if (holding.kind === 'pizza' && holding.pizza.bakeState === 'RAW') {
        const recipe = RECIPES[holding.pizza.recipeId];
        return makePrompt(station, `Set ${recipe.name} on counter`, true);
      }
      return makePrompt(station, `Place ${getCarriedItemLabel(holding)} on counter`, true);
    }

    // Non-pizza item resting on Prep Counter -> pick up or swap
    if (counterItem.kind !== 'pizza') {
      const itemLabel = getCarriedItemLabel(counterItem);
      if (!holding) {
        return makePrompt(station, `Pick up ${itemLabel} from counter`, true);
      }
      return makePrompt(station, `Swap ${getCarriedItemLabel(holding)} with ${itemLabel}`, true);
    }

    const prepPizza = counterItem.pizza;
    if (prepPizza.bakeState === 'RAW') {
      const recipe = RECIPES[prepPizza.recipeId];
      if (prepPizza.layers.length === 1) {
        if (holding?.kind === 'container' && holding.container.containerType === 'bottle') {
          if (holding.container.fill > 0) {
            return makePrompt(station, 'Add tomato sauce to dough', true);
          }
          return makePrompt(station, 'Sauce Bottle is empty — refill at Grinder', false);
        }
        if (holding?.kind === 'portion') {
          return makePrompt(station, 'Add tomato sauce before toppings', false);
        }
        if (holding?.kind === 'pizza') {
          return makePrompt(station, `Swap ${getCarriedItemLabel(holding)} with dough`, true);
        }
        return makePrompt(station, 'Add tomato sauce next (bring Sauce Bottle)', false);
      }

      if (prepPizza.layers.length === 2) {
        if (holding?.kind === 'portion' && holding.ingredient === 'cheese') {
          return makePrompt(station, 'Add Cheese to complete Margherita base', true);
        }
        if (holding?.kind === 'portion') {
          return makePrompt(
            station,
            `Add Cheese before ${INGREDIENT_DISPLAY_NAMES[holding.ingredient]}`,
            false,
          );
        }
        if (holding?.kind === 'pizza') {
          return makePrompt(station, `Swap ${getCarriedItemLabel(holding)} with pizza`, true);
        }
        return makePrompt(station, 'Add Cheese next (from Cheese Crate)', false);
      }

      if (prepPizza.layers.length === 3) {
        const level = getLevelConfig(state.levelId);
        const allowMeat = level.allowedRecipes.includes('meat_pizza');
        const allowSausage = level.allowedRecipes.includes('sausage_pizza');
        if (allowMeat && holding?.kind === 'portion' && holding.ingredient === 'meat') {
          return makePrompt(station, `Add Meat to make ${RECIPES.meat_pizza.name}`, true);
        }
        if (allowSausage && holding?.kind === 'portion' && holding.ingredient === 'sausage') {
          return makePrompt(station, `Add Sausage to make ${RECIPES.sausage_pizza.name}`, true);
        }
        if (!holding) {
          const hint =
            allowMeat || allowSausage
              ? 'Pick up Margherita (or add Meat / Sausage)'
              : 'Pick up assembled Margherita';
          return makePrompt(station, hint, true);
        }
        return makePrompt(station, `Swap ${getCarriedItemLabel(holding)} with ${recipe.name}`, true);
      }

      if (!holding) {
        return makePrompt(station, `Pick up assembled ${recipe.name}`, true);
      }
      return makePrompt(station, `Swap ${getCarriedItemLabel(holding)} with ${recipe.name}`, true);
    }

    // Cooked pizza resting on Prep Counter -> pick up or swap
    const cookedLabel = RECIPES[prepPizza.recipeId]?.name ?? 'Pizza';
    if (!holding) {
      return makePrompt(station, `Pick up ${cookedLabel} from counter`, true);
    }
    return makePrompt(station, `Swap ${getCarriedItemLabel(holding)} with ${cookedLabel}`, true);
  }

  // 4. Brick Oven
  if (station.type === 'PIZZA_OVEN') {
    if (!stationPizza) {
      if (holding?.kind === 'pizza' && holding.pizza.bakeState === 'RAW') {
        const recipe = RECIPES[holding.pizza.recipeId];
        if (holding.pizza.layers.length >= recipe.steps.length) {
          return makePrompt(station, `Put ${recipe.name} in Brick Oven`, true);
        }
        return makePrompt(station, 'Finish base toppings on counter first', false);
      }
      if (holding?.kind === 'pizza' && holding.pizza.bakeState === 'COOKED') {
        return makePrompt(station, 'Already baked — serve at counter', false);
      }
      return makePrompt(station, 'Bring an assembled pizza to bake', false);
    }

    if (stationPizza.bakeState === 'BAKING') {
      const recipe = RECIPES[stationPizza.recipeId];
      const secsLeft = Math.max(1, Math.ceil((1 - stationPizza.bakeProgress) * recipe.bakeDurationSec));
      return makePrompt(station, `Baking ${recipe.name} (${secsLeft}s)...`, false);
    }

    if (stationPizza.bakeState === 'COOKED') {
      const recipe = RECIPES[stationPizza.recipeId];
      if (!holding) {
        return makePrompt(station, `Take baked ${recipe.name}`, true);
      }
      return makePrompt(station, 'Hands are full', false);
    }
  }

  // 5. Grinder Station
  if (station.type === 'GRINDER_STATION') {
    if (state.grinder.status === 'LOADED') {
      return makePrompt(station, 'Start Grinder (process into ingredients)', true);
    }
    if (state.grinder.status === 'WORKING') {
      const secsLeft = Math.max(
        1,
        Math.ceil((1 - state.grinder.progress) * GAME_CONFIG.GRINDER_PROCESS_SEC),
      );
      return makePrompt(station, `Grinder working (${secsLeft}s)...`, false);
    }
    return makePrompt(station, 'Kitchen Grinder (idle — awaits delivery)', false);
  }

  // 6. Grinder Output Tray
  if (station.type === 'GRINDER_OUTPUT') {
    const out = state.grinderOutput;

    if (holding?.kind === 'container') {
      const c = holding.container;
      const isBag = c.containerType === 'bag';
      const cLabel = isBag ? 'Dough Bag' : 'Sauce Bottle';
      const ingLabel = isBag ? 'dough' : 'tomato sauce';
      const available = isBag ? out.dough : out.sauce;

      if (c.fill >= c.maxFill) {
        return makePrompt(station, `${cLabel} is already full`, false);
      }
      if (available <= 0) {
        return makePrompt(station, `No ${ingLabel} in grinder output`, false);
      }
      return makePrompt(station, `Fill ${cLabel} with ${ingLabel}`, true);
    }

    if (!holding) {
      if (out.meat > 0) {
        return makePrompt(station, 'Collect Meat from grinder output', true);
      }
      if (out.sausage > 0) {
        return makePrompt(station, 'Collect Sausage from grinder output', true);
      }
      if (out.dough > 0 || out.sauce > 0) {
        return makePrompt(station, 'Bring Dough Bag or Sauce Bottle to collect', false);
      }
      return makePrompt(station, 'Grinder Output is empty', false);
    }

    if (holding.kind === 'portion') {
      return makePrompt(
        station,
        `Store ${INGREDIENT_DISPLAY_NAMES[holding.ingredient]} in its crate first`,
        false,
      );
    }

    return makePrompt(station, 'Hands are full', false);
  }

  // 7. Serving Counter
  if (!counterItem) {
    if (!holding) {
      return makePrompt(station, 'Serving Counter (bring baked pizza)', false);
    }
    if (holding.kind === 'pizza' && holding.pizza.bakeState === 'COOKED') {
      const recipe = RECIPES[holding.pizza.recipeId];
      return makePrompt(station, `Serve ${recipe.name} at counter`, true);
    }
    return makePrompt(station, `Place ${getCarriedItemLabel(holding)} on counter`, true);
  }

  if (counterItem.kind === 'pizza' && isPizzaClaimed(state, counterItem.pizza.id)) {
    const counterRecipe = RECIPES[counterItem.pizza.recipeId];
    return makePrompt(station, `${counterRecipe.name} ready for customer`, false);
  }

  const counterItemLabel = getCarriedItemLabel(counterItem);
  if (!holding) {
    return makePrompt(station, `Pick up ${counterItemLabel} from counter`, true);
  }
  return makePrompt(station, `Swap ${getCarriedItemLabel(holding)} with ${counterItemLabel}`, true);
}

function findBestFloorItem(
  state: GameState,
  chef: ChefEntity,
  probe: GridPoint,
): FloorItem | null {
  let best: FloorItem | null = null;
  let bestScore = Infinity;

  for (const fi of state.floorItems) {
    const rawDist = gridDistance(chef.pos, fi.pos);
    if (rawDist > GAME_CONFIG.FLOOR_PICKUP_RANGE) continue;
    const probeDist = gridDistance(probe, fi.pos);
    if (probeDist < bestScore) {
      bestScore = probeDist;
      best = fi;
    }
  }

  return best;
}

function findBestStationPrompt(
  state: GameState,
  chef: ChefEntity,
  keyHint = 'E',
): InteractionPrompt | null {
  const faceVec = facingToGridUnit(chef.facing);
  const probe: GridPoint = {
    x: chef.pos.x + faceVec.x * 0.28,
    y: chef.pos.y + faceVec.y * 0.28,
  };

  interface StationCandidate {
    station: StationEntity;
    prompt: InteractionPrompt;
    probeDist: number;
    isCounter: boolean;
  }

  const level = getLevelConfig(state.levelId);
  const candidates: StationCandidate[] = [];
  for (const station of state.stations) {
    let rawDist = gridDistance(chef.pos, station.tile);
    let probeDist = gridDistance(probe, station.tile);
    if (station.type === 'SERVING_COUNTER') {
      const regTile = level.layout.servingRegisterTile;
      rawDist = Math.min(rawDist, gridDistance(chef.pos, regTile));
      probeDist = Math.min(probeDist, gridDistance(probe, regTile));
    }
    if (rawDist <= GAME_CONFIG.INTERACT_RANGE) {
      const stationPrompt = getStationPrompt(state, station, chef, keyHint);
      stationPrompt.keyHint = keyHint;
      candidates.push({
        station,
        prompt: stationPrompt,
        probeDist,
        isCounter: isCounterStation(station.type),
      });
    }
  }

  const compareCandidates = (a: StationCandidate, b: StationCandidate): number => {
    const diff = a.probeDist - b.probeDist;
    // When equidistant, prioritise machine/storage interactions (1) over counters (2)
    if (Math.abs(diff) < 0.08 && a.isCounter !== b.isCounter) {
      return a.isCounter ? 1 : -1;
    }
    return diff;
  };

  candidates.sort(compareCandidates);
  const closestStation = candidates[0] ?? null;
  const hasNearbyCounter = candidates.some((c) => c.isCounter);
  const performableStation = candidates.find((c) => c.prompt.canPerform) ?? null;

  // Preserve explicit counter guidance if directly facing an unperformable counter while holding an item
  if (closestStation && closestStation.isCounter && !closestStation.prompt.canPerform && chef.holding) {
    return closestStation.prompt;
  }

  // Priority 1 & 2: Nearby actionable machine/storage or counter
  if (performableStation) {
    return performableStation.prompt;
  }

  // Priority 3: Nearby floor item
  const bestFloorItem = findBestFloorItem(state, chef, probe);
  if (bestFloorItem) {
    const floorLabel = getCarriedItemLabel(bestFloorItem.item);
    const label = chef.holding
      ? `Swap ${getCarriedItemLabel(chef.holding)} with ${floorLabel}`
      : `Pick up ${floorLabel}`;
    return {
      targetKind: 'FLOOR_ITEM',
      stationId: '',
      stationType: 'PREP_COUNTER',
      floorItemId: bestFloorItem.id,
      pos: {...bestFloorItem.pos},
      actionLabel: label,
      keyHint,
      canPerform: true,
      tile: {x: Math.floor(bestFloorItem.pos.x), y: Math.floor(bestFloorItem.pos.y)},
    };
  }

  // Priority 4: Place carried item on the floor when no counter or relevant interaction is available
  if (!hasNearbyCounter && chef.holding) {
    return {
      targetKind: 'FLOOR_DROP',
      stationId: '',
      stationType: 'PREP_COUNTER',
      pos: {...chef.pos},
      actionLabel: `Place ${getCarriedItemLabel(chef.holding)} on floor`,
      keyHint,
      canPerform: true,
      tile: {x: Math.floor(chef.pos.x), y: Math.floor(chef.pos.y)},
    };
  }

  return closestStation ? closestStation.prompt : null;
}

function addFeedback(state: GameState, pos: GridPoint, text: string, color: string, zOffset = 34): void {
  state.feedbacks.push({
    id: nextId('fb'),
    pos: {...pos},
    zOffset,
    text,
    color,
    life: 1.3,
    maxLife: 1.3,
  });
}

function spawnSmokeParticle(state: GameState, pos: GridPoint, zOffset: number, color?: string): void {
  state.particles.push({
    id: nextId('pt'),
    pos: {
      x: pos.x + (Math.random() - 0.5) * 0.22,
      y: pos.y + (Math.random() - 0.5) * 0.22,
    },
    zOffset,
    vz: 14 + Math.random() * 8,
    life: 0.85,
    maxLife: 0.85,
    color: color ?? (Math.random() > 0.4 ? '#f2e8dc' : '#ffb870'),
  });
}

export function handleChefInteract(state: GameState, chefIndex = state.activeChefIndex): void {
  if (state.phase !== 'PLAYING') return;
  const chef = state.chefs[chefIndex];
  if (!chef) return;

  const keyHint = getPlayerKeyHint(
    state,
    state.gameMode === 'LOCAL_COOP' && chefIndex === state.p2ActiveChefIndex ? 2 : 1,
  );
  const prompt = findBestStationPrompt(state, chef, keyHint);
  if (!prompt) return;

  if (!prompt.canPerform) {
    state.statusHint = prompt.actionLabel;
    state.statusHintTimer = 2.0;
    state.pendingSounds.push('BUMP');
    return;
  }

  if (prompt.targetKind === 'FLOOR_ITEM') {
    const idx = state.floorItems.findIndex((f) => f.id === prompt.floorItemId);
    if (idx < 0) return;
    const floorEntry = state.floorItems[idx];
    if (!chef.holding) {
      state.floorItems.splice(idx, 1);
      chef.holding = floorEntry.item;
      state.pendingSounds.push('PICK_UP');
    } else {
      const carried = chef.holding;
      chef.holding = floorEntry.item;
      floorEntry.item = carried;
      state.pendingSounds.push('PICK_UP');
      addFeedback(state, floorEntry.pos, 'Swapped', '#e6d5c3', 28);
    }
    refreshPlayerPrompts(state);
    return;
  }

  if (prompt.targetKind === 'FLOOR_DROP') {
    if (!chef.holding) return;
    state.floorItems.push({
      id: nextId('floor'),
      pos: {x: chef.pos.x, y: chef.pos.y},
      item: chef.holding,
    });
    chef.holding = null;
    state.pendingSounds.push('PICK_UP');
    refreshPlayerPrompts(state);
    return;
  }

  const station = state.stations.find((s) => s.id === prompt.stationId);
  if (!station) return;

  executeStationInteraction(state, chef, station);
  refreshPlayerPrompts(state);
}

function executeStationInteraction(
  state: GameState,
  chef: ChefEntity,
  station: StationEntity,
): void {
  // 1. Container Storage (Dough Bag Rack / Sauce Bottle Rack)
  const storageContainerType = getContainerTypeForStation(station.type);
  if (storageContainerType) {
    const storage = state.containerStorages[storageContainerType];
    if (!chef.holding) {
      const bestIndex = findBestRackContainerIndex(storage.containers);
      if (bestIndex >= 0) {
        const [picked] = storage.containers.splice(bestIndex, 1);
        chef.holding = {kind: 'container', container: picked};
        state.pendingSounds.push('PICK_UP');
      }
      return;
    }
    if (
      chef.holding?.kind === 'container' &&
      chef.holding.container.containerType === storageContainerType
    ) {
      chef.holding.container.needsReturn = false;
      storage.containers.push(chef.holding.container);
      chef.holding = null;
      state.pendingSounds.push('PICK_UP');
      addFeedback(state, station.tile, 'Stored', '#e6d5c3', 38);
      return;
    }
    return;
  }

  // 2. Crates (Cheese / Meat / Special)
  const crateIng = getCrateIngredientForStation(station.type);
  if (crateIng) {
    const crate = state.crates[crateIng];
    const ingName = INGREDIENT_DISPLAY_NAMES[crateIng];
    if (!chef.holding && crate.count > 0) {
      crate.count -= 1;
      chef.holding = {kind: 'portion', ingredient: crateIng};
      state.pendingSounds.push('PICK_UP');
      return;
    }
    if (chef.holding?.kind === 'portion' && chef.holding.ingredient === crateIng) {
      crate.count += 1;
      chef.holding = null;
      state.pendingSounds.push('PICK_UP');
      addFeedback(state, station.tile, `+1 ${ingName}`, '#e6d5c3', 36);
      return;
    }
    return;
  }

  // 3. Prep Counters
  if (station.type === 'PREP_COUNTER') {
    const counterItem = getCounterItem(station);
    if (!counterItem) {
      if (!chef.holding) return;
      if (
        chef.holding.kind === 'container' &&
        chef.holding.container.containerType === 'bag' &&
        chef.holding.container.fill > 0
      ) {
        const bag = chef.holding.container;
        bag.fill = Math.max(0, bag.fill - 1);
        if (bag.fill === 0) {
          bag.needsReturn = true;
        }
        const newPizza: PizzaItem = {
          id: nextId('pizza'),
          recipeId: 'margherita',
          layers: ['dough'],
          bakeState: 'RAW',
          bakeProgress: 0,
        };
        setCounterItem(station, {kind: 'pizza', pizza: newPizza});
        state.pendingSounds.push('PREP_STEP');
        addFeedback(state, station.tile, 'Dough Placed', '#f7e5be', 36);
        return;
      }

      setCounterItem(station, chef.holding);
      chef.holding = null;
      state.pendingSounds.push('PICK_UP');
      return;
    }

    // Non-pizza item on counter -> pick up or swap
    if (counterItem.kind !== 'pizza') {
      if (!chef.holding) {
        chef.holding = counterItem;
        setCounterItem(station, null);
        state.pendingSounds.push('PICK_UP');
        return;
      }
      const carried = chef.holding;
      chef.holding = counterItem;
      setCounterItem(station, carried);
      state.pendingSounds.push('PICK_UP');
      addFeedback(state, station.tile, 'Swapped', '#e6d5c3', 36);
      return;
    }

    const prepPizza = counterItem.pizza;
    if (prepPizza.bakeState === 'RAW') {
      if (prepPizza.layers.length === 1) {
        if (
          chef.holding?.kind === 'container' &&
          chef.holding.container.containerType === 'bottle' &&
          chef.holding.container.fill > 0
        ) {
          const bottle = chef.holding.container;
          bottle.fill = Math.max(0, bottle.fill - 1);
          if (bottle.fill === 0) {
            bottle.needsReturn = true;
          }
          prepPizza.layers.push('sauce');
          state.pendingSounds.push('PREP_STEP');
          addFeedback(state, station.tile, '+Sauce', '#ff7b6b', 36);
          return;
        }
        if (chef.holding?.kind === 'pizza') {
          const carried = chef.holding;
          chef.holding = counterItem;
          setCounterItem(station, carried);
          state.pendingSounds.push('PICK_UP');
          addFeedback(state, station.tile, 'Swapped', '#e6d5c3', 36);
        }
        return;
      }

      if (prepPizza.layers.length === 2) {
        if (chef.holding?.kind === 'portion' && chef.holding.ingredient === 'cheese') {
          chef.holding = null;
          prepPizza.layers.push('cheese');
          state.pendingSounds.push('PREP_STEP');
          addFeedback(state, station.tile, '+Cheese', '#fff5c4', 36);
          return;
        }
        if (chef.holding?.kind === 'pizza') {
          const carried = chef.holding;
          chef.holding = counterItem;
          setCounterItem(station, carried);
          state.pendingSounds.push('PICK_UP');
          addFeedback(state, station.tile, 'Swapped', '#e6d5c3', 36);
        }
        return;
      }

      if (prepPizza.layers.length === 3 && chef.holding?.kind === 'portion') {
        const level = getLevelConfig(state.levelId);
        if (chef.holding.ingredient === 'meat' && level.allowedRecipes.includes('meat_pizza')) {
          chef.holding = null;
          prepPizza.layers.push('meat');
          prepPizza.recipeId = 'meat_pizza';
          state.pendingSounds.push('PREP_STEP');
          addFeedback(state, station.tile, '+Meat', '#e88272', 36);
          return;
        }
        if (chef.holding.ingredient === 'sausage' && level.allowedRecipes.includes('sausage_pizza')) {
          chef.holding = null;
          prepPizza.layers.push('sausage');
          prepPizza.recipeId = 'sausage_pizza';
          state.pendingSounds.push('PREP_STEP');
          addFeedback(state, station.tile, '+Sausage', '#cf7457', 36);
          return;
        }
      }

      if (!chef.holding) {
        chef.holding = counterItem;
        setCounterItem(station, null);
        state.pendingSounds.push('PICK_UP');
        return;
      }

      const carried = chef.holding;
      chef.holding = counterItem;
      setCounterItem(station, carried);
      state.pendingSounds.push('PICK_UP');
      addFeedback(state, station.tile, 'Swapped', '#e6d5c3', 36);
      return;
    }

    // Cooked pizza resting on Prep Counter -> pick up or swap
    if (!chef.holding) {
      chef.holding = counterItem;
      setCounterItem(station, null);
      state.pendingSounds.push('PICK_UP');
      return;
    }
    const carried = chef.holding;
    chef.holding = counterItem;
    setCounterItem(station, carried);
    state.pendingSounds.push('PICK_UP');
    addFeedback(state, station.tile, 'Swapped', '#e6d5c3', 36);
    return;
  }

  // 4. Brick Oven
  if (station.type === 'PIZZA_OVEN') {
    if (!station.pizza && chef.holding?.kind === 'pizza' && chef.holding.pizza.bakeState === 'RAW') {
      const recipe = RECIPES[chef.holding.pizza.recipeId];
      if (chef.holding.pizza.layers.length < recipe.steps.length) return;
      const pizza = chef.holding.pizza;
      chef.holding = null;
      pizza.bakeState = 'BAKING';
      pizza.bakeProgress = 0;
      station.pizza = pizza;
      return;
    }

    if (station.pizza && station.pizza.bakeState === 'COOKED' && !chef.holding) {
      chef.holding = {kind: 'pizza', pizza: station.pizza};
      station.pizza = null;
      state.pendingSounds.push('PICK_UP');
      return;
    }
    return;
  }

  // 5. Grinder Station
  if (station.type === 'GRINDER_STATION') {
    if (state.grinder.status === 'LOADED') {
      state.grinder.status = 'WORKING';
      state.grinder.progress = 0;
      return;
    }
    return;
  }

  // 6. Grinder Output Tray
  if (station.type === 'GRINDER_OUTPUT') {
    const out = state.grinderOutput;
    if (chef.holding?.kind === 'container') {
      const c = chef.holding.container;
      if (c.fill >= c.maxFill) return;
      const sourceKey = c.containerType === 'bag' ? 'dough' : 'sauce';
      const available = out[sourceKey];
      if (available <= 0) return;

      const space = c.maxFill - c.fill;
      const transfer = Math.min(space, available);
      c.fill += transfer;
      c.needsReturn = false;
      out[sourceKey] -= transfer;
      state.pendingSounds.push('PICK_UP');
      if (state.levelId === 1 && state.tutorialState.replenishmentGrinderInteracted) {
        if (c.containerType === 'bag') {
          state.tutorialState.replenishmentDoughCollected = true;
        } else if (c.containerType === 'bottle') {
          state.tutorialState.replenishmentSauceCollected = true;
          state.tutorialState.replenishmentIntroduced = true;
        }
      }
      const fbLabel = c.containerType === 'bag' ? `+${transfer} Dough` : `+${transfer} Sauce`;
      const fbColor = c.containerType === 'bag' ? '#f7e5be' : '#ff7b6b';
      addFeedback(state, station.tile, fbLabel, fbColor, 40);
      return;
    }

    if (!chef.holding) {
      if (out.meat > 0) {
        out.meat -= 1;
        chef.holding = {kind: 'portion', ingredient: 'meat'};
        state.pendingSounds.push('PICK_UP');
        addFeedback(state, station.tile, 'Meat Taken', '#e88272', 38);
        return;
      }
      if (out.sausage > 0) {
        out.sausage -= 1;
        chef.holding = {kind: 'portion', ingredient: 'sausage'};
        state.pendingSounds.push('PICK_UP');
        addFeedback(state, station.tile, 'Sausage Taken', '#cf7457', 38);
        return;
      }
    }
    return;
  }

  // 7. Serving Counter
  if (station.type === 'SERVING_COUNTER') {
    const counterItem = getCounterItem(station);
    if (counterItem?.kind === 'pizza' && isPizzaClaimed(state, counterItem.pizza.id)) {
      return;
    }

    if (!counterItem) {
      if (!chef.holding) return;
      const carried = chef.holding;
      setCounterItem(station, carried);
      chef.holding = null;
      if (carried.kind === 'pizza' && carried.pizza.bakeState === 'COOKED') {
        state.pendingSounds.push('SERVE_PIZZA');
        addFeedback(state, station.tile, 'Order Up!', '#8ce99a', 36);
        assignReadyPizzaClaim(state, carried.pizza);
      } else {
        state.pendingSounds.push('PICK_UP');
      }
      return;
    }

    if (!chef.holding) {
      chef.holding = counterItem;
      setCounterItem(station, null);
      state.pendingSounds.push('PICK_UP');
      return;
    }

    const carried = chef.holding;
    chef.holding = counterItem;
    setCounterItem(station, carried);
    if (carried.kind === 'pizza' && carried.pizza.bakeState === 'COOKED') {
      state.pendingSounds.push('SERVE_PIZZA');
      addFeedback(state, station.tile, 'Order Up!', '#8ce99a', 36);
      assignReadyPizzaClaim(state, carried.pizza);
    } else {
      state.pendingSounds.push('PICK_UP');
      addFeedback(state, station.tile, 'Swapped', '#e6d5c3', 36);
    }
  }
}

function movePointEntityAlongWaypoints(
  pos: GridPoint,
  waypoints: GridPoint[],
  speed: number,
  dt: number,
): {done: boolean; vx: number; vy: number} {
  if (waypoints.length === 0) return {done: true, vx: 0, vy: 0};
  const target = waypoints[0];
  const dx = target.x - pos.x;
  const dy = target.y - pos.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 0.05) {
    pos.x = target.x;
    pos.y = target.y;
    waypoints.shift();
    return {done: waypoints.length === 0, vx: dx, vy: dy};
  }

  const step = Math.min(dist, speed * dt);
  const vx = (dx / dist) * step;
  const vy = (dy / dist) * step;
  pos.x += vx;
  pos.y += vy;
  return {done: false, vx, vy};
}

function moveAlongWaypoints(customer: CustomerEntity, dt: number): boolean {
  const {done, vx, vy} = movePointEntityAlongWaypoints(
    customer.pos,
    customer.waypoints,
    GAME_CONFIG.CUSTOMER_SPEED,
    dt,
  );
  if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
    customer.facing = gridVectorToFacing(vx, vy, customer.facing);
    customer.animTimer += dt * 7.0;
  }
  return done;
}

function getSeatById(level: LevelConfig, seatId: string | null): DiningSeatConfig {
  const seats = level.layout.diningSeats;
  return seats.find((s) => s.id === seatId) ?? seats[0];
}

function isSeatOccupied(state: GameState, seatId: string): boolean {
  if (state.customers.some((c) => c.seatId === seatId)) {
    return true;
  }
  const ins = state.inspector;
  if (
    ins.hasArrived &&
    ins.locomotionState !== 'OFFSITE' &&
    ins.locomotionState !== 'LEFT_CLEAN' &&
    ins.seatId === seatId
  ) {
    return true;
  }
  return false;
}

function findFreeSeat(state: GameState, preferSeatId?: string): DiningSeatConfig | null {
  const level = getLevelConfig(state.levelId);
  if (preferSeatId && !isSeatOccupied(state, preferSeatId)) {
    return getSeatById(level, preferSeatId);
  }
  return level.layout.diningSeats.find((s) => !isSeatOccupied(state, s.id)) ?? null;
}

function layersMatchRecipe(pizza: PizzaItem, recipeId: string): boolean {
  if (pizza.bakeState !== 'COOKED' || pizza.recipeId !== recipeId) return false;
  const recipe = RECIPES[recipeId];
  if (!recipe || pizza.layers.length !== recipe.steps.length) return false;
  return recipe.steps.every((step, idx) => pizza.layers[idx] === step);
}

function isPizzaClaimed(state: GameState, pizzaId: string): boolean {
  if (state.customers.some((c) => c.claimedPizzaId === pizzaId)) return true;
  if (state.inspector.claimedPizzaId === pizzaId) return true;
  return false;
}

function syncActiveOrderSummary(state: GameState): void {
  const custOrder = state.customers.find((c) => c.order && c.order.status !== 'COMPLETED')?.order ?? null;
  if (custOrder) {
    state.activeOrder = custOrder;
    return;
  }
  if (state.inspector.order && state.inspector.order.status !== 'COMPLETED') {
    state.activeOrder = state.inspector.order;
    return;
  }
  state.activeOrder = null;
}

function assignReadyPizzaClaim(state: GameState, pizza: PizzaItem): boolean {
  if (pizza.bakeState !== 'COOKED' || isPizzaClaimed(state, pizza.id)) return false;

  type Candidate =
    | {kind: 'inspector'; urgencyRatio: number}
    | {kind: 'customer'; customer: CustomerEntity; urgencyRatio: number};

  const candidates: Candidate[] = [];
  const ins = state.inspector;
  if (
    ins.hasArrived &&
    ins.locomotionState === 'WAITING_FOR_FOOD' &&
    ins.order &&
    ins.order.status !== 'COMPLETED' &&
    !ins.claimedPizzaId &&
    layersMatchRecipe(pizza, ins.order.recipeId)
  ) {
    candidates.push({
      kind: 'inspector',
      urgencyRatio: ins.maxPatience > 0 ? ins.patience / ins.maxPatience : 1,
    });
  }

  for (const c of state.customers) {
    if (
      c.state === 'WAITING_FOR_FOOD' &&
      c.order &&
      c.order.status !== 'COMPLETED' &&
      !c.claimedPizzaId &&
      layersMatchRecipe(pizza, c.order.recipeId)
    ) {
      candidates.push({
        kind: 'customer',
        customer: c,
        urgencyRatio: c.maxHunger > 0 ? c.hunger / c.maxHunger : 1,
      });
    }
  }

  if (candidates.length === 0) return false;

  candidates.sort((a, b) => a.urgencyRatio - b.urgencyRatio);
  const chosen = candidates[0];

  if (chosen.kind === 'inspector') {
    const level = getLevelConfig(state.levelId);
    const seat = getSeatById(level, ins.seatId);
    ins.claimedPizzaId = pizza.id;
    if (ins.order) {
      ins.order.status = 'READY_ON_COUNTER';
    }
    ins.locomotionState = 'WALKING_TO_COUNTER';
    ins.waypoints = seat.toCounterPath.map((p) => ({...p}));
    return true;
  }

  const level = getLevelConfig(state.levelId);
  const cust = chosen.customer;
  const seat = getSeatById(level, cust.seatId);
  cust.claimedPizzaId = pizza.id;
  if (cust.order) {
    cust.order.status = 'READY_ON_COUNTER';
  }
  cust.state = 'WALKING_TO_COUNTER';
  cust.waypoints = seat.toCounterPath.map((p) => ({...p}));
  return true;
}

function pickCustomerRecipe(level: LevelConfig, customerNumber: number): PizzaRecipe {
  if (level.allowedRecipes.length === 1) {
    return RECIPES[level.allowedRecipes[0]] ?? RECIPES.margherita;
  }
  const presetId = level.initialRecipeSequence?.[customerNumber - 1];
  if (presetId && RECIPES[presetId] && level.allowedRecipes.includes(presetId)) {
    return RECIPES[presetId];
  }
  if (customerNumber === 1) {
    return RECIPES.margherita;
  }
  const probs = level.recipeProbabilities;
  const totalWeight = probs.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const entry of probs) {
    roll -= entry.weight;
    if (roll <= 0) {
      return RECIPES[entry.recipeId] ?? RECIPES.margherita;
    }
  }
  return RECIPES.margherita;
}

function spawnNextCustomer(state: GameState): void {
  const freeSeat = findFreeSeat(state);
  if (!freeSeat) return;

  const level = getLevelConfig(state.levelId);
  const cw = level.layout.customerWaypoints;
  const num = state.nextCustomerNumber;
  state.nextCustomerNumber += 1;
  state.stats.totalCustomersSpawned += 1;

  // Deterministic variety around configurable starting remaining hunger
  const profile = num % 3;
  const startHungerOffset = profile === 2 ? -15 : profile === 0 ? 10 : 0;

  const hunger = Math.min(
    GAME_CONFIG.CUSTOMER_MAX_HUNGER,
    Math.max(20, GAME_CONFIG.CUSTOMER_STARTING_HUNGER + startHungerOffset),
  );

  const appearance = CUSTOMER_APPEARANCES[(num - 1) % CUSTOMER_APPEARANCES.length];
  const customer: CustomerEntity = {
    id: nextId('cust'),
    number: num,
    state: 'ENTERING',
    seatId: freeSeat.id,
    pos: {...cw.SPAWN},
    facing: 'SE',
    waypoints: [{...cw.INSIDE_DOOR}, {...cw.WAIT_SPOT}],
    stateTimer: 0,
    animTimer: 0,
    hunger,
    maxHunger: GAME_CONFIG.CUSTOMER_MAX_HUNGER,
    queuedForRecovery: false,
    order: null,
    carryingPizza: null,
    claimedPizzaId: null,
    appearance,
  };

  state.customers.push(customer);
}

export function triggerCustomerDeath(state: GameState, customer: CustomerEntity): void {
  if (customer.state === 'DEAD' || customer.state === 'BEING_CARRIED' || customer.queuedForRecovery) {
    return;
  }

  customer.hunger = 0;
  customer.state = 'DEAD';
  customer.waypoints = [];
  customer.order = null;
  customer.claimedPizzaId = null;
  customer.queuedForRecovery = true;
  state.stats.customersStarved += 1;

  syncActiveOrderSummary(state);

  if (!state.recoveryWorker.queue.includes(customer.id)) {
    state.recoveryWorker.queue.push(customer.id);
  }

  state.pendingSounds.push('CUSTOMER_STARVED');
  addFeedback(state, customer.pos, 'Starved!', '#d2b8ff', 48);
}

function updateCustomers(state: GameState, dt: number): void {
  const level = getLevelConfig(state.levelId);
  const servingCounter = state.stations.find((s) => s.type === 'SERVING_COUNTER');

  // Spawn multiple customers up to maxActiveCustomers whenever seats are open
  const canSpawnMore =
    state.customers.length < level.maxActiveCustomers &&
    findFreeSeat(state) !== null &&
    state.stats.timeRemainingSec > 2.5;

  if (canSpawnMore) {
    if (state.customers.length === 0) {
      state.nextCustomerDelay = Math.min(state.nextCustomerDelay, level.customerSpawnIntervalSec);
    }
    state.nextCustomerDelay -= dt;
    if (state.nextCustomerDelay <= 0) {
      spawnNextCustomer(state);
      state.nextCustomerDelay = level.customerSpawnIntervalSec;
    }
  }

  // Assign an unclaimed cooked pizza on the serving counter to an eligible waiting customer or inspector
  if (servingCounter?.pizza && servingCounter.pizza.bakeState === 'COOKED') {
    assignReadyPizzaClaim(state, servingCounter.pizza);
  }

  for (let i = state.customers.length - 1; i >= 0; i--) {
    const c = state.customers[i];
    const seat = getSeatById(level, c.seatId);

    // Remaining hunger drains toward 0 while customer is alive and awaiting food
    if (
      c.state === 'ENTERING' ||
      c.state === 'WAITING_AT_DOOR' ||
      c.state === 'WALKING_TO_TABLE' ||
      c.state === 'SITTING_ORDERING' ||
      c.state === 'WAITING_FOR_FOOD'
    ) {
      c.hunger = Math.max(0, c.hunger - level.customerHungerRate * dt);
      if (c.hunger <= 0) {
        triggerCustomerDeath(state, c);
        continue;
      }
    }

    switch (c.state) {
      case 'ENTERING': {
        const done = moveAlongWaypoints(c, dt);
        if (done) {
          c.state = 'WAITING_AT_DOOR';
          c.stateTimer = GAME_CONFIG.DOOR_PAUSE_SEC;
          c.facing = 'NE';
        }
        break;
      }

      case 'WAITING_AT_DOOR': {
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          c.state = 'WALKING_TO_TABLE';
          c.waypoints = seat.fromDoorPath.map((p) => ({...p}));
        }
        break;
      }

      case 'WALKING_TO_TABLE': {
        const done = moveAlongWaypoints(c, dt);
        if (done) {
          c.state = 'SITTING_ORDERING';
          c.stateTimer = GAME_CONFIG.ORDER_THINK_SEC;
          c.facing = seat.facing;
        }
        break;
      }

      case 'SITTING_ORDERING': {
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          const recipe = pickCustomerRecipe(level, c.number);
          const order: OrderTicket = {
            id: nextId('ord'),
            customerNumber: c.number,
            recipeId: recipe.id,
            recipeName: recipe.name,
            price: recipe.price,
            status: 'PENDING',
          };
          c.order = order;
          c.state = 'WAITING_FOR_FOOD';
          syncActiveOrderSummary(state);
          state.pendingSounds.push('CUSTOMER_ORDER');
          addFeedback(state, c.pos, `${recipe.name}!`, '#ffe8a3', 48);
        }
        break;
      }

      case 'WAITING_FOR_FOOD': {
        // Waits at table until matching pizza arrives or hunger reaches zero
        break;
      }

      case 'WALKING_TO_COUNTER': {
        const done = moveAlongWaypoints(c, dt);
        if (done) {
          c.facing = 'SE';
          c.state = 'COLLECTING_AND_PAYING';
          c.stateTimer = GAME_CONFIG.COLLECT_PAY_SEC;
        }
        break;
      }

      case 'COLLECTING_AND_PAYING': {
        c.stateTimer -= dt;
        if (c.stateTimer <= 0) {
          if (
            servingCounter?.pizza &&
            servingCounter.pizza.bakeState === 'COOKED' &&
            (!c.claimedPizzaId || servingCounter.pizza.id === c.claimedPizzaId)
          ) {
            c.carryingPizza = servingCounter.pizza;
            servingCounter.pizza = null;
          }
          c.claimedPizzaId = null;
          const payout = c.order ? c.order.price : RECIPES.margherita.price;
          state.stats.moneyEarned += payout;
          state.stats.customersServed += 1;
          if (c.order) {
            c.order.status = 'COMPLETED';
          }
          syncActiveOrderSummary(state);
          state.pendingSounds.push('CASH_PAY');
          const payTile = servingCounter?.tile ?? {x: 4, y: 2};
          addFeedback(state, {x: payTile.x, y: payTile.y + 0.3}, `+$${payout}`, '#8ce99a', 46);

          c.state = 'LEAVING';
          c.waypoints = seat.exitPath.map((p) => ({...p}));
        }
        break;
      }

      case 'LEAVING': {
        const done = moveAlongWaypoints(c, dt);
        if (done) {
          state.customers.splice(i, 1);
          state.nextCustomerDelay = Math.min(state.nextCustomerDelay, level.customerRespawnDelaySec);
        }
        break;
      }

      case 'DEAD':
      case 'BEING_CARRIED':
        // Remains still until collected by the recovery worker
        break;
    }
  }
}

function updateRecoveryWorker(state: GameState, dt: number): void {
  const level = getLevelConfig(state.levelId);
  const rw = level.layout.recoveryWaypoints;
  const w = state.recoveryWorker;

  switch (w.state) {
    case 'IDLE': {
      while (w.queue.length > 0) {
        const nextCustId = w.queue[0];
        const target = state.customers.find((c) => c.id === nextCustId && c.state === 'DEAD');
        if (!target) {
          w.queue.shift();
          continue;
        }
        const seat = getSeatById(level, target.seatId);
        w.targetCustomerId = target.id;
        w.state = 'COLLECTING';
        const route =
          w.pos.x < level.layout.kitchenSplitX - 0.4
            ? seat.recoveryFromDiningPath
            : seat.recoveryFromKitchenPath;
        w.waypoints = route.map((p) => ({...p}));
        return;
      }

      // Stroll naturally like a waiter checking the room while idle
      if (w.waypoints.length === 0) {
        w.stateTimer -= dt;
        if (w.stateTimer <= 0) {
          const patrol = rw.IDLE_PATROL;
          w.idlePatrolIndex = (w.idlePatrolIndex + 1) % patrol.length;
          w.waypoints = [{...patrol[w.idlePatrolIndex]}];
        }
      } else {
        const {done, vx, vy} = movePointEntityAlongWaypoints(
          w.pos,
          w.waypoints,
          GAME_CONFIG.RECOVERY_PATROL_SPEED,
          dt,
        );
        if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
          w.facing = gridVectorToFacing(vx, vy, w.facing);
          w.animTimer += dt * 6.0;
        }
        if (done) {
          w.facing = 'NE';
          w.stateTimer = GAME_CONFIG.RECOVERY_PATROL_PAUSE_SEC;
        }
      }
      break;
    }

    case 'COLLECTING': {
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        w.pos,
        w.waypoints,
        GAME_CONFIG.RECOVERY_WORKER_SPEED,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        w.facing = gridVectorToFacing(vx, vy, w.facing);
        w.animTimer += dt * 7.5;
      }
      if (done) {
        w.state = 'CARRYING';
        w.stateTimer = GAME_CONFIG.RECOVERY_PICKUP_SEC;
        w.facing = 'NW';
      }
      break;
    }

    case 'CARRYING': {
      w.stateTimer -= dt;
      if (w.stateTimer <= 0) {
        const idx = state.customers.findIndex(
          (c) => c.id === w.targetCustomerId && c.state === 'DEAD',
        );
        if (idx >= 0) {
          const [picked] = state.customers.splice(idx, 1);
          const seat = getSeatById(level, picked.seatId);
          picked.state = 'BEING_CARRIED';
          w.carryingCustomer = picked;
          if (w.queue[0] === picked.id) {
            w.queue.shift();
          }
          // Free the table chair immediately for a new customer
          state.nextCustomerDelay = Math.min(state.nextCustomerDelay, level.customerRespawnDelaySec);
          w.state = 'TRANSPORTING';
          w.waypoints = seat.recoveryToGrinderPath.map((p) => ({...p}));
        } else {
          if (w.queue[0] === w.targetCustomerId) {
            w.queue.shift();
          }
          w.targetCustomerId = null;
          w.state = 'RETURNING';
          w.waypoints = rw.RETURN_IDLE.map((p) => ({...p}));
        }
      }
      break;
    }

    case 'TRANSPORTING': {
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        w.pos,
        w.waypoints,
        GAME_CONFIG.RECOVERY_WORKER_SPEED * 0.9,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        w.facing = gridVectorToFacing(vx, vy, w.facing);
        w.animTimer += dt * 7.0;
      }
      if (done) {
        w.facing = 'SE';
        w.state = 'DEPOSITING';
        w.stateTimer = GAME_CONFIG.RECOVERY_DEPOSIT_SEC;
      }
      break;
    }

    case 'DEPOSITING': {
      // Wait cleanly if grinder already has a loaded or active body
      if (state.grinder.status !== 'IDLE') {
        break;
      }
      w.stateTimer -= dt;
      if (w.stateTimer <= 0) {
        if (w.carryingCustomer) {
          state.grinder.status = 'LOADED';
          state.grinder.progress = 0;
          state.grinder.bodyCustomerId = w.carryingCustomer.id;
          w.carryingCustomer = null;
          w.targetCustomerId = null;
        }

        if (w.queue.length > 0) {
          w.state = 'IDLE';
        } else {
          w.state = 'RETURNING';
          w.waypoints = rw.RETURN_IDLE.map((p) => ({...p}));
        }
      }
      break;
    }

    case 'RETURNING': {
      if (w.queue.length > 0) {
        w.state = 'IDLE';
        break;
      }
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        w.pos,
        w.waypoints,
        GAME_CONFIG.RECOVERY_WORKER_SPEED,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        w.facing = gridVectorToFacing(vx, vy, w.facing);
        w.animTimer += dt * 7.5;
      }
      if (done) {
        w.facing = 'NW';
        w.state = 'IDLE';
        w.stateTimer = 0.6;
      }
      break;
    }
  }
}

function updateGrinder(state: GameState, dt: number): void {
  if (state.grinder.status !== 'WORKING') return;

  const level = getLevelConfig(state.levelId);
  const grinderStation = state.stations.find((s) => s.type === 'GRINDER_STATION');
  state.grinder.progress += dt / GAME_CONFIG.GRINDER_PROCESS_SEC;

  if (Math.random() < dt * 5.0) {
    spawnSmokeParticle(
      state,
      grinderStation?.tile ?? {x: 8, y: 5},
      42,
      Math.random() > 0.5 ? '#f5d0a9' : '#e07a5f',
    );
  }

  if (state.grinder.progress >= 1) {
    state.grinder.status = 'IDLE';
    state.grinder.progress = 0;
    state.grinder.bodyCustomerId = null;

    state.grinderOutput.dough += level.grinderYield.dough;
    state.grinderOutput.sauce += level.grinderYield.sauce;
    state.grinderOutput.meat += level.grinderYield.meat;
    state.grinderOutput.sausage += level.grinderYield.sausage;
    state.stats.customersProcessed += 1;
  }
}

const TALL_SIGHT_BLOCKER_KINDS = new Set([
  'DIVIDER_MENU',
  'DIVIDER_WALL',
  'OVEN_BRICK',
]);

function hasInspectorLineOfSight(
  level: LevelConfig,
  inspector: InspectorEntity,
  target: GridPoint,
  maxRange: number,
  requireFacing: boolean,
): boolean {
  const dx = target.x - inspector.pos.x;
  const dy = target.y - inspector.pos.y;
  const dist = Math.hypot(dx, dy);
  if (dist > maxRange) return false;

  if (requireFacing && dist > 0.35) {
    const face = facingToGridUnit(inspector.facing);
    const dot = (dx * face.x + dy * face.y) / dist;
    if (dot < 0.05) return false;
  }

  const steps = Math.max(6, Math.ceil(dist * 6));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const sx = inspector.pos.x + dx * t;
    const sy = inspector.pos.y + dy * t;
    for (const prop of level.layout.staticProps) {
      if (!TALL_SIGHT_BLOCKER_KINDS.has(prop.kind)) continue;
      if (
        sx >= prop.gx - 0.44 &&
        sx <= prop.gx + 0.44 &&
        sy >= prop.gy - 0.44 &&
        sy <= prop.gy + 0.44
      ) {
        return false;
      }
    }
  }

  return true;
}

function findVisibleInspectorEvidence(
  state: GameState,
  ins: InspectorEntity,
): {reason: string; evidencePos: GridPoint; followTargetKind: 'RECOVERY_WORKER' | 'CHEF'} | null {
  const level = getLevelConfig(state.levelId);
  const isInspectingKitchen =
    ins.locomotionState === 'INVESTIGATING_KITCHEN' ||
    ins.locomotionState === 'FOLLOWING_TO_KITCHEN' ||
    ins.locomotionState === 'UPSET_REACTING';
  const maxRange = isInspectingKitchen
    ? GAME_CONFIG.INSPECTOR_INVESTIGATE_RANGE
    : GAME_CONFIG.INSPECTOR_NORMAL_RANGE;
  const requireFacing = !isInspectingKitchen;

  // 1. Deceased customer currently visible
  for (const cust of state.customers) {
    if (
      cust.state === 'DEAD' &&
      hasInspectorLineOfSight(level, ins, cust.pos, maxRange, requireFacing)
    ) {
      return {
        reason: 'Saw a deceased customer in the dining room',
        evidencePos: cust.pos,
        followTargetKind: 'RECOVERY_WORKER',
      };
    }
  }

  // 2. Staff collecting or carrying a body in view
  if (
    (state.recoveryWorker.carryingCustomer || state.recoveryWorker.state === 'CARRYING') &&
    hasInspectorLineOfSight(level, ins, state.recoveryWorker.pos, maxRange, requireFacing)
  ) {
    return {
      reason: state.recoveryWorker.carryingCustomer
        ? 'Saw staff carrying a body toward the kitchen'
        : 'Saw staff collecting a body in the dining room',
      evidencePos: state.recoveryWorker.pos,
      followTargetKind: 'RECOVERY_WORKER',
    };
  }

  // 3. Body loaded or actively being processed in the grinder
  const grinderStation = state.stations.find((s) => s.type === 'GRINDER_STATION');
  const grinderPos: GridPoint = grinderStation?.tile ?? {x: 8, y: 5};
  if (
    (state.grinder.status === 'WORKING' || state.grinder.status === 'LOADED') &&
    hasInspectorLineOfSight(level, ins, grinderPos, maxRange, requireFacing)
  ) {
    return {
      reason: 'Saw the kitchen grinder processing a body',
      evidencePos: grinderPos,
      followTargetKind: 'CHEF',
    };
  }

  // 4. Suspicious ingredients (meat / sausage) currently carried by any chef
  for (const chef of state.chefs) {
    if (chef.holding?.kind !== 'portion') continue;
    if (chef.holding.ingredient !== 'sausage' && chef.holding.ingredient !== 'meat') continue;
    if (!hasInspectorLineOfSight(level, ins, chef.pos, maxRange, requireFacing)) continue;

    return {
      reason:
        chef.holding.ingredient === 'sausage'
          ? 'Spotted suspicious freshly made sausage links being carried'
          : 'Spotted suspicious raw meat cuts being carried',
      evidencePos: chef.pos,
      followTargetKind: 'CHEF',
    };
  }

  // 5. Suspicious ingredients (meat / sausage) visible on grinder output tray
  const out = state.grinderOutput;
  const grinderOutputStation = state.stations.find((s) => s.type === 'GRINDER_OUTPUT');
  const outPos: GridPoint = grinderOutputStation?.tile ?? {x: 8, y: 6};
  if (
    (out.meat > 0 || out.sausage > 0) &&
    hasInspectorLineOfSight(level, ins, outPos, maxRange, requireFacing)
  ) {
    return {
      reason: 'Found suspicious freshly ground meat and sausage on output tray',
      evidencePos: outPos,
      followTargetKind: 'CHEF',
    };
  }

  // 6. Unmarked meat / sausage crates visible when inspecting inside the kitchen
  if (isInspectingKitchen || ins.pos.x > level.layout.kitchenSplitX + 0.2) {
    const sausageCrate = state.stations.find((s) => s.type === 'SAUSAGE_CRATE');
    if (
      sausageCrate &&
      state.crates.sausage.count > 0 &&
      hasInspectorLineOfSight(level, ins, sausageCrate.tile, maxRange, false)
    ) {
      return {
        reason: 'Inspected the unmarked sausage crate',
        evidencePos: sausageCrate.tile,
        followTargetKind: 'CHEF',
      };
    }
    const meatCrate = state.stations.find((s) => s.type === 'MEAT_CRATE');
    if (
      meatCrate &&
      state.crates.meat.count > 0 &&
      hasInspectorLineOfSight(level, ins, meatCrate.tile, maxRange, false)
    ) {
      return {
        reason: 'Inspected the unmarked meat crate',
        evidencePos: meatCrate.tile,
        followTargetKind: 'CHEF',
      };
    }
  }

  return null;
}

function startInspectorFollowToKitchen(
  state: GameState,
  evidence: {reason: string; evidencePos: GridPoint; followTargetKind: 'RECOVERY_WORKER' | 'CHEF'},
): void {
  const ins = state.inspector;
  if (ins.locomotionState === 'FOLLOWING_TO_KITCHEN' || ins.behaviorState === 'DISCOVERY') return;

  const level = getLevelConfig(state.levelId);
  ins.behaviorState = 'SUSPICIOUS';
  ins.locomotionState = 'FOLLOWING_TO_KITCHEN';
  ins.suspiciousAlertTimer = 2.5;
  ins.discoveryReason = evidence.reason;
  ins.discoveryEvidencePos = {...evidence.evidencePos};
  ins.followTargetKind = evidence.followTargetKind;
  ins.claimedPizzaId = null;

  if (ins.order && ins.order.status !== 'COMPLETED') {
    ins.order = null;
    syncActiveOrderSummary(state);
  }

  ins.waypoints = level.layout.buildDiningToKitchenPath(ins.pos);
  state.pendingSounds.push('INSPECTOR_SUSPICIOUS');
  addFeedback(state, ins.pos, 'Hey! Wait Right There!', '#ff6b6b', 54);
}

function triggerInspectorDiscovery(
  state: GameState,
  reason: string,
  evidencePos: GridPoint | null,
): void {
  const ins = state.inspector;
  if (ins.behaviorState === 'DISCOVERY') return;

  ins.suspicion = ins.maxSuspicion;
  ins.behaviorState = 'DISCOVERY';
  ins.locomotionState = 'DISCOVERED_FREEZE';
  ins.visitOutcome = 'DISCOVERY';
  ins.waypoints = [];
  ins.discoveryTimer = GAME_CONFIG.INSPECTOR_DISCOVERY_BEAT_SEC;
  ins.discoveryReason = reason;
  ins.discoveryEvidencePos = evidencePos ? {...evidencePos} : {...ins.pos};
  ins.claimedPizzaId = null;

  const lookTarget = evidencePos ?? state.chefs[state.activeChefIndex]?.pos;
  if (lookTarget) {
    ins.facing = gridVectorToFacing(
      lookTarget.x - ins.pos.x,
      lookTarget.y - ins.pos.y,
      ins.facing,
    );
  }

  if (ins.order && ins.order.status !== 'COMPLETED') {
    ins.order = null;
    syncActiveOrderSummary(state);
  }

  for (const chef of state.chefs) {
    chef.isMoving = false;
  }

  state.highlightedPrompt = null;
  state.pendingSounds.push('INSPECTOR_DISCOVERY');
  addFeedback(state, ins.pos, 'SHUTTING YOU DOWN!', '#ff4d4d', 58);
}

function startInspectorKitchenInvestigation(state: GameState): void {
  const ins = state.inspector;
  if (ins.locomotionState === 'INVESTIGATING_KITCHEN') return;

  const level = getLevelConfig(state.levelId);
  ins.behaviorState = 'SUSPICIOUS';
  ins.locomotionState = 'INVESTIGATING_KITCHEN';
  ins.suspiciousAlertTimer = 2.5;
  ins.cleanInspectTimer = 0;
  ins.claimedPizzaId = null;

  if (ins.order && ins.order.status !== 'COMPLETED') {
    ins.order = null;
    syncActiveOrderSummary(state);
  }

  const route = level.layout.inspectorWaypoints.KITCHEN_INVESTIGATE_LOOP.map((p) => ({...p}));
  if (ins.pos.x > level.layout.kitchenSplitX + 0.2) {
    ins.waypoints = route.slice(Math.min(2, Math.max(0, route.length - 1)));
  } else {
    ins.waypoints = route;
  }

  state.pendingSounds.push('INSPECTOR_SUSPICIOUS');
  addFeedback(state, ins.pos, 'Suspicious! Checking Kitchen', '#ff6b6b', 54);
}

export function setInspectorEnabled(state: GameState, enabled: boolean): void {
  state.inspectorEnabled = enabled;
  const ins = state.inspector;
  if (!enabled) {
    ins.hasArrived = false;
    ins.visitOutcome = 'NONE';
    ins.behaviorState = 'NORMAL';
    ins.locomotionState = 'OFFSITE';
    ins.seatId = null;
    ins.waypoints = [];
    ins.stateTimer = 0;
    ins.patience = ins.maxPatience;
    ins.suspicion = 0;
    ins.order = null;
    ins.carryingPizza = null;
    ins.claimedPizzaId = null;
    ins.suspiciousAlertTimer = 0;
    ins.discoveryTimer = 0;
    ins.discoveryReason = null;
    ins.discoveryEvidencePos = null;
    ins.followTargetKind = 'NONE';
    ins.cleanInspectTimer = 0;
    syncActiveOrderSummary(state);
    return;
  }

  if (!ins.hasArrived && ins.nextArrivalSec <= state.elapsedTime) {
    const level = getLevelConfig(state.levelId);
    const delaySec = level.inspectorEnabled
      ? level.inspectorArrivalSec
      : GAME_CONFIG.INSPECTOR_ARRIVAL_SEC;
    ins.nextArrivalSec = state.elapsedTime + delaySec;
  }
}

function updateInspector(state: GameState, dt: number): void {
  if (!state.inspectorEnabled) return;
  const ins = state.inspector;
  const level = getLevelConfig(state.levelId);
  const iw = level.layout.inspectorWaypoints;

  // Scheduled arrival (initial or revisit)
  if (!ins.hasArrived) {
    if (state.elapsedTime >= ins.nextArrivalSec) {
      ins.hasArrived = true;
      ins.visitOutcome = 'NONE';
      ins.behaviorState = 'NORMAL';
      ins.locomotionState = 'ENTERING';
      ins.seatId = null;
      ins.patience = ins.maxPatience;
      ins.suspicion = 0;
      ins.order = null;
      ins.carryingPizza = null;
      ins.claimedPizzaId = null;
      ins.discoveryReason = null;
      ins.discoveryEvidencePos = null;
      ins.followTargetKind = 'NONE';
      ins.pos = {...iw.SPAWN};
      ins.facing = 'SE';
      ins.waypoints = [
        {...iw.INSIDE_DOOR},
        {...iw.WAIT_SPOT},
      ];
      state.pendingSounds.push('INSPECTOR_ARRIVE');
      addFeedback(state, {x: 1.0, y: 4.0}, 'Inspector Arrived!', '#9ec5fe', 52);
    }
    return;
  }

  if (ins.locomotionState === 'LEFT_CLEAN' || ins.locomotionState === 'OFFSITE') {
    return;
  }

  if (ins.suspiciousAlertTimer > 0) {
    ins.suspiciousAlertTimer = Math.max(0, ins.suspiciousAlertTimer - dt);
  }

  // Handle angry discovery shout beat before Game Over modal opens
  if (ins.behaviorState === 'DISCOVERY') {
    ins.animTimer += dt * 10.0;
    ins.discoveryTimer -= dt;
    if (ins.discoveryTimer <= 0) {
      state.phase = 'SHIFT_RESULTS';
      state.shiftOutcome = 'DISCOVERED';
      state.highlightedPrompt = null;
    }
    return;
  }

  // 1. Deterministic visibility check on actual current physical evidence
  if (ins.locomotionState !== 'FOLLOWING_TO_KITCHEN') {
    const evidence = findVisibleInspectorEvidence(state, ins);
    if (evidence) {
      if (ins.pos.x < level.layout.kitchenSplitX + 0.2) {
        startInspectorFollowToKitchen(state, evidence);
      } else {
        triggerInspectorDiscovery(state, evidence.reason, evidence.evidencePos);
        return;
      }
    }
  }

  // 2. Animation timing for stationary states
  if (ins.behaviorState === 'IMPATIENT' && ins.waypoints.length === 0) {
    ins.animTimer += dt * 4.5;
  }

  // 3. Locomotion state machine
  const servingCounter = state.stations.find((s) => s.type === 'SERVING_COUNTER');
  const seat = getSeatById(level, ins.seatId);

  switch (ins.locomotionState) {
    case 'ENTERING': {
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        ins.pos,
        ins.waypoints,
        GAME_CONFIG.INSPECTOR_SPEED,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        ins.facing = gridVectorToFacing(vx, vy, ins.facing);
        ins.animTimer += dt * 6.5;
      }
      if (done) {
        ins.locomotionState = 'WAITING_AT_DOOR';
        ins.stateTimer = 0.55;
        ins.facing = 'NE';
      }
      break;
    }

    case 'WAITING_AT_DOOR': {
      ins.stateTimer -= dt;
      if (ins.stateTimer <= 0) {
        const freeSeat = findFreeSeat(state, 'seat_4') ?? findFreeSeat(state);
        if (freeSeat) {
          ins.seatId = freeSeat.id;
          ins.locomotionState = 'WALKING_TO_TABLE';
          ins.waypoints = freeSeat.fromDoorPath.map((p) => ({...p}));
        }
      }
      break;
    }

    case 'WALKING_TO_TABLE': {
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        ins.pos,
        ins.waypoints,
        GAME_CONFIG.INSPECTOR_SPEED,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        ins.facing = gridVectorToFacing(vx, vy, ins.facing);
        ins.animTimer += dt * 6.5;
      }
      if (done) {
        ins.locomotionState = 'SITTING_ORDERING';
        ins.stateTimer = GAME_CONFIG.ORDER_THINK_SEC;
        ins.facing = seat.facing;
      }
      break;
    }

    case 'SITTING_ORDERING': {
      ins.stateTimer -= dt;
      if (ins.stateTimer <= 0) {
        const recipe = RECIPES.margherita;
        const order: OrderTicket = {
          id: nextId('ord_insp'),
          customerNumber: 0,
          recipeId: recipe.id,
          recipeName: recipe.name,
          price: recipe.price,
          status: 'PENDING',
          isInspector: true,
        };
        ins.order = order;
        syncActiveOrderSummary(state);
        ins.locomotionState = 'WAITING_FOR_FOOD';
        ins.behaviorState = 'NORMAL';
        ins.stateTimer = 0;
        state.pendingSounds.push('CUSTOMER_ORDER');
        addFeedback(state, ins.pos, `Inspector: ${recipe.name}!`, '#ffe8a3', 50);
      }
      break;
    }

    case 'WAITING_FOR_FOOD': {
      if (ins.order) {
        ins.patience = Math.max(0, ins.patience - GAME_CONFIG.INSPECTOR_PATIENCE_RATE * dt);
        const patienceRatio = ins.patience / ins.maxPatience;

        if (
          ins.patience <= 0 ||
          patienceRatio <= GAME_CONFIG.INSPECTOR_SUSPICIOUS_THRESHOLD_RATIO
        ) {
          ins.patience = 0;
          startInspectorKitchenInvestigation(state);
        } else if (patienceRatio < GAME_CONFIG.INSPECTOR_IMPATIENT_THRESHOLD_RATIO) {
          ins.behaviorState = 'IMPATIENT';
        } else {
          ins.behaviorState = 'NORMAL';
        }
      }
      break;
    }

    case 'WALKING_TO_COUNTER': {
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        ins.pos,
        ins.waypoints,
        GAME_CONFIG.INSPECTOR_SPEED,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        ins.facing = gridVectorToFacing(vx, vy, ins.facing);
        ins.animTimer += dt * 6.5;
      }
      if (done) {
        ins.facing = 'SE';
        ins.locomotionState = 'COLLECTING_AND_PAYING';
        ins.stateTimer = GAME_CONFIG.COLLECT_PAY_SEC;
      }
      break;
    }

    case 'COLLECTING_AND_PAYING': {
      ins.stateTimer -= dt;
      if (ins.stateTimer <= 0) {
        if (
          servingCounter?.pizza &&
          servingCounter.pizza.bakeState === 'COOKED' &&
          (!ins.claimedPizzaId || servingCounter.pizza.id === ins.claimedPizzaId)
        ) {
          ins.carryingPizza = servingCounter.pizza;
          servingCounter.pizza = null;
        }
        ins.claimedPizzaId = null;
        const payout = ins.order ? ins.order.price : RECIPES.margherita.price;
        state.stats.moneyEarned += payout;
        state.stats.customersServed += 1;
        if (ins.order) {
          ins.order.status = 'COMPLETED';
        }
        syncActiveOrderSummary(state);
        ins.behaviorState = 'NORMAL';
        state.pendingSounds.push('CASH_PAY');
        const payTile = level.layout.servingRegisterTile;
        addFeedback(state, {x: payTile.x, y: payTile.y + 0.3}, `+$${payout}`, '#8ce99a', 46);

        ins.locomotionState = 'RETURNING_TO_TABLE';
        ins.waypoints = seat.fromCounterPath.map((p) => ({...p}));
      }
      break;
    }

    case 'RETURNING_TO_TABLE': {
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        ins.pos,
        ins.waypoints,
        GAME_CONFIG.INSPECTOR_SPEED,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        ins.facing = gridVectorToFacing(vx, vy, ins.facing);
        ins.animTimer += dt * 6.5;
      }
      if (done) {
        ins.facing = seat.facing;
        ins.locomotionState = 'EATING';
        ins.stateTimer = GAME_CONFIG.INSPECTOR_EAT_DURATION_SEC;
      }
      break;
    }

    case 'EATING': {
      ins.animTimer += dt * 3.0;
      ins.stateTimer -= dt;
      if (ins.stateTimer <= 0) {
        ins.carryingPizza = null;
        ins.visitOutcome = 'SATISFIED';
        ins.behaviorState = 'NORMAL';
        ins.locomotionState = 'LEAVING_CLEAN';
        ins.waypoints = seat.exitPath.map((p) => ({...p}));
        addFeedback(state, ins.pos, 'Satisfied! Passed', '#8ce99a', 50);
      }
      break;
    }

    case 'FOLLOWING_TO_KITCHEN': {
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        ins.pos,
        ins.waypoints,
        GAME_CONFIG.INSPECTOR_FOLLOW_SPEED,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        ins.facing = gridVectorToFacing(vx, vy, ins.facing);
        ins.animTimer += dt * 7.5;
      }
      if (ins.pos.x >= level.layout.kitchenSplitX + 1.15 || done) {
        const freshEvidence = findVisibleInspectorEvidence(state, ins);
        const targetPos =
          freshEvidence?.evidencePos ??
          state.chefs[state.activeChefIndex]?.pos ??
          ins.discoveryEvidencePos;
        triggerInspectorDiscovery(
          state,
          freshEvidence?.reason ?? ins.discoveryReason ?? 'Followed suspicious activity into the kitchen',
          targetPos,
        );
      }
      break;
    }

    case 'INVESTIGATING_KITCHEN': {
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        ins.pos,
        ins.waypoints,
        GAME_CONFIG.INSPECTOR_INVESTIGATE_SPEED,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        ins.facing = gridVectorToFacing(vx, vy, ins.facing);
        ins.animTimer += dt * 6.5;
      }
      if (done) {
        // Reached the end of kitchen inspection with no visible evidence -> failed inspection, slightly upset
        ins.locomotionState = 'UPSET_REACTING';
        ins.visitOutcome = 'FAILED_INSPECTION';
        ins.stateTimer = GAME_CONFIG.INSPECTOR_UPSET_REACT_SEC;
        const targetChef = state.chefs[state.activeChefIndex] ?? state.chefs[0];
        if (targetChef) {
          ins.facing = gridVectorToFacing(
            targetChef.pos.x - ins.pos.x,
            targetChef.pos.y - ins.pos.y,
            ins.facing,
          );
        }
        addFeedback(state, ins.pos, 'Too Slow! I Will Be Back', '#ffa94d', 52);
      }
      break;
    }

    case 'UPSET_REACTING': {
      ins.animTimer += dt * 5.0;
      ins.stateTimer -= dt;
      if (ins.stateTimer <= 0) {
        ins.locomotionState = 'LEAVING_CLEAN';
        ins.waypoints = iw.EXIT_FROM_KITCHEN.map((p) => ({...p}));
      }
      break;
    }

    case 'LEAVING_CLEAN': {
      const {done, vx, vy} = movePointEntityAlongWaypoints(
        ins.pos,
        ins.waypoints,
        GAME_CONFIG.INSPECTOR_SPEED,
        dt,
      );
      if (Math.abs(vx) > 0.0001 || Math.abs(vy) > 0.0001) {
        ins.facing = gridVectorToFacing(vx, vy, ins.facing);
        ins.animTimer += dt * 6.5;
      }
      if (done) {
        const revisitDelay =
          ins.visitOutcome === 'FAILED_INSPECTION'
            ? GAME_CONFIG.INSPECTOR_REVISIT_FAILED_INSPECTION_DELAY_SEC
            : GAME_CONFIG.INSPECTOR_REVISIT_SERVED_DELAY_SEC;

        ins.hasArrived = false;
        ins.locomotionState = 'OFFSITE';
        ins.behaviorState = 'NORMAL';
        ins.visitOutcome = 'NONE';
        ins.seatId = null;
        ins.patience = ins.maxPatience;
        ins.suspicion = 0;
        ins.order = null;
        ins.carryingPizza = null;
        ins.claimedPizzaId = null;
        ins.discoveryReason = null;
        ins.discoveryEvidencePos = null;
        ins.followTargetKind = 'NONE';
        ins.cleanInspectTimer = 0;
        ins.nextArrivalSec = state.elapsedTime + revisitDelay;
      }
      break;
    }
  }
}

export function updateGameState(
  state: GameState,
  rawDt: number,
  input: InputState,
  p2Input?: InputState,
): void {
  const dt = Math.min(rawDt, 0.05);
  state.elapsedTime += dt;

  for (let i = state.feedbacks.length - 1; i >= 0; i--) {
    const fb = state.feedbacks[i];
    fb.life -= dt;
    fb.zOffset += dt * 16;
    if (fb.life <= 0) {
      state.feedbacks.splice(i, 1);
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.zOffset += pt.vz * dt;
    if (pt.life <= 0) {
      state.particles.splice(i, 1);
    }
  }

  if (state.statusHintTimer > 0) {
    state.statusHintTimer -= dt;
    if (state.statusHintTimer <= 0) {
      state.statusHint = null;
    }
  }

  if (state.phase !== 'PLAYING') return;

  // During dramatic inspector discovery reaction, pause shift & actors cleanly until ResultsModal opens
  if (state.inspector.behaviorState === 'DISCOVERY') {
    updateInspector(state, dt);
    return;
  }

  // Shift countdown
  state.stats.timeRemainingSec = Math.max(0, state.stats.timeRemainingSec - dt);
  if (
    state.stats.timeRemainingSec <= 5 &&
    !state.shiftEndingSoundTriggered &&
    state.stats.timeRemainingSec > 0
  ) {
    state.shiftEndingSoundTriggered = true;
    state.pendingSounds.push('SHIFT_END');
  }

  if (state.stats.timeRemainingSec <= 0) {
    state.phase = 'SHIFT_RESULTS';
    state.shiftOutcome = 'SURVIVED';
    state.highlightedPrompt = null;
    state.p2HighlightedPrompt = null;
    if (!state.shiftEndingSoundTriggered) {
      state.shiftEndingSoundTriggered = true;
      state.pendingSounds.push('SHIFT_END');
    }
    return;
  }

  const p2Idx = state.gameMode === 'LOCAL_COOP' ? state.p2ActiveChefIndex : null;

  // Move active chef(s) only; keep unassigned chefs stationary in their exact positions
  for (let i = 0; i < state.chefs.length; i++) {
    if (i !== state.activeChefIndex && i !== p2Idx) {
      state.chefs[i].isMoving = false;
    }
  }
  const activeChef = state.chefs[state.activeChefIndex];
  if (activeChef) {
    moveChef(state, activeChef, dt, input);
    state.highlightedPrompt = findBestStationPrompt(state, activeChef, getPlayerKeyHint(state, 1));
  }
  if (p2Idx !== null && state.chefs[p2Idx]) {
    const p2Chef = state.chefs[p2Idx];
    moveChef(
      state,
      p2Chef,
      dt,
      p2Input ?? {up: false, down: false, left: false, right: false},
    );
    state.p2HighlightedPrompt = findBestStationPrompt(state, p2Chef, getPlayerKeyHint(state, 2));
  } else {
    state.p2HighlightedPrompt = null;
  }

  // Update oven baking automatically
  for (const station of state.stations) {
    if (station.type === 'PIZZA_OVEN' && station.pizza && station.pizza.bakeState === 'BAKING') {
      const recipe = RECIPES[station.pizza.recipeId];
      station.pizza.bakeProgress += dt / recipe.bakeDurationSec;

      if (Math.random() < dt * 4.5) {
        spawnSmokeParticle(state, station.tile, 54);
      }

      if (station.pizza.bakeProgress >= 1) {
        station.pizza.bakeProgress = 1;
        station.pizza.bakeState = 'COOKED';
      }
    }
  }

  updateGrinder(state, dt);
  updateCustomers(state, dt);
  updateRecoveryWorker(state, dt);
  updateInspector(state, dt);
  updateTutorialState(state, dt);
}
