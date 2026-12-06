import {gridToScreen} from './isometric';
import {
  GameState,
  TutorialState,
} from './types';

export function createInitialTutorialState(): TutorialState {
  return {
    visitedPrepTable: false,
    firstPizzaServed: false,
    replenishmentIntroduced: false,
    replenishmentGrinderInteracted: false,
    replenishmentDoughCollected: false,
    replenishmentSauceCollected: false,
    introducedMeatStorage: false,
    introducedSausageStorage: false,
    firstNonMargheritaServed: false,
    introducedInspector: false,
    inspectorIntroTimer: 0,
  };
}

export interface VisualGuidanceTarget {
  screenX: number;
  screenY: number;
  isThreat?: boolean;
  stationId?: string;
  floorItemId?: string;
  text?: string;
}

/**
 * Updates tutorial flags based on active gameplay events.
 */
export function updateTutorialState(state: GameState, dt: number): void {
  if (state.phase !== 'PLAYING') return;

  const tut = state.tutorialState;

  // Track first customer served
  if (state.stats.customersServed > 0 && !tut.firstPizzaServed) {
    tut.firstPizzaServed = true;
  }

  // Track Level 1 replenishment progression
  if (state.levelId === 1) {
    if (
      !tut.replenishmentGrinderInteracted &&
      (state.grinder.status === 'WORKING' ||
        state.stats.customersProcessed > 0 ||
        state.grinderOutput.dough > 0 ||
        state.grinderOutput.sauce > 0)
    ) {
      tut.replenishmentGrinderInteracted = true;
    }

    if (tut.replenishmentGrinderInteracted && !tut.replenishmentDoughCollected) {
      const chefHoldingFilledBag = state.chefs.some(
        (c) =>
          c.holding?.kind === 'container' &&
          c.holding.container.containerType === 'bag' &&
          c.holding.container.fill > 0,
      );
      if (chefHoldingFilledBag) {
        tut.replenishmentDoughCollected = true;
      }
    }

    if (tut.replenishmentDoughCollected && !tut.replenishmentSauceCollected) {
      const chefHoldingFilledBottle = state.chefs.some(
        (c) =>
          c.holding?.kind === 'container' &&
          c.holding.container.containerType === 'bottle' &&
          c.holding.container.fill > 0,
      );
      if (chefHoldingFilledBottle) {
        tut.replenishmentSauceCollected = true;
        tut.replenishmentIntroduced = true;
      }
    }
  }

  // Track Level 2 new ingredients interaction
  if (state.levelId === 2) {
    for (const chef of state.chefs) {
      if (chef.holding?.kind === 'portion') {
        if (chef.holding.ingredient === 'meat') {
          tut.introducedMeatStorage = true;
        } else if (chef.holding.ingredient === 'sausage') {
          tut.introducedSausageStorage = true;
        }
      }
    }
  }

  // Track Level 3 Inspector arrival
  if (state.inspectorEnabled && state.inspector.hasArrived) {
    if (!tut.introducedInspector) {
      tut.introducedInspector = true;
      tut.inspectorIntroTimer = 12.0; // Show initial inspector introduction
    } else if (tut.inspectorIntroTimer > 0) {
      tut.inspectorIntroTimer = Math.max(0, tut.inspectorIntroTimer - dt);
    }
  }
}

/**
 * Determines the single active visual guidance target based on actual gameplay state.
 * Returns null if no tutorial action is currently required.
 * STRICT RULE: Only ONE target/arrow at any given time.
 * Large directional arrows only — NO pixel-art icons.
 */
export function getActiveTutorialGuidance(state: GameState): VisualGuidanceTarget | null {
  if (state.phase !== 'PLAYING') return null;

  const levelId = state.levelId;
  const tut = state.tutorialState;

  // -------------------------------------------------------------
  // LEVEL 1: Pizza Workflow (10 Steps) -> Ingredient Replenishment
  // Sequence:
  // 1. Dough stock
  // 2. Preparation table
  // 3. Dough stock to return the bag
  // 4. Tomato sauce stock
  // 5. Preparation table
  // 6. Tomato sauce stock to return the bottle
  // 7. Cheese stock
  // 8. Preparation table
  // 9. Oven
  // 10. Serving counter
  // -------------------------------------------------------------
  if (levelId === 1) {
    // Phase 1: First Pizza Physical Assembly Workflow (10 Steps)
    if (!tut.firstPizzaServed && state.stats.customersServed === 0) {
      const prepCounters = state.stations.filter((s) => s.type === 'PREP_COUNTER');
      const prepWithPizza = prepCounters.find((s) => s.pizza !== null);
      const chefHoldingPizza = state.chefs.find((c) => c.holding?.kind === 'pizza');
      const chefHoldingDoughBag = state.chefs.find(
        (c) =>
          c.holding?.kind === 'container' &&
          c.holding.container.containerType === 'bag',
      );
      const chefHoldingSauceBottle = state.chefs.find(
        (c) =>
          c.holding?.kind === 'container' &&
          c.holding.container.containerType === 'bottle',
      );
      const chefHoldingCheese = state.chefs.find(
        (c) => c.holding?.kind === 'portion' && c.holding.ingredient === 'cheese',
      );

      const doughStation = state.stations.find((s) => s.type === 'DOUGH_STORAGE');
      const sauceStation = state.stations.find((s) => s.type === 'SAUCE_STORAGE');
      const cheeseStation = state.stations.find((s) => s.type === 'CHEESE_CRATE');
      const ovenStation = state.stations.find((s) => s.type === 'PIZZA_OVEN');
      const ovenPizza = ovenStation?.pizza ?? null;
      const servingCounter = state.stations.find((s) => s.type === 'SERVING_COUNTER');

      // Step 10: Serving counter (cooked pizza ready and carried)
      if (
        chefHoldingPizza &&
        chefHoldingPizza.holding?.kind === 'pizza' &&
        chefHoldingPizza.holding.pizza.bakeState === 'COOKED'
      ) {
        if (servingCounter) {
          const sc = gridToScreen(servingCounter.tile.x + 0.5, servingCounter.tile.y + 0.5);
          return {screenX: sc.x, screenY: sc.y - 20, stationId: servingCounter.id};
        }
      }

      // Cooked in oven -> point to oven to collect
      if (ovenPizza?.bakeState === 'COOKED' && ovenStation) {
        const sc = gridToScreen(ovenStation.tile.x + 0.5, ovenStation.tile.y + 0.5);
        return {screenX: sc.x - 11, screenY: sc.y - 21, stationId: ovenStation.id};
      }

      // If oven is actively baking, wait (no arrow)
      if (ovenPizza?.bakeState === 'BAKING') {
        return null;
      }

      // Step 9: Oven (raw pizza assembled on prep table or carried by chef)
      if (
        chefHoldingPizza &&
        chefHoldingPizza.holding?.kind === 'pizza' &&
        chefHoldingPizza.holding.pizza.bakeState === 'RAW'
      ) {
        if (ovenStation) {
          const sc = gridToScreen(ovenStation.tile.x + 0.5, ovenStation.tile.y + 0.5);
          return {screenX: sc.x - 11, screenY: sc.y - 21, stationId: ovenStation.id};
        }
      }

      if (
        prepWithPizza &&
        prepWithPizza.pizza &&
        prepWithPizza.pizza.bakeState === 'RAW' &&
        prepWithPizza.pizza.layers.length >= 3
      ) {
        if (ovenStation) {
          const sc = gridToScreen(ovenStation.tile.x + 0.5, ovenStation.tile.y + 0.5);
          return {screenX: sc.x - 11, screenY: sc.y - 21, stationId: ovenStation.id};
        }
      }

      // Prep table in-progress assembly (steps 3..8)
      if (prepWithPizza && prepWithPizza.pizza && prepWithPizza.pizza.bakeState === 'RAW') {
        const layers = prepWithPizza.pizza.layers;
        const targetSc = gridToScreen(prepWithPizza.tile.x + 0.5, prepWithPizza.tile.y + 0.5);

        // Layers = ['dough', 'sauce']
        if (layers.length === 2) {
          // Step 6: Tomato sauce stock to return the bottle
          if (chefHoldingSauceBottle && sauceStation) {
            const sc = gridToScreen(sauceStation.tile.x + 0.5, sauceStation.tile.y + 0.5);
            return {screenX: sc.x, screenY: sc.y - 20, stationId: sauceStation.id};
          }

          // Step 8: Preparation table (to place carried cheese)
          if (chefHoldingCheese) {
            return {screenX: targetSc.x, screenY: targetSc.y - 20, stationId: prepWithPizza.id};
          }

          // Step 7: Cheese stock (first time pointing to cheese stock)
          if (cheeseStation) {
            const sc = gridToScreen(cheeseStation.tile.x + 0.5, cheeseStation.tile.y + 0.5);
            return {
              screenX: sc.x,
              screenY: sc.y - 20,
              stationId: cheeseStation.id,
              text: 'Cheese',
            };
          }
        }

        // Layers = ['dough']
        if (layers.length === 1) {
          // Step 3: Dough stock to return the bag
          if (chefHoldingDoughBag && doughStation) {
            const sc = gridToScreen(doughStation.tile.x + 0.5, doughStation.tile.y + 0.5);
            return {screenX: sc.x, screenY: sc.y - 20, stationId: doughStation.id};
          }

          // Step 5: Preparation table (to add sauce)
          if (chefHoldingSauceBottle) {
            return {screenX: targetSc.x, screenY: targetSc.y - 20, stationId: prepWithPizza.id};
          }

          // Step 4: Tomato sauce stock (first time pointing to sauce stock)
          if (sauceStation) {
            const sc = gridToScreen(sauceStation.tile.x + 0.5, sauceStation.tile.y + 0.5);
            return {
              screenX: sc.x,
              screenY: sc.y - 20,
              stationId: sauceStation.id,
              text: 'Sauce',
            };
          }
        }
      }

      // No dough on prep table yet:
      // Step 2: Preparation table (chef holding dough bag)
      if (chefHoldingDoughBag) {
        const emptyPrep = prepCounters.find((s) => !s.pizza && !s.placedItem) ?? prepCounters[0];
        if (emptyPrep) {
          const sc = gridToScreen(emptyPrep.tile.x + 0.5, emptyPrep.tile.y + 0.5);
          return {screenX: sc.x, screenY: sc.y - 20, stationId: emptyPrep.id};
        }
      }

      // Step 1: Dough stock (start of level, chef hands empty, first time pointing to dough stock)
      if (doughStation) {
        const sc = gridToScreen(doughStation.tile.x + 0.5, doughStation.tile.y + 0.5);
        return {
          screenX: sc.x,
          screenY: sc.y - 20,
          stationId: doughStation.id,
          text: 'Dough',
        };
      }
    }

    // Phase 2: Ingredient Replenishment
    const doughBags = state.containerStorages.bag.containers;
    const sauceBottles = state.containerStorages.bottle.containers;
    const isDoughOut =
      (doughBags.length === 0 || doughBags.every((c) => c.fill === 0)) &&
      !state.chefs.some(
        (c) =>
          c.holding?.kind === 'container' &&
          c.holding.container.containerType === 'bag' &&
          c.holding.container.fill > 0,
      );
    const isSauceOut =
      (sauceBottles.length === 0 || sauceBottles.every((c) => c.fill === 0)) &&
      !state.chefs.some(
        (c) =>
          c.holding?.kind === 'container' &&
          c.holding.container.containerType === 'bottle' &&
          c.holding.container.fill > 0,
      );
    const isCheeseOut =
      state.crates.cheese.count === 0 &&
      !state.chefs.some((c) => c.holding?.kind === 'portion' && c.holding.ingredient === 'cheese');

    const firstIngredientRanOut = isDoughOut || isSauceOut || isCheeseOut;
    const grinderFilledWithCustomer = state.grinder.status === 'LOADED';

    if (!tut.replenishmentIntroduced) {
      const grinderStation = state.stations.find((s) => s.type === 'GRINDER_STATION');
      const grinderOutputStation = state.stations.find((s) => s.type === 'GRINDER_OUTPUT');
      const doughStation = state.stations.find((s) => s.type === 'DOUGH_STORAGE');
      const sauceStation = state.stations.find((s) => s.type === 'SAUCE_STORAGE');

      // 1. Keep the first arrow to the grinder
      if (!tut.replenishmentGrinderInteracted) {
        if (firstIngredientRanOut && grinderFilledWithCustomer && grinderStation) {
          const sc = gridToScreen(grinderStation.tile.x + 0.5, grinderStation.tile.y + 0.5);
          return {screenX: sc.x, screenY: sc.y - 24, stationId: grinderStation.id};
        }
        return null;
      }

      // 2 & 3. After user interacts with grinder: point to dough stock with text "Bag", then grinder ingredient table (no text)
      if (!tut.replenishmentDoughCollected) {
        const chefHoldingBag = state.chefs.some(
          (c) =>
            c.holding?.kind === 'container' &&
            c.holding.container.containerType === 'bag',
        );

        if (!chefHoldingBag && doughStation) {
          const sc = gridToScreen(doughStation.tile.x + 0.5, doughStation.tile.y + 0.5);
          return {screenX: sc.x, screenY: sc.y - 20, stationId: doughStation.id, text: 'Bag'};
        }

        if (chefHoldingBag && grinderOutputStation) {
          const sc = gridToScreen(grinderOutputStation.tile.x + 0.5, grinderOutputStation.tile.y + 0.5);
          return {screenX: sc.x, screenY: sc.y - 20, stationId: grinderOutputStation.id};
        }
      }

      // 4 & 5. Point to sauce stock with text "Bottle", then grinder ingredient table (no text)
      if (tut.replenishmentDoughCollected && !tut.replenishmentSauceCollected) {
        const chefHoldingBottle = state.chefs.some(
          (c) =>
            c.holding?.kind === 'container' &&
            c.holding.container.containerType === 'bottle',
        );

        if (!chefHoldingBottle && sauceStation) {
          const sc = gridToScreen(sauceStation.tile.x + 0.5, sauceStation.tile.y + 0.5);
          return {screenX: sc.x, screenY: sc.y - 20, stationId: sauceStation.id, text: 'Bottle'};
        }

        if (chefHoldingBottle && grinderOutputStation) {
          const sc = gridToScreen(grinderOutputStation.tile.x + 0.5, grinderOutputStation.tile.y + 0.5);
          return {screenX: sc.x, screenY: sc.y - 20, stationId: grinderOutputStation.id};
        }
      }
    }

    return null;
  }

  // -------------------------------------------------------------
  // LEVEL 2: New Ingredients & Orders (Meat / Sausage)
  // Large directional arrows only — NO pixel icons.
  // -------------------------------------------------------------
  if (levelId === 2) {
    const meatOrderActive = state.customers.some(
      (c) => c.order?.recipeId === 'meat_pizza' && c.order.status !== 'COMPLETED',
    );
    const sausageOrderActive = state.customers.some(
      (c) => c.order?.recipeId === 'sausage_pizza' && c.order.status !== 'COMPLETED',
    );

    const prepReadyForTopping = state.stations.find(
      (s) =>
        s.type === 'PREP_COUNTER' &&
        s.pizza &&
        s.pizza.bakeState === 'RAW' &&
        s.pizza.layers.length === 3 &&
        s.pizza.layers.includes('cheese'),
    );

    const chefHoldingMeat = state.chefs.find(
      (c) => c.holding?.kind === 'portion' && c.holding.ingredient === 'meat',
    );
    const chefHoldingSausage = state.chefs.find(
      (c) => c.holding?.kind === 'portion' && c.holding.ingredient === 'sausage',
    );

    // 1. If chef is holding meat and a prep pizza has cheese (ready for topping) -> point to prep counter
    if (chefHoldingMeat && prepReadyForTopping && meatOrderActive) {
      const sc = gridToScreen(prepReadyForTopping.tile.x + 0.5, prepReadyForTopping.tile.y + 0.5);
      return {screenX: sc.x, screenY: sc.y - 20, stationId: prepReadyForTopping.id};
    }

    // 2. If chef is holding sausage and a prep pizza has cheese (ready for topping) -> point to prep counter
    if (chefHoldingSausage && prepReadyForTopping && sausageOrderActive) {
      const sc = gridToScreen(prepReadyForTopping.tile.x + 0.5, prepReadyForTopping.tile.y + 0.5);
      return {screenX: sc.x, screenY: sc.y - 20, stationId: prepReadyForTopping.id};
    }

    // 3. Only introduce Meat / Sausage storage after cheese has already been added to the pizza
    if (prepReadyForTopping) {
      if (meatOrderActive && !tut.introducedMeatStorage && state.crates.meat.count > 0) {
        const meatCrate = state.stations.find((s) => s.type === 'MEAT_CRATE');
        if (meatCrate) {
          const sc = gridToScreen(meatCrate.tile.x + 0.5, meatCrate.tile.y + 0.5);
          return {screenX: sc.x, screenY: sc.y - 20, stationId: meatCrate.id};
        }
      }

      if (sausageOrderActive && !tut.introducedSausageStorage && state.crates.sausage.count > 0) {
        const sausageCrate = state.stations.find((s) => s.type === 'SAUSAGE_CRATE');
        if (sausageCrate) {
          const sc = gridToScreen(sausageCrate.tile.x + 0.5, sausageCrate.tile.y + 0.5);
          return {screenX: sc.x, screenY: sc.y - 20, stationId: sausageCrate.id};
        }
      }
    }

    return null;
  }

  // -------------------------------------------------------------
  // LEVEL 3: Inspector Threat & Suspicious Evidence
  // Large directional arrows only — NO pixel icons.
  // -------------------------------------------------------------
  if (levelId === 3 && state.inspectorEnabled && state.inspector.hasArrived) {
    const ins = state.inspector;

    // 1. Deceased customer in dining room
    const deadCust = state.customers.find((c) => c.state === 'DEAD');
    if (deadCust) {
      const sc = gridToScreen(deadCust.pos.x + 0.5, deadCust.pos.y + 0.5);
      return {screenX: sc.x, screenY: sc.y - 28, isThreat: true};
    }

    // 2. Staff carrying body
    if (state.recoveryWorker.carryingCustomer) {
      const sc = gridToScreen(state.recoveryWorker.pos.x + 0.5, state.recoveryWorker.pos.y + 0.5);
      return {screenX: sc.x, screenY: sc.y - 36, isThreat: true};
    }

    // 3. Chef carrying suspicious meat or sausage
    const suspiciousChef = state.chefs.find(
      (c) =>
        c.holding?.kind === 'portion' &&
        (c.holding.ingredient === 'meat' || c.holding.ingredient === 'sausage'),
    );
    if (suspiciousChef) {
      const sc = gridToScreen(suspiciousChef.pos.x + 0.5, suspiciousChef.pos.y + 0.5);
      return {screenX: sc.x, screenY: sc.y - 42, isThreat: true};
    }

    // 4. Grinder actively loaded or working with a body
    if (state.grinder.status === 'LOADED' || state.grinder.status === 'WORKING') {
      const grinderStation = state.stations.find((s) => s.type === 'GRINDER_STATION');
      if (grinderStation) {
        const sc = gridToScreen(grinderStation.tile.x + 0.5, grinderStation.tile.y + 0.5);
        return {screenX: sc.x, screenY: sc.y - 30, isThreat: true};
      }
    }

    // 5. Initial Inspector visual introduction
    if (tut.inspectorIntroTimer > 0 && ins.locomotionState !== 'LEFT_CLEAN') {
      const sc = gridToScreen(ins.pos.x + 0.5, ins.pos.y + 0.5);
      return {screenX: sc.x, screenY: sc.y - 42, isThreat: true};
    }

    return null;
  }

  return null;
}

/**
 * Draws the large pixel-art directional arrow pointing directly at (targetX, targetY).
 */
export function drawPixelDirectionalArrow(
  ctx: CanvasRenderingContext2D,
  targetX: number,
  targetY: number,
  elapsedTime: number,
  isThreat = false,
  label?: string | null,
): void {
  const bob = Math.round(Math.sin(elapsedTime * 6.5) * 3);
  const cx = Math.round(targetX);
  const tipY = Math.round(targetY - 4 + bob);

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Arrow outline & palette
  const outlineColor = '#1c1311';
  const fillColor = isThreat ? '#ff4d4d' : '#ffd43b';
  const lightColor = isThreat ? '#ff8787' : '#fff9db';
  const darkColor = isThreat ? '#b82323' : '#d99b26';

  // 1. Shaft (from tipY - 22 to tipY - 11, width 6)
  const shaftTop = tipY - 22;
  const shaftBottom = tipY - 10;
  // Outline
  ctx.fillStyle = outlineColor;
  ctx.fillRect(cx - 4, shaftTop - 1, 8, shaftBottom - shaftTop + 2);
  // Fill
  ctx.fillStyle = fillColor;
  ctx.fillRect(cx - 3, shaftTop, 6, shaftBottom - shaftTop);
  // Highlight left
  ctx.fillStyle = lightColor;
  ctx.fillRect(cx - 3, shaftTop, 2, shaftBottom - shaftTop);
  // Shadow right
  ctx.fillStyle = darkColor;
  ctx.fillRect(cx + 1, shaftTop, 2, shaftBottom - shaftTop);

  // 2. Downward Arrowhead
  // Rows from tipY - 10 down to tipY
  const headRows: Array<{y: number; width: number}> = [
    {y: tipY - 10, width: 14},
    {y: tipY - 9, width: 14},
    {y: tipY - 8, width: 12},
    {y: tipY - 7, width: 10},
    {y: tipY - 6, width: 8},
    {y: tipY - 5, width: 6},
    {y: tipY - 4, width: 4},
    {y: tipY - 3, width: 2},
  ];

  for (const row of headRows) {
    const half = Math.floor(row.width / 2);
    ctx.fillStyle = outlineColor;
    ctx.fillRect(cx - half - 1, row.y, row.width + 2, 1);
  }
  for (const row of headRows) {
    const half = Math.floor(row.width / 2);
    ctx.fillStyle = fillColor;
    ctx.fillRect(cx - half, row.y, row.width, 1);
    ctx.fillStyle = lightColor;
    ctx.fillRect(cx - half, row.y, Math.min(2, half), 1);
    ctx.fillStyle = darkColor;
    ctx.fillRect(cx + half - Math.min(2, half), row.y, Math.min(2, half), 1);
  }

  // 3. Tutorial text & interaction prompt badge (bounces synchronously with the arrow)
  if (label && label.trim().length > 0) {
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    const metrics = ctx.measureText(label);
    const padX = 5;
    const w = Math.ceil(metrics.width + padX * 2);
    const h = 15;
    const rx = Math.round(cx - w / 2);
    const ry = Math.round(shaftTop - 3 - h);

    // Border (espresso outline matching prompt appearance)
    ctx.fillStyle = '#2b1d19';
    ctx.fillRect(rx - 1, ry - 1, w + 2, h + 2);

    // Background (gold yellow #ffd43b for normal, danger red for threats)
    ctx.fillStyle = isThreat ? '#ff4d4d' : '#ffd43b';
    ctx.fillRect(rx, ry, w, h);

    // Text
    ctx.fillStyle = '#1c1311';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, Math.round(ry + h / 2 + 0.5));
  }

  ctx.restore();
}

/**
 * Draws the empty stock red diagonal slash across the existing ingredient icon or label.
 * Specifically targets the placard on the visible face without crossing out the entire crate.
 */
export function drawEmptyStockSlash(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  face: 'left' | 'right',
): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  const red = '#e03131';
  const dark = '#1c1311';

  if (face === 'left') {
    const pts: Array<[number, number]> = [
      [centerX - 19, centerY - 15],
      [centerX - 18, centerY - 14],
      [centerX - 17, centerY - 13],
      [centerX - 16, centerY - 12],
      [centerX - 15, centerY - 10],
      [centerX - 14, centerY - 9],
      [centerX - 13, centerY - 8],
      [centerX - 12, centerY - 6],
      [centerX - 11, centerY - 5],
      [centerX - 10, centerY - 4],
      [centerX - 9, centerY - 2],
      [centerX - 8, centerY - 1],
      [centerX - 7, centerY + 1],
    ];

    ctx.fillStyle = dark;
    for (const [x, y] of pts) {
      ctx.fillRect(x - 1, y, 4, 3);
      ctx.fillRect(x, y - 1, 2, 4);
    }
    ctx.fillStyle = red;
    for (const [x, y] of pts) {
      ctx.fillRect(x, y, 2, 2);
    }
  } else {
    const pts: Array<[number, number]> = [
      [centerX + 20, centerY - 15],
      [centerX + 19, centerY - 14],
      [centerX + 18, centerY - 13],
      [centerX + 17, centerY - 11],
      [centerX + 16, centerY - 10],
      [centerX + 15, centerY - 9],
      [centerX + 14, centerY - 8],
      [centerX + 13, centerY - 6],
      [centerX + 12, centerY - 5],
      [centerX + 11, centerY - 4],
      [centerX + 10, centerY - 2],
      [centerX + 9, centerY - 1],
      [centerX + 8, centerY + 1],
    ];

    ctx.fillStyle = dark;
    for (const [x, y] of pts) {
      ctx.fillRect(x - 1, y, 4, 3);
      ctx.fillRect(x, y - 1, 2, 4);
    }
    ctx.fillStyle = red;
    for (const [x, y] of pts) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  ctx.restore();
}
