import {
  ChefAppearance,
  ContainerType,
  CrateIngredient,
  CustomerAppearance,
  FacingDirection,
  GridPoint,
  GrinderOutputState,
  PizzaRecipe,
  StationType,
} from './types';

export const ISO_CONFIG = {
  TILE_W: 64,
  TILE_H: 32,
  GRID_COLS: 10,
  GRID_ROWS: 8,
  CANVAS_W: 608,
  CANVAS_H: 370,
  ORIGIN_X: 272,
  ORIGIN_Y: 58,
} as const;

export const GAME_CONFIG = {
  SHIFT_DURATION_SEC: 150, // 2 minutes 30 seconds
  TARGET_MONEY: 90,
  CHEF_SPEED: 3.15, // grid tiles per second
  CHEF_RADIUS: 0.28,
  INTERACT_RANGE: 1.48,
  FLOOR_PICKUP_RANGE: 0.9,
  CUSTOMER_SPEED: 1.95,
  CUSTOMER_INITIAL_DELAY: 0.9,
  CUSTOMER_SPAWN_INTERVAL_SEC: 9.5,
  CUSTOMER_RESPAWN_DELAY: 2.2,
  MAX_ACTIVE_CUSTOMERS: 3, // Leaves 4th dining seat open for Inspector
  DOOR_PAUSE_SEC: 0.4,
  ORDER_THINK_SEC: 0.65,
  COLLECT_PAY_SEC: 0.55,
  KITCHEN_SPLIT_X: 4, // gx < 4 is Dining Room, gx > 4 is Kitchen

  // Balanced hunger drain for simultaneous multi-customer play with 3 chefs (drains toward 0)
  CUSTOMER_MAX_HUNGER: 100,
  CUSTOMER_STARTING_HUNGER: 90,
  CUSTOMER_HUNGER_RATE: 2.5, // ~30-40s before starving
  RECOVERY_WORKER_SPEED: 2.45,
  RECOVERY_PATROL_SPEED: 1.45,
  RECOVERY_PATROL_PAUSE_SEC: 0.9,
  RECOVERY_PICKUP_SEC: 0.4,
  RECOVERY_DEPOSIT_SEC: 0.35,
  GRINDER_PROCESS_SEC: 4.0,

  // Physical container capacity (0..4 => 5 distinct visual fill states)
  CONTAINER_MAX_FILL: 4,

  // Scheduled health inspector parameters
  INSPECTOR_ARRIVAL_SEC: 42,
  INSPECTOR_MAX_SUSPICION: 100,
  INSPECTOR_SUSPICIOUS_THRESHOLD: 35,
  INSPECTOR_INVESTIGATE_THRESHOLD: 65,
  INSPECTOR_MAX_PATIENCE: 100,
  INSPECTOR_PATIENCE_RATE: 2.7, // ~37s from 100% -> 0% while waiting for food
  INSPECTOR_IMPATIENT_THRESHOLD_RATIO: 0.5, // Below 50% patience -> Impatient
  INSPECTOR_SUSPICIOUS_THRESHOLD_RATIO: 0.0, // At 0% patience -> Suspicious & investigates kitchen
  INSPECTOR_NORMAL_RANGE: 4.5,
  INSPECTOR_SUSPICIOUS_RANGE: 4.5,
  INSPECTOR_INVESTIGATE_RANGE: 4.8,
  INSPECTOR_SPEED: 1.85,
  INSPECTOR_FOLLOW_SPEED: 2.1,
  INSPECTOR_INVESTIGATE_SPEED: 1.65,
  INSPECTOR_EAT_DURATION_SEC: 10.0,
  INSPECTOR_UPSET_REACT_SEC: 1.6,
  INSPECTOR_DISCOVERY_BEAT_SEC: 2.2,
  INSPECTOR_REVISIT_FAILED_INSPECTION_DELAY_SEC: 18,
  INSPECTOR_REVISIT_SERVED_DELAY_SEC: 52,
} as const;

export const STARTING_CRATES: Record<CrateIngredient, number> = {
  cheese: 8,
  meat: 0,
  sausage: 0,
};

export const STARTING_CONTAINER_COUNT: Record<ContainerType, number> = {
  bag: 9,
  bottle: 9,
};

export const STARTING_CONTAINER_FILL: Record<ContainerType, number> = {
  bag: 2,
  bottle: 2,
};

export const GRINDER_YIELD: GrinderOutputState = {
  dough: 2, // Ground bones -> pizza dough
  sauce: 2, // Blood -> tomato sauce
  meat: 1, // Flesh -> meat topping
  sausage: 1, // Intestines -> sausage topping
};

export const RECIPES: Record<string, PizzaRecipe> = {
  margherita: {
    id: 'margherita',
    name: 'Margherita',
    price: 18,
    steps: ['dough', 'sauce', 'cheese'],
    bakeDurationSec: 5.0,
    description: 'Hand-stretched dough, tomato sauce & fresh mozzarella.',
  },
  meat_pizza: {
    id: 'meat_pizza',
    name: 'Prosciutto',
    price: 24,
    steps: ['dough', 'sauce', 'cheese', 'meat'],
    bakeDurationSec: 5.2,
    description: 'Margherita base topped with thinly sliced prosciutto cuts.',
  },
  sausage_pizza: {
    id: 'sausage_pizza',
    name: 'Salsiccia',
    price: 26,
    steps: ['dough', 'sauce', 'cheese', 'sausage'],
    bakeDurationSec: 5.2,
    description: 'Margherita base topped with savory spiced salsiccia slices.',
  },
};

// Configurable recipe probabilities for customers (after opening Margherita order)
export const RECIPE_PROBABILITIES: Array<{recipeId: string; weight: number}> = [
  {recipeId: 'margherita', weight: 0.45},
  {recipeId: 'meat_pizza', weight: 0.3},
  {recipeId: 'sausage_pizza', weight: 0.25},
];

export const INGREDIENT_DISPLAY_NAMES: Record<string, string> = {
  dough: 'Dough',
  sauce: 'Tomato Sauce',
  cheese: 'Cheese',
  meat: 'Meat',
  sausage: 'Sausage',
};

export type FurniturePropKind =
  | 'DOOR_ENTRANCE'
  | 'BENCH_WAITING'
  | 'PLANT_OLIVE'
  | 'TABLE_DINING'
  | 'CHAIR_DINING_BACK'
  | 'CHAIR_DINING_SEAT'
  | 'DIVIDER_MENU'
  | 'DIVIDER_WALL'
  | 'COUNTER_SERVING'
  | 'COUNTER_REGISTER'
  | 'PREP_BENCH'
  | 'COUNTER_PEEL'
  | 'STORAGE_DOUGH'
  | 'STORAGE_SAUCE'
  | 'CRATE_CHEESE'
  | 'CRATE_MEAT'
  | 'CRATE_SAUSAGE'
  | 'OVEN_BRICK'
  | 'FIREWOOD_STACK'
  | 'GRINDER_MACHINE'
  | 'GRINDER_OUTPUT_TRAY';

export interface StaticProp {
  id: string;
  kind: FurniturePropKind;
  gx: number;
  gy: number;
  solid: boolean;
  sortBias?: number;
}

export const STATIC_PROPS: StaticProp[] = [
  // Dining room props (left side, gx = 0..3): 2 bistro tables, 4 distinct seats
  {id: 'bench_wait', kind: 'BENCH_WAITING', gx: 0, gy: 1, solid: true},
  {id: 'plant_wait', kind: 'PLANT_OLIVE', gx: 0, gy: 2, solid: true},
  {id: 'chair_t1_back', kind: 'CHAIR_DINING_BACK', gx: 2, gy: 1, solid: false, sortBias: -0.25},
  {id: 'table_1', kind: 'TABLE_DINING', gx: 2, gy: 2, solid: true},
  {id: 'chair_t1_front', kind: 'CHAIR_DINING_SEAT', gx: 2, gy: 3, solid: false, sortBias: -0.25},

  {id: 'chair_t2_back', kind: 'CHAIR_DINING_BACK', gx: 1, gy: 5, solid: false, sortBias: -0.25},
  {id: 'table_2', kind: 'TABLE_DINING', gx: 1, gy: 6, solid: true},
  {id: 'chair_t2_front', kind: 'CHAIR_DINING_SEAT', gx: 1, gy: 7, solid: false, sortBias: -0.25},

  // Partition & counter line (gx = 4)
  {id: 'div_menu', kind: 'DIVIDER_MENU', gx: 4, gy: 0, solid: true},
  {id: 'div_wall_1', kind: 'DIVIDER_WALL', gx: 4, gy: 1, solid: true},
  {id: 'counter_serve', kind: 'COUNTER_SERVING', gx: 4, gy: 2, solid: true},
  {id: 'counter_reg', kind: 'COUNTER_REGISTER', gx: 4, gy: 3, solid: true},
  {id: 'div_wall_4', kind: 'DIVIDER_WALL', gx: 4, gy: 4, solid: true},
  {id: 'div_post_7', kind: 'DIVIDER_WALL', gx: 4, gy: 7, solid: true},

  // Kitchen back wall (gy = 0, gx = 5..9)
  {id: 'prep_counter_1', kind: 'PREP_BENCH', gx: 5, gy: 0, solid: true},
  {id: 'prep_counter_2', kind: 'COUNTER_PEEL', gx: 6, gy: 0, solid: true},
  {id: 'dough_storage', kind: 'STORAGE_DOUGH', gx: 7, gy: 0, solid: true},
  {id: 'sauce_storage', kind: 'STORAGE_SAUCE', gx: 8, gy: 0, solid: true},
  {id: 'cheese_crate', kind: 'CRATE_CHEESE', gx: 9, gy: 0, solid: true},

  // Kitchen right station line (gx = 8..9, gy = 2..6)
  {id: 'oven_brick', kind: 'OVEN_BRICK', gx: 8, gy: 2, solid: true},
  {id: 'firewood', kind: 'FIREWOOD_STACK', gx: 9, gy: 2, solid: true},
  {id: 'meat_crate', kind: 'CRATE_MEAT', gx: 8, gy: 3, solid: true},
  {id: 'sausage_crate', kind: 'CRATE_SAUSAGE', gx: 8, gy: 4, solid: true},
  {id: 'grinder_station', kind: 'GRINDER_MACHINE', gx: 8, gy: 5, solid: true},
  {id: 'grinder_output', kind: 'GRINDER_OUTPUT_TRAY', gx: 8, gy: 6, solid: true},
];

export const STATION_CONFIGS: Array<{
  id: string;
  type: StationType;
  label: string;
  tile: GridPoint;
  interactionTiles: GridPoint[];
}> = [
  {
    id: 'prep_counter_1',
    type: 'PREP_COUNTER',
    label: 'Prep Counter 1',
    tile: {x: 5, y: 0},
    interactionTiles: [{x: 5, y: 1}],
  },
  {
    id: 'prep_counter_2',
    type: 'PREP_COUNTER',
    label: 'Prep Counter 2',
    tile: {x: 6, y: 0},
    interactionTiles: [{x: 6, y: 1}],
  },
  {
    id: 'dough_storage',
    type: 'DOUGH_STORAGE',
    label: 'Dough Bag Rack',
    tile: {x: 7, y: 0},
    interactionTiles: [{x: 7, y: 1}],
  },
  {
    id: 'sauce_storage',
    type: 'SAUCE_STORAGE',
    label: 'Sauce Bottle Rack',
    tile: {x: 8, y: 0},
    interactionTiles: [{x: 8, y: 1}],
  },
  {
    id: 'cheese_crate',
    type: 'CHEESE_CRATE',
    label: 'Cheese Crate',
    tile: {x: 9, y: 0},
    interactionTiles: [{x: 9, y: 1}, {x: 8, y: 1}],
  },
  {
    id: 'pizza_oven',
    type: 'PIZZA_OVEN',
    label: 'Brick Oven',
    tile: {x: 8, y: 2},
    interactionTiles: [{x: 7, y: 2}],
  },
  {
    id: 'meat_crate',
    type: 'MEAT_CRATE',
    label: 'Meat Crate',
    tile: {x: 8, y: 3},
    interactionTiles: [{x: 7, y: 3}],
  },
  {
    id: 'sausage_crate',
    type: 'SAUSAGE_CRATE',
    label: 'Sausage Crate',
    tile: {x: 8, y: 4},
    interactionTiles: [{x: 7, y: 4}],
  },
  {
    id: 'serving_counter',
    type: 'SERVING_COUNTER',
    label: 'Serving Counter',
    tile: {x: 4, y: 2},
    interactionTiles: [{x: 5, y: 2}, {x: 5, y: 3}],
  },
  {
    id: 'grinder_station',
    type: 'GRINDER_STATION',
    label: 'Kitchen Grinder',
    tile: {x: 8, y: 5},
    interactionTiles: [{x: 7, y: 5}],
  },
  {
    id: 'grinder_output',
    type: 'GRINDER_OUTPUT',
    label: 'Grinder Output',
    tile: {x: 8, y: 6},
    interactionTiles: [{x: 7, y: 6}],
  },
];

export interface DiningSeatConfig {
  id: string;
  seatPos: GridPoint;
  facing: FacingDirection;
  fromDoorPath: GridPoint[];
  toCounterPath: GridPoint[];
  fromCounterPath: GridPoint[];
  exitPath: GridPoint[];
  recoveryPickupSpot: GridPoint;
  recoveryFromKitchenPath: GridPoint[];
  recoveryFromDiningPath: GridPoint[];
  recoveryToGrinderPath: GridPoint[];
}

export const DINING_SEATS: DiningSeatConfig[] = [
  {
    id: 'seat_1',
    seatPos: {x: 2.0, y: 3.05},
    facing: 'NE',
    fromDoorPath: [
      {x: 1.35, y: 3.25},
      {x: 2.0, y: 3.05},
    ],
    toCounterPath: [
      {x: 2.95, y: 3.05},
      {x: 3.15, y: 2.25},
    ],
    fromCounterPath: [
      {x: 2.95, y: 3.05},
      {x: 2.0, y: 3.05},
    ],
    exitPath: [
      {x: 2.8, y: 3.7},
      {x: 1.35, y: 4.0},
      {x: 0.55, y: 4.0},
      {x: -0.45, y: 4.0},
    ],
    recoveryPickupSpot: {x: 2.55, y: 3.55},
    recoveryFromKitchenPath: [
      {x: 4.3, y: 5.5},
      {x: 2.9, y: 5.0},
      {x: 2.55, y: 3.55},
    ],
    recoveryFromDiningPath: [
      {x: 2.9, y: 4.8},
      {x: 2.55, y: 3.55},
    ],
    recoveryToGrinderPath: [
      {x: 2.9, y: 5.0},
      {x: 4.3, y: 5.5},
      {x: 7.05, y: 5.15},
    ],
  },
  {
    id: 'seat_2',
    seatPos: {x: 2.0, y: 1.05},
    facing: 'SW',
    fromDoorPath: [
      {x: 1.15, y: 3.15},
      {x: 1.15, y: 1.1},
      {x: 2.0, y: 1.05},
    ],
    toCounterPath: [
      {x: 3.1, y: 1.15},
      {x: 3.15, y: 2.05},
    ],
    fromCounterPath: [
      {x: 3.1, y: 1.15},
      {x: 2.0, y: 1.05},
    ],
    exitPath: [
      {x: 3.1, y: 1.25},
      {x: 3.0, y: 3.85},
      {x: 1.35, y: 4.0},
      {x: 0.55, y: 4.0},
      {x: -0.45, y: 4.0},
    ],
    recoveryPickupSpot: {x: 2.8, y: 1.15},
    recoveryFromKitchenPath: [
      {x: 4.3, y: 5.5},
      {x: 3.05, y: 4.5},
      {x: 3.05, y: 1.45},
      {x: 2.8, y: 1.15},
    ],
    recoveryFromDiningPath: [
      {x: 3.05, y: 3.6},
      {x: 3.05, y: 1.45},
      {x: 2.8, y: 1.15},
    ],
    recoveryToGrinderPath: [
      {x: 3.05, y: 1.45},
      {x: 3.05, y: 4.6},
      {x: 4.3, y: 5.5},
      {x: 7.05, y: 5.15},
    ],
  },
  {
    id: 'seat_3',
    seatPos: {x: 1.0, y: 5.05},
    facing: 'SW',
    fromDoorPath: [
      {x: 1.35, y: 4.35},
      {x: 1.0, y: 5.05},
    ],
    toCounterPath: [
      {x: 2.25, y: 4.85},
      {x: 3.1, y: 3.7},
      {x: 3.15, y: 2.35},
    ],
    fromCounterPath: [
      {x: 3.1, y: 3.7},
      {x: 2.25, y: 4.85},
      {x: 1.0, y: 5.05},
    ],
    exitPath: [
      {x: 1.35, y: 4.35},
      {x: 0.55, y: 4.0},
      {x: -0.45, y: 4.0},
    ],
    recoveryPickupSpot: {x: 1.75, y: 4.9},
    recoveryFromKitchenPath: [
      {x: 4.3, y: 5.5},
      {x: 2.6, y: 5.15},
      {x: 1.75, y: 4.9},
    ],
    recoveryFromDiningPath: [
      {x: 2.4, y: 4.65},
      {x: 1.75, y: 4.9},
    ],
    recoveryToGrinderPath: [
      {x: 2.6, y: 5.15},
      {x: 4.3, y: 5.5},
      {x: 7.05, y: 5.15},
    ],
  },
  {
    id: 'seat_4',
    seatPos: {x: 1.0, y: 7.05},
    facing: 'NE',
    fromDoorPath: [
      {x: 1.85, y: 4.45},
      {x: 2.25, y: 5.75},
      {x: 2.15, y: 7.05},
      {x: 1.0, y: 7.05},
    ],
    toCounterPath: [
      {x: 2.15, y: 7.05},
      {x: 2.65, y: 5.4},
      {x: 3.15, y: 3.65},
      {x: 3.15, y: 2.35},
    ],
    fromCounterPath: [
      {x: 3.15, y: 3.65},
      {x: 2.65, y: 5.4},
      {x: 2.15, y: 7.05},
      {x: 1.0, y: 7.05},
    ],
    exitPath: [
      {x: 2.15, y: 7.05},
      {x: 2.4, y: 5.35},
      {x: 1.45, y: 4.15},
      {x: 0.55, y: 4.0},
      {x: -0.45, y: 4.0},
    ],
    recoveryPickupSpot: {x: 1.95, y: 7.05},
    recoveryFromKitchenPath: [
      {x: 4.3, y: 5.5},
      {x: 2.75, y: 5.6},
      {x: 2.25, y: 7.05},
      {x: 1.95, y: 7.05},
    ],
    recoveryFromDiningPath: [
      {x: 2.5, y: 5.4},
      {x: 2.25, y: 7.05},
      {x: 1.95, y: 7.05},
    ],
    recoveryToGrinderPath: [
      {x: 2.35, y: 6.7},
      {x: 2.8, y: 5.45},
      {x: 4.3, y: 5.5},
      {x: 7.05, y: 5.15},
    ],
  },
];

export const CUSTOMER_WAYPOINTS = {
  SPAWN: {x: -0.35, y: 4.0} as GridPoint,
  INSIDE_DOOR: {x: 0.65, y: 4.0} as GridPoint,
  WAIT_SPOT: {x: 1.35, y: 4.0} as GridPoint,
  TO_TABLE: [
    {x: 1.35, y: 3.15},
    {x: 2.0, y: 3.05},
  ] as GridPoint[],
  TABLE_SEAT: {x: 2.0, y: 3.05} as GridPoint,
  TO_COUNTER: [
    {x: 2.95, y: 3.05},
    {x: 3.15, y: 2.25},
  ] as GridPoint[],
  COUNTER_PICKUP: {x: 3.15, y: 2.25} as GridPoint,
  EXIT_PATH: [
    {x: 2.8, y: 3.7},
    {x: 1.35, y: 4.0},
    {x: 0.55, y: 4.0},
    {x: -0.45, y: 4.0},
  ] as GridPoint[],
};

export const RECOVERY_WAYPOINTS = {
  IDLE_SPOT: {x: 5.2, y: 5.8} as GridPoint,
  IDLE_PATROL: [
    {x: 3.1, y: 5.2},
    {x: 2.45, y: 4.45},
    {x: 3.05, y: 3.65},
    {x: 3.1, y: 5.2},
    {x: 5.2, y: 5.8},
  ] as GridPoint[],
  TO_TABLE_FROM_DINING: [
    {x: 2.9, y: 4.8},
    {x: 2.55, y: 3.55},
  ] as GridPoint[],
  TO_TABLE_PICKUP: [
    {x: 4.3, y: 5.5},
    {x: 2.9, y: 5.0},
    {x: 2.55, y: 3.55},
  ] as GridPoint[],
  TO_GRINDER: [
    {x: 2.9, y: 5.0},
    {x: 4.3, y: 5.5},
    {x: 7.05, y: 5.15},
  ] as GridPoint[],
  RETURN_IDLE: [
    {x: 6.2, y: 5.6},
    {x: 5.2, y: 5.8},
  ] as GridPoint[],
};

export const INSPECTOR_WAYPOINTS = {
  SPAWN: {x: -0.35, y: 4.0} as GridPoint,
  INSIDE_DOOR: {x: 0.7, y: 4.0} as GridPoint,
  WAIT_SPOT: {x: 1.25, y: 4.35} as GridPoint,
  TO_TABLE_FROM_WAIT: [
    {x: 1.35, y: 3.25},
    {x: 2.0, y: 3.05},
  ] as GridPoint[],
  RETURN_TO_TABLE_FROM_COUNTER: [
    {x: 2.95, y: 3.05},
    {x: 2.0, y: 3.05},
  ] as GridPoint[],
  KITCHEN_INVESTIGATE_LOOP: [
    {x: 2.85, y: 4.85},
    {x: 4.3, y: 5.5},
    {x: 5.65, y: 4.95},
    {x: 6.65, y: 4.45},
    {x: 6.85, y: 3.15},
    {x: 6.0, y: 2.4},
    {x: 6.75, y: 4.65},
    {x: 5.5, y: 5.1},
  ] as GridPoint[],
  RETURN_TO_DINING: [
    {x: 4.3, y: 5.5},
    {x: 2.85, y: 4.85},
    {x: 2.0, y: 3.05},
  ] as GridPoint[],
  EXIT_FROM_KITCHEN: [
    {x: 4.3, y: 5.5},
    {x: 2.8, y: 4.75},
    {x: 1.35, y: 4.0},
    {x: -0.45, y: 4.0},
  ] as GridPoint[],
};

export const CHEF_SPAWN: GridPoint = {x: 5.4, y: 1.9};

export const CHEF_SPAWNS: Array<{pos: GridPoint; facing: FacingDirection}> = [
  {pos: {x: 5.4, y: 1.9}, facing: 'SW'},
  {pos: {x: 6.7, y: 2.2}, facing: 'SE'},
  {pos: {x: 6.3, y: 3.7}, facing: 'SE'},
];

export const CHEF_APPEARANCES: ChefAppearance[] = [
  {
    variantIndex: 0,
    name: 'Marco',
    accentColor: '#c83728',
    accentDark: '#992317',
    hairColor: '#5c3a28',
    skinColor: '#f5c7a3',
  },
  {
    variantIndex: 1,
    name: 'Sofia',
    accentColor: '#2f6fb3',
    accentDark: '#1f4d80',
    hairColor: '#261c1a',
    skinColor: '#dba179',
  },
  {
    variantIndex: 2,
    name: 'Gino',
    accentColor: '#3b8c47',
    accentDark: '#26632f',
    hairColor: '#b87333',
    skinColor: '#f7d3b7',
  },
];

export const CUSTOMER_APPEARANCES: CustomerAppearance[] = [
  {
    variantIndex: 0,
    shirtColor: '#3f72af',
    shirtShadow: '#2a4f7c',
    hairColor: '#4b2e20',
    skinColor: '#f3c6a5',
  },
  {
    variantIndex: 1,
    shirtColor: '#c85a32',
    shirtShadow: '#943c1d',
    hairColor: '#261c1a',
    skinColor: '#d99e77',
  },
  {
    variantIndex: 2,
    shirtColor: '#4e8a57',
    shirtShadow: '#34613b',
    hairColor: '#b57b3d',
    skinColor: '#f6d2b6',
  },
  {
    variantIndex: 3,
    shirtColor: '#8d5b8c',
    shirtShadow: '#623c61',
    hairColor: '#5c3c2e',
    skinColor: '#e7b18c',
  },
];
