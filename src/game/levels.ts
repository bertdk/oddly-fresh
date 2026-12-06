import {DiningSeatConfig, StaticProp} from './config';
import {
  ContainerType,
  CrateIngredient,
  FacingDirection,
  GridPoint,
  GrinderOutputState,
  LevelId,
  StationType,
} from './types';

export interface StationConfig {
  id: string;
  type: StationType;
  label: string;
  tile: GridPoint;
  interactionTiles: GridPoint[];
}

export interface LevelLayoutConfig {
  kitchenSplitX: number;
  staticProps: StaticProp[];
  stations: StationConfig[];
  servingRegisterTile: GridPoint;
  diningSeats: DiningSeatConfig[];
  customerWaypoints: {
    SPAWN: GridPoint;
    INSIDE_DOOR: GridPoint;
    WAIT_SPOT: GridPoint;
  };
  recoveryWaypoints: {
    IDLE_SPOT: GridPoint;
    IDLE_PATROL: GridPoint[];
    RETURN_IDLE: GridPoint[];
  };
  inspectorWaypoints: {
    SPAWN: GridPoint;
    INSIDE_DOOR: GridPoint;
    WAIT_SPOT: GridPoint;
    KITCHEN_INVESTIGATE_LOOP: GridPoint[];
    EXIT_FROM_KITCHEN: GridPoint[];
  };
  buildDiningToKitchenPath: (fromPos: GridPoint) => GridPoint[];
  chefSpawns: Array<{pos: GridPoint; facing: FacingDirection}>;
}

export interface LevelConfig {
  id: LevelId;
  title: string;
  subtitle: string;
  shiftDurationSec: number;
  targetMoney: number;
  maxActiveCustomers: number;
  customerInitialDelaySec: number;
  customerSpawnIntervalSec: number;
  customerRespawnDelaySec: number;
  customerHungerRate: number;
  allowedRecipes: string[];
  initialRecipeSequence?: string[];
  recipeProbabilities: Array<{recipeId: string; weight: number}>;
  startingCrates: Record<CrateIngredient, number>;
  startingContainerCount: Record<ContainerType, number>;
  startingContainerFill: Record<ContainerType, number>;
  grinderYield: GrinderOutputState;
  inspectorEnabled: boolean;
  inspectorArrivalSec: number;
  layout: LevelLayoutConfig;
}

const LEVEL_1_CONFIG: LevelConfig = {
  id: 1,
  title: 'The Beginning',
  subtitle: 'A cozy neighborhood corner serving classic Margherita pizzas.',
  shiftDurationSec: 105,
  targetMoney: 54,
  maxActiveCustomers: 2,
  customerInitialDelaySec: 1.0,
  customerSpawnIntervalSec: 11.5,
  customerRespawnDelaySec: 2.8,
  customerHungerRate: 2.0,
  allowedRecipes: ['margherita'],
  recipeProbabilities: [{recipeId: 'margherita', weight: 1}],
  startingCrates: {cheese: 6, meat: 0, sausage: 0},
  startingContainerCount: {bag: 4, bottle: 4},
  startingContainerFill: {bag: 2, bottle: 2},
  grinderYield: {dough: 2, sauce: 2, meat: 0, sausage: 0},
  inspectorEnabled: false,
  inspectorArrivalSec: 999,
  layout: {
    kitchenSplitX: 4,
    servingRegisterTile: {x: 4, y: 3},
    staticProps: [
      // Dining room: 2 customer tables, 2 chairs each
      {id: 'bench_wait', kind: 'BENCH_WAITING', gx: 0, gy: 1, solid: true},
      {id: 'plant_wait', kind: 'PLANT_OLIVE', gx: 0, gy: 2, solid: true},
      {id: 'chair_t1_back', kind: 'CHAIR_DINING_BACK', gx: 2, gy: 1, solid: false, sortBias: -0.25},
      {id: 'table_1', kind: 'TABLE_DINING', gx: 2, gy: 2, solid: true},
      {id: 'chair_t1_front', kind: 'CHAIR_DINING_SEAT', gx: 2, gy: 3, solid: false, sortBias: -0.25},

      {id: 'chair_t2_back', kind: 'CHAIR_DINING_BACK', gx: 1, gy: 5, solid: false, sortBias: -0.25},
      {id: 'table_2', kind: 'TABLE_DINING', gx: 1, gy: 6, solid: true},
      {id: 'chair_t2_front', kind: 'CHAIR_DINING_SEAT', gx: 1, gy: 7, solid: false, sortBias: -0.25},

      // Partition & serving counter (gx = 4, open doorway at y = 5, 6)
      {id: 'div_menu', kind: 'DIVIDER_MENU', gx: 4, gy: 0, solid: true},
      {id: 'div_wall_1', kind: 'DIVIDER_WALL', gx: 4, gy: 1, solid: true},
      {id: 'counter_serve', kind: 'COUNTER_SERVING', gx: 4, gy: 2, solid: true},
      {id: 'counter_reg', kind: 'COUNTER_REGISTER', gx: 4, gy: 3, solid: true},
      {id: 'div_wall_4', kind: 'DIVIDER_WALL', gx: 4, gy: 4, solid: true},
      {id: 'div_post_7', kind: 'DIVIDER_WALL', gx: 4, gy: 7, solid: true},

      // Clean, compact & efficient kitchen
      {id: 'prep_counter_1', kind: 'PREP_BENCH', gx: 5, gy: 0, solid: true},
      {id: 'prep_counter_2', kind: 'COUNTER_PEEL', gx: 6, gy: 0, solid: true},
      {id: 'dough_storage', kind: 'STORAGE_DOUGH', gx: 7, gy: 0, solid: true},
      {id: 'sauce_storage', kind: 'STORAGE_SAUCE', gx: 8, gy: 0, solid: true},
      {id: 'cheese_crate', kind: 'CRATE_CHEESE', gx: 9, gy: 0, solid: true},

      {id: 'oven_brick', kind: 'OVEN_BRICK', gx: 8, gy: 2, solid: true},
      {id: 'firewood', kind: 'FIREWOOD_STACK', gx: 9, gy: 2, solid: true},
      {id: 'grinder_station', kind: 'GRINDER_MACHINE', gx: 8, gy: 4, solid: true},
      {id: 'grinder_output', kind: 'GRINDER_OUTPUT_TRAY', gx: 8, gy: 5, solid: true},
    ],
    stations: [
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
        tile: {x: 8, y: 4},
        interactionTiles: [{x: 7, y: 4}],
      },
      {
        id: 'grinder_output',
        type: 'GRINDER_OUTPUT',
        label: 'Grinder Output',
        tile: {x: 8, y: 5},
        interactionTiles: [{x: 7, y: 5}],
      },
    ],
    diningSeats: [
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
          {x: 7.05, y: 4.15},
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
          {x: 7.05, y: 4.15},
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
          {x: 7.05, y: 4.15},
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
          {x: 7.05, y: 4.15},
        ],
      },
    ],
    customerWaypoints: {
      SPAWN: {x: -0.35, y: 4.0},
      INSIDE_DOOR: {x: 0.65, y: 4.0},
      WAIT_SPOT: {x: 1.35, y: 4.0},
    },
    recoveryWaypoints: {
      IDLE_SPOT: {x: 5.2, y: 5.4},
      IDLE_PATROL: [
        {x: 3.1, y: 5.2},
        {x: 2.45, y: 4.45},
        {x: 3.05, y: 3.65},
        {x: 3.1, y: 5.2},
        {x: 5.2, y: 5.4},
      ],
      RETURN_IDLE: [
        {x: 6.1, y: 4.8},
        {x: 5.2, y: 5.4},
      ],
    },
    inspectorWaypoints: {
      SPAWN: {x: -0.35, y: 4.0},
      INSIDE_DOOR: {x: 0.7, y: 4.0},
      WAIT_SPOT: {x: 1.25, y: 4.35},
      KITCHEN_INVESTIGATE_LOOP: [
        {x: 2.85, y: 4.85},
        {x: 4.3, y: 5.5},
        {x: 5.65, y: 4.95},
        {x: 6.65, y: 4.2},
        {x: 6.85, y: 2.95},
        {x: 6.0, y: 2.2},
      ],
      EXIT_FROM_KITCHEN: [
        {x: 4.3, y: 5.5},
        {x: 2.8, y: 4.75},
        {x: 1.35, y: 4.0},
        {x: -0.45, y: 4.0},
      ],
    },
    buildDiningToKitchenPath: (fromPos) => {
      if (fromPos.y < 2.2) {
        return [
          {x: 3.1, y: 1.4},
          {x: 3.1, y: 4.7},
          {x: 4.3, y: 5.5},
          {x: 5.85, y: 4.5},
        ];
      }
      if (fromPos.y > 5.8) {
        return [
          {x: 2.35, y: 6.7},
          {x: 2.95, y: 5.45},
          {x: 4.3, y: 5.5},
          {x: 5.85, y: 4.5},
        ];
      }
      if (fromPos.x < 2.6 && fromPos.y >= 4.4) {
        return [
          {x: 2.8, y: 5.05},
          {x: 4.3, y: 5.5},
          {x: 5.85, y: 4.5},
        ];
      }
      return [
        {x: 2.95, y: 4.85},
        {x: 4.3, y: 5.5},
        {x: 5.85, y: 4.5},
      ];
    },
    chefSpawns: [
      {pos: {x: 5.5, y: 1.6}, facing: 'SW'},
      {pos: {x: 6.6, y: 2.0}, facing: 'SE'},
      {pos: {x: 6.2, y: 3.4}, facing: 'SE'},
    ],
  },
};

const LEVEL_2_CONFIG: LevelConfig = {
  id: 2,
  title: 'Business Is Booming',
  subtitle: 'A bustling island kitchen introducing Prosciutto & Salsiccia pies.',
  shiftDurationSec: 135,
  targetMoney: 108,
  maxActiveCustomers: 3,
  customerInitialDelaySec: 0.8,
  customerSpawnIntervalSec: 8.5,
  customerRespawnDelaySec: 2.0,
  customerHungerRate: 2.35,
  allowedRecipes: ['margherita', 'meat_pizza', 'sausage_pizza'],
  initialRecipeSequence: ['meat_pizza', 'margherita', 'sausage_pizza'],
  recipeProbabilities: [
    {recipeId: 'margherita', weight: 0.35},
    {recipeId: 'meat_pizza', weight: 0.35},
    {recipeId: 'sausage_pizza', weight: 0.3},
  ],
  startingCrates: {cheese: 8, meat: 1, sausage: 1},
  startingContainerCount: {bag: 6, bottle: 6},
  startingContainerFill: {bag: 2, bottle: 2},
  grinderYield: {dough: 2, sauce: 2, meat: 1, sausage: 1},
  inspectorEnabled: false,
  inspectorArrivalSec: 999,
  layout: {
    kitchenSplitX: 4,
    servingRegisterTile: {x: 4, y: 5},
    staticProps: [
      // Shifted dining room: Table 1 near upper-left, Table 2 near lower-right dining
      {id: 'plant_wait', kind: 'PLANT_OLIVE', gx: 0, gy: 1, solid: true},
      {id: 'bench_wait', kind: 'BENCH_WAITING', gx: 0, gy: 6, solid: true},

      {id: 'chair_t1_back', kind: 'CHAIR_DINING_BACK', gx: 1, gy: 1, solid: false, sortBias: -0.25},
      {id: 'table_1', kind: 'TABLE_DINING', gx: 1, gy: 2, solid: true},
      {id: 'chair_t1_front', kind: 'CHAIR_DINING_SEAT', gx: 1, gy: 3, solid: false, sortBias: -0.25},

      {id: 'chair_t2_back', kind: 'CHAIR_DINING_BACK', gx: 2, gy: 5, solid: false, sortBias: -0.25},
      {id: 'table_2', kind: 'TABLE_DINING', gx: 2, gy: 6, solid: true},
      {id: 'chair_t2_front', kind: 'CHAIR_DINING_SEAT', gx: 2, gy: 7, solid: false, sortBias: -0.25},

      // Partition (gx = 4): Upper doorway at y = 1, 2; Lower serving counter at y = 4, 5
      {id: 'div_menu', kind: 'DIVIDER_MENU', gx: 4, gy: 0, solid: true},
      {id: 'div_wall_3', kind: 'DIVIDER_WALL', gx: 4, gy: 3, solid: true},
      {id: 'counter_serve', kind: 'COUNTER_SERVING', gx: 4, gy: 4, solid: true},
      {id: 'counter_reg', kind: 'COUNTER_REGISTER', gx: 4, gy: 5, solid: true},
      {id: 'div_wall_6', kind: 'DIVIDER_WALL', gx: 4, gy: 6, solid: true},
      {id: 'div_wall_7', kind: 'DIVIDER_WALL', gx: 4, gy: 7, solid: true},

      // Challenging central prep island + split pantry & deep grinder
      {id: 'dough_storage', kind: 'STORAGE_DOUGH', gx: 5, gy: 0, solid: true},
      {id: 'sauce_storage', kind: 'STORAGE_SAUCE', gx: 7, gy: 0, solid: true},
      {id: 'cheese_crate', kind: 'CRATE_CHEESE', gx: 9, gy: 0, solid: true},

      {id: 'prep_counter_1', kind: 'PREP_BENCH', gx: 6, gy: 3, solid: true},
      {id: 'prep_counter_2', kind: 'COUNTER_PEEL', gx: 6, gy: 4, solid: true},

      {id: 'oven_brick', kind: 'OVEN_BRICK', gx: 8, gy: 2, solid: true},
      {id: 'firewood', kind: 'FIREWOOD_STACK', gx: 9, gy: 2, solid: true},
      {id: 'meat_crate', kind: 'CRATE_MEAT', gx: 9, gy: 3, solid: true},
      {id: 'sausage_crate', kind: 'CRATE_SAUSAGE', gx: 9, gy: 4, solid: true},
      {id: 'grinder_station', kind: 'GRINDER_MACHINE', gx: 8, gy: 6, solid: true},
      {id: 'grinder_output', kind: 'GRINDER_OUTPUT_TRAY', gx: 8, gy: 7, solid: true},
    ],
    stations: [
      {
        id: 'prep_counter_1',
        type: 'PREP_COUNTER',
        label: 'Prep Counter 1',
        tile: {x: 6, y: 3},
        interactionTiles: [{x: 5, y: 3}, {x: 7, y: 3}, {x: 6, y: 2}],
      },
      {
        id: 'prep_counter_2',
        type: 'PREP_COUNTER',
        label: 'Prep Counter 2',
        tile: {x: 6, y: 4},
        interactionTiles: [{x: 5, y: 4}, {x: 7, y: 4}, {x: 6, y: 5}],
      },
      {
        id: 'dough_storage',
        type: 'DOUGH_STORAGE',
        label: 'Dough Bag Rack',
        tile: {x: 5, y: 0},
        interactionTiles: [{x: 5, y: 1}],
      },
      {
        id: 'sauce_storage',
        type: 'SAUCE_STORAGE',
        label: 'Sauce Bottle Rack',
        tile: {x: 7, y: 0},
        interactionTiles: [{x: 7, y: 1}],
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
        interactionTiles: [{x: 7, y: 2}, {x: 8, y: 3}],
      },
      {
        id: 'meat_crate',
        type: 'MEAT_CRATE',
        label: 'Meat Crate',
        tile: {x: 9, y: 3},
        interactionTiles: [{x: 8, y: 3}],
      },
      {
        id: 'sausage_crate',
        type: 'SAUSAGE_CRATE',
        label: 'Sausage Crate',
        tile: {x: 9, y: 4},
        interactionTiles: [{x: 8, y: 4}],
      },
      {
        id: 'serving_counter',
        type: 'SERVING_COUNTER',
        label: 'Serving Counter',
        tile: {x: 4, y: 4},
        interactionTiles: [{x: 5, y: 4}, {x: 5, y: 5}],
      },
      {
        id: 'grinder_station',
        type: 'GRINDER_STATION',
        label: 'Kitchen Grinder',
        tile: {x: 8, y: 6},
        interactionTiles: [{x: 7, y: 6}],
      },
      {
        id: 'grinder_output',
        type: 'GRINDER_OUTPUT',
        label: 'Grinder Output',
        tile: {x: 8, y: 7},
        interactionTiles: [{x: 7, y: 7}],
      },
    ],
    diningSeats: [
      {
        id: 'seat_1',
        seatPos: {x: 1.0, y: 3.05},
        facing: 'NE',
        fromDoorPath: [
          {x: 1.0, y: 3.65},
          {x: 1.0, y: 3.05},
        ],
        toCounterPath: [
          {x: 2.2, y: 3.15},
          {x: 3.15, y: 4.25},
        ],
        fromCounterPath: [
          {x: 2.2, y: 3.15},
          {x: 1.0, y: 3.05},
        ],
        exitPath: [
          {x: 0.9, y: 3.7},
          {x: 0.55, y: 4.0},
          {x: -0.45, y: 4.0},
        ],
        recoveryPickupSpot: {x: 1.75, y: 3.05},
        recoveryFromKitchenPath: [
          {x: 4.3, y: 1.55},
          {x: 2.8, y: 1.55},
          {x: 2.2, y: 3.05},
          {x: 1.75, y: 3.05},
        ],
        recoveryFromDiningPath: [
          {x: 2.2, y: 3.15},
          {x: 1.75, y: 3.05},
        ],
        recoveryToGrinderPath: [
          {x: 2.2, y: 3.05},
          {x: 2.8, y: 1.55},
          {x: 4.3, y: 1.55},
          {x: 5.3, y: 1.6},
          {x: 5.3, y: 5.6},
          {x: 7.05, y: 6.15},
        ],
      },
      {
        id: 'seat_2',
        seatPos: {x: 1.0, y: 1.05},
        facing: 'SW',
        fromDoorPath: [
          {x: 1.35, y: 3.6},
          {x: 2.15, y: 2.2},
          {x: 2.0, y: 1.05},
          {x: 1.0, y: 1.05},
        ],
        toCounterPath: [
          {x: 2.1, y: 1.15},
          {x: 2.4, y: 3.5},
          {x: 3.15, y: 4.25},
        ],
        fromCounterPath: [
          {x: 2.4, y: 3.5},
          {x: 2.1, y: 1.15},
          {x: 1.0, y: 1.05},
        ],
        exitPath: [
          {x: 2.1, y: 1.25},
          {x: 2.3, y: 3.5},
          {x: 1.35, y: 4.0},
          {x: 0.55, y: 4.0},
          {x: -0.45, y: 4.0},
        ],
        recoveryPickupSpot: {x: 1.85, y: 1.05},
        recoveryFromKitchenPath: [
          {x: 4.3, y: 1.55},
          {x: 2.6, y: 1.15},
          {x: 1.85, y: 1.05},
        ],
        recoveryFromDiningPath: [
          {x: 2.3, y: 2.8},
          {x: 2.15, y: 1.15},
          {x: 1.85, y: 1.05},
        ],
        recoveryToGrinderPath: [
          {x: 2.6, y: 1.15},
          {x: 4.3, y: 1.55},
          {x: 5.3, y: 1.6},
          {x: 5.3, y: 5.6},
          {x: 7.05, y: 6.15},
        ],
      },
      {
        id: 'seat_3',
        seatPos: {x: 2.0, y: 5.05},
        facing: 'SW',
        fromDoorPath: [
          {x: 1.5, y: 4.4},
          {x: 2.0, y: 5.05},
        ],
        toCounterPath: [
          {x: 2.8, y: 4.65},
          {x: 3.15, y: 4.45},
        ],
        fromCounterPath: [
          {x: 2.8, y: 4.65},
          {x: 2.0, y: 5.05},
        ],
        exitPath: [
          {x: 1.5, y: 4.4},
          {x: 0.55, y: 4.0},
          {x: -0.45, y: 4.0},
        ],
        recoveryPickupSpot: {x: 2.65, y: 5.0},
        recoveryFromKitchenPath: [
          {x: 4.3, y: 1.55},
          {x: 2.8, y: 2.0},
          {x: 2.65, y: 5.0},
        ],
        recoveryFromDiningPath: [
          {x: 2.65, y: 4.2},
          {x: 2.65, y: 5.0},
        ],
        recoveryToGrinderPath: [
          {x: 2.8, y: 2.0},
          {x: 4.3, y: 1.55},
          {x: 5.3, y: 1.6},
          {x: 5.3, y: 5.6},
          {x: 7.05, y: 6.15},
        ],
      },
      {
        id: 'seat_4',
        seatPos: {x: 2.0, y: 7.05},
        facing: 'NE',
        fromDoorPath: [
          {x: 1.35, y: 4.4},
          {x: 1.05, y: 6.1},
          {x: 1.2, y: 7.05},
          {x: 2.0, y: 7.05},
        ],
        toCounterPath: [
          {x: 3.0, y: 7.0},
          {x: 3.15, y: 5.4},
          {x: 3.15, y: 4.45},
        ],
        fromCounterPath: [
          {x: 3.15, y: 5.4},
          {x: 3.0, y: 7.0},
          {x: 2.0, y: 7.05},
        ],
        exitPath: [
          {x: 1.15, y: 6.9},
          {x: 1.05, y: 5.3},
          {x: 1.2, y: 4.15},
          {x: 0.55, y: 4.0},
          {x: -0.45, y: 4.0},
        ],
        recoveryPickupSpot: {x: 2.85, y: 7.05},
        recoveryFromKitchenPath: [
          {x: 4.3, y: 1.55},
          {x: 2.85, y: 2.0},
          {x: 3.05, y: 6.6},
          {x: 2.85, y: 7.05},
        ],
        recoveryFromDiningPath: [
          {x: 3.05, y: 4.6},
          {x: 3.05, y: 6.6},
          {x: 2.85, y: 7.05},
        ],
        recoveryToGrinderPath: [
          {x: 3.05, y: 6.6},
          {x: 2.85, y: 2.0},
          {x: 4.3, y: 1.55},
          {x: 5.3, y: 1.6},
          {x: 5.3, y: 5.6},
          {x: 7.05, y: 6.15},
        ],
      },
    ],
    customerWaypoints: {
      SPAWN: {x: -0.35, y: 4.0},
      INSIDE_DOOR: {x: 0.65, y: 4.0},
      WAIT_SPOT: {x: 1.35, y: 4.0},
    },
    recoveryWaypoints: {
      IDLE_SPOT: {x: 5.3, y: 5.6},
      IDLE_PATROL: [
        {x: 5.3, y: 2.0},
        {x: 2.7, y: 2.3},
        {x: 2.5, y: 4.3},
        {x: 2.7, y: 2.3},
        {x: 5.3, y: 5.6},
      ],
      RETURN_IDLE: [
        {x: 6.1, y: 5.8},
        {x: 5.3, y: 5.6},
      ],
    },
    inspectorWaypoints: {
      SPAWN: {x: -0.35, y: 4.0},
      INSIDE_DOOR: {x: 0.7, y: 4.0},
      WAIT_SPOT: {x: 1.25, y: 4.35},
      KITCHEN_INVESTIGATE_LOOP: [
        {x: 2.75, y: 1.85},
        {x: 4.3, y: 1.55},
        {x: 5.3, y: 1.7},
        {x: 7.2, y: 2.2},
        {x: 7.5, y: 4.8},
        {x: 6.8, y: 6.1},
      ],
      EXIT_FROM_KITCHEN: [
        {x: 5.3, y: 1.8},
        {x: 4.3, y: 1.55},
        {x: 2.6, y: 2.0},
        {x: 1.35, y: 4.0},
        {x: -0.45, y: 4.0},
      ],
    },
    buildDiningToKitchenPath: (fromPos) => {
      if (fromPos.y > 4.2) {
        return [
          {x: 2.9, y: 5.0},
          {x: 2.75, y: 1.85},
          {x: 4.3, y: 1.55},
          {x: 5.3, y: 1.8},
        ];
      }
      return [
        {x: 2.55, y: 1.7},
        {x: 4.3, y: 1.55},
        {x: 5.3, y: 1.8},
      ];
    },
    chefSpawns: [
      {pos: {x: 5.2, y: 3.4}, facing: 'SW'},
      {pos: {x: 7.2, y: 2.3}, facing: 'SE'},
      {pos: {x: 7.1, y: 5.4}, facing: 'NW'},
    ],
  },
};

const LEVEL_3_CONFIG: LevelConfig = {
  id: 3,
  title: 'The Inspection',
  subtitle: 'Full rush with a watchful Health Inspector patrolling the dining room.',
  shiftDurationSec: 150,
  targetMoney: 120,
  maxActiveCustomers: 3,
  customerInitialDelaySec: 0.7,
  customerSpawnIntervalSec: 7.5,
  customerRespawnDelaySec: 1.8,
  customerHungerRate: 2.6,
  allowedRecipes: ['margherita', 'meat_pizza', 'sausage_pizza'],
  recipeProbabilities: [
    {recipeId: 'margherita', weight: 0.35},
    {recipeId: 'meat_pizza', weight: 0.325},
    {recipeId: 'sausage_pizza', weight: 0.325},
  ],
  startingCrates: {cheese: 8, meat: 0, sausage: 0},
  startingContainerCount: {bag: 9, bottle: 9},
  startingContainerFill: {bag: 2, bottle: 2},
  grinderYield: {dough: 2, sauce: 2, meat: 1, sausage: 1},
  inspectorEnabled: true,
  inspectorArrivalSec: 34,
  layout: {
    kitchenSplitX: 4,
    servingRegisterTile: {x: 4, y: 2},
    staticProps: [
      // Dining room: tight bistro corner layout
      {id: 'plant_wait', kind: 'PLANT_OLIVE', gx: 0, gy: 0, solid: true},
      {id: 'bench_wait', kind: 'BENCH_WAITING', gx: 0, gy: 1, solid: true},

      {id: 'chair_t1_back', kind: 'CHAIR_DINING_BACK', gx: 2, gy: 1, solid: false, sortBias: -0.25},
      {id: 'table_1', kind: 'TABLE_DINING', gx: 2, gy: 2, solid: true},
      {id: 'chair_t1_front', kind: 'CHAIR_DINING_SEAT', gx: 2, gy: 3, solid: false, sortBias: -0.25},

      {id: 'chair_t2_back', kind: 'CHAIR_DINING_BACK', gx: 1, gy: 5, solid: false, sortBias: -0.25},
      {id: 'table_2', kind: 'TABLE_DINING', gx: 1, gy: 6, solid: true},
      {id: 'chair_t2_front', kind: 'CHAIR_DINING_SEAT', gx: 1, gy: 7, solid: false, sortBias: -0.25},

      // Partition (gx = 4): Serving counter top (y = 1, 2), Doorway middle-lower (y = 4, 5)
      {id: 'div_menu', kind: 'DIVIDER_MENU', gx: 4, gy: 0, solid: true},
      {id: 'counter_serve', kind: 'COUNTER_SERVING', gx: 4, gy: 1, solid: true},
      {id: 'counter_reg', kind: 'COUNTER_REGISTER', gx: 4, gy: 2, solid: true},
      {id: 'div_wall_3', kind: 'DIVIDER_WALL', gx: 4, gy: 3, solid: true},
      {id: 'div_wall_6', kind: 'DIVIDER_WALL', gx: 4, gy: 6, solid: true},
      {id: 'div_wall_7', kind: 'DIVIDER_WALL', gx: 4, gy: 7, solid: true},

      // Most challenging staggered kitchen: split prep counters, deep corner oven, southern grinder
      {id: 'dough_storage', kind: 'STORAGE_DOUGH', gx: 5, gy: 0, solid: true},
      {id: 'prep_counter_1', kind: 'PREP_BENCH', gx: 6, gy: 0, solid: true},
      {id: 'sauce_storage', kind: 'STORAGE_SAUCE', gx: 7, gy: 0, solid: true},
      {id: 'cheese_crate', kind: 'CRATE_CHEESE', gx: 8, gy: 0, solid: true},

      {id: 'prep_counter_2', kind: 'COUNTER_PEEL', gx: 6, gy: 3, solid: true},

      {id: 'firewood', kind: 'FIREWOOD_STACK', gx: 9, gy: 2, solid: true},
      {id: 'oven_brick', kind: 'OVEN_BRICK', gx: 9, gy: 3, solid: true},
      {id: 'meat_crate', kind: 'CRATE_MEAT', gx: 9, gy: 5, solid: true},
      {id: 'sausage_crate', kind: 'CRATE_SAUSAGE', gx: 9, gy: 6, solid: true},

      {id: 'grinder_station', kind: 'GRINDER_MACHINE', gx: 7, gy: 6, solid: true},
      {id: 'grinder_output', kind: 'GRINDER_OUTPUT_TRAY', gx: 7, gy: 7, solid: true},
    ],
    stations: [
      {
        id: 'dough_storage',
        type: 'DOUGH_STORAGE',
        label: 'Dough Bag Rack',
        tile: {x: 5, y: 0},
        interactionTiles: [{x: 5, y: 1}],
      },
      {
        id: 'prep_counter_1',
        type: 'PREP_COUNTER',
        label: 'Prep Counter 1',
        tile: {x: 6, y: 0},
        interactionTiles: [{x: 6, y: 1}],
      },
      {
        id: 'sauce_storage',
        type: 'SAUCE_STORAGE',
        label: 'Sauce Bottle Rack',
        tile: {x: 7, y: 0},
        interactionTiles: [{x: 7, y: 1}],
      },
      {
        id: 'cheese_crate',
        type: 'CHEESE_CRATE',
        label: 'Cheese Crate',
        tile: {x: 8, y: 0},
        interactionTiles: [{x: 8, y: 1}, {x: 9, y: 1}],
      },
      {
        id: 'prep_counter_2',
        type: 'PREP_COUNTER',
        label: 'Prep Counter 2',
        tile: {x: 6, y: 3},
        interactionTiles: [{x: 5, y: 3}, {x: 7, y: 3}, {x: 6, y: 2}, {x: 6, y: 4}],
      },
      {
        id: 'pizza_oven',
        type: 'PIZZA_OVEN',
        label: 'Brick Oven',
        tile: {x: 9, y: 3},
        interactionTiles: [{x: 8, y: 3}, {x: 8, y: 4}],
      },
      {
        id: 'meat_crate',
        type: 'MEAT_CRATE',
        label: 'Meat Crate',
        tile: {x: 9, y: 5},
        interactionTiles: [{x: 8, y: 5}],
      },
      {
        id: 'sausage_crate',
        type: 'SAUSAGE_CRATE',
        label: 'Sausage Crate',
        tile: {x: 9, y: 6},
        interactionTiles: [{x: 8, y: 6}],
      },
      {
        id: 'serving_counter',
        type: 'SERVING_COUNTER',
        label: 'Serving Counter',
        tile: {x: 4, y: 1},
        interactionTiles: [{x: 5, y: 1}, {x: 5, y: 2}],
      },
      {
        id: 'grinder_station',
        type: 'GRINDER_STATION',
        label: 'Kitchen Grinder',
        tile: {x: 7, y: 6},
        interactionTiles: [{x: 6, y: 6}],
      },
      {
        id: 'grinder_output',
        type: 'GRINDER_OUTPUT',
        label: 'Grinder Output',
        tile: {x: 7, y: 7},
        interactionTiles: [{x: 6, y: 7}],
      },
    ],
    diningSeats: [
      {
        id: 'seat_1',
        seatPos: {x: 2.0, y: 3.05},
        facing: 'NE',
        fromDoorPath: [
          {x: 1.35, y: 3.25},
          {x: 2.0, y: 3.05},
        ],
        toCounterPath: [
          {x: 3.05, y: 3.05},
          {x: 3.15, y: 1.45},
        ],
        fromCounterPath: [
          {x: 3.05, y: 3.05},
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
          {x: 4.3, y: 4.5},
          {x: 2.9, y: 4.5},
          {x: 2.55, y: 3.55},
        ],
        recoveryFromDiningPath: [
          {x: 2.9, y: 4.4},
          {x: 2.55, y: 3.55},
        ],
        recoveryToGrinderPath: [
          {x: 2.9, y: 4.5},
          {x: 4.3, y: 4.5},
          {x: 5.3, y: 5.2},
          {x: 6.05, y: 6.15},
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
          {x: 3.1, y: 1.1},
          {x: 3.15, y: 1.35},
        ],
        fromCounterPath: [
          {x: 3.1, y: 1.1},
          {x: 2.0, y: 1.05},
        ],
        exitPath: [
          {x: 3.1, y: 1.25},
          {x: 3.05, y: 3.85},
          {x: 1.35, y: 4.0},
          {x: 0.55, y: 4.0},
          {x: -0.45, y: 4.0},
        ],
        recoveryPickupSpot: {x: 2.8, y: 1.15},
        recoveryFromKitchenPath: [
          {x: 4.3, y: 4.5},
          {x: 3.05, y: 4.1},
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
          {x: 3.05, y: 4.2},
          {x: 4.3, y: 4.5},
          {x: 5.3, y: 5.2},
          {x: 6.05, y: 6.15},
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
          {x: 3.1, y: 3.6},
          {x: 3.15, y: 1.45},
        ],
        fromCounterPath: [
          {x: 3.1, y: 3.6},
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
          {x: 4.3, y: 4.5},
          {x: 2.6, y: 4.9},
          {x: 1.75, y: 4.9},
        ],
        recoveryFromDiningPath: [
          {x: 2.4, y: 4.65},
          {x: 1.75, y: 4.9},
        ],
        recoveryToGrinderPath: [
          {x: 2.6, y: 4.9},
          {x: 4.3, y: 4.5},
          {x: 5.3, y: 5.2},
          {x: 6.05, y: 6.15},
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
          {x: 3.1, y: 3.6},
          {x: 3.15, y: 1.45},
        ],
        fromCounterPath: [
          {x: 3.1, y: 3.6},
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
          {x: 4.3, y: 4.5},
          {x: 2.75, y: 5.4},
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
          {x: 2.8, y: 5.35},
          {x: 4.3, y: 4.5},
          {x: 5.3, y: 5.2},
          {x: 6.05, y: 6.15},
        ],
      },
    ],
    customerWaypoints: {
      SPAWN: {x: -0.35, y: 4.0},
      INSIDE_DOOR: {x: 0.65, y: 4.0},
      WAIT_SPOT: {x: 1.35, y: 4.0},
    },
    recoveryWaypoints: {
      IDLE_SPOT: {x: 5.3, y: 5.6},
      IDLE_PATROL: [
        {x: 3.0, y: 4.6},
        {x: 2.5, y: 4.0},
        {x: 3.0, y: 3.4},
        {x: 3.0, y: 4.6},
        {x: 5.3, y: 5.6},
      ],
      RETURN_IDLE: [
        {x: 5.8, y: 5.6},
        {x: 5.3, y: 5.6},
      ],
    },
    inspectorWaypoints: {
      SPAWN: {x: -0.35, y: 4.0},
      INSIDE_DOOR: {x: 0.7, y: 4.0},
      WAIT_SPOT: {x: 1.25, y: 4.35},
      KITCHEN_INVESTIGATE_LOOP: [
        {x: 2.9, y: 4.5},
        {x: 4.3, y: 4.5},
        {x: 5.3, y: 4.5},
        {x: 5.3, y: 2.0},
        {x: 7.6, y: 1.8},
        {x: 8.1, y: 4.4},
        {x: 6.1, y: 6.1},
      ],
      EXIT_FROM_KITCHEN: [
        {x: 5.3, y: 4.8},
        {x: 4.3, y: 4.5},
        {x: 2.8, y: 4.4},
        {x: 1.35, y: 4.0},
        {x: -0.45, y: 4.0},
      ],
    },
    buildDiningToKitchenPath: (fromPos) => {
      if (fromPos.y < 3.6) {
        return [
          {x: 3.05, y: 1.4},
          {x: 3.05, y: 4.35},
          {x: 4.3, y: 4.5},
          {x: 5.4, y: 4.5},
        ];
      }
      if (fromPos.y > 5.8) {
        return [
          {x: 2.35, y: 6.7},
          {x: 2.9, y: 5.2},
          {x: 4.3, y: 4.5},
          {x: 5.4, y: 4.5},
        ];
      }
      return [
        {x: 2.85, y: 4.6},
        {x: 4.3, y: 4.5},
        {x: 5.4, y: 4.5},
      ];
    },
    chefSpawns: [
      {pos: {x: 5.2, y: 1.8}, facing: 'SW'},
      {pos: {x: 7.4, y: 2.2}, facing: 'SE'},
      {pos: {x: 5.4, y: 4.8}, facing: 'SE'},
    ],
  },
};

export const LEVEL_ORDER: LevelId[] = [1, 2, 3];

export const LEVELS: Record<LevelId, LevelConfig> = {
  1: LEVEL_1_CONFIG,
  2: LEVEL_2_CONFIG,
  3: LEVEL_3_CONFIG,
};

export function getLevelConfig(levelId: LevelId): LevelConfig {
  return LEVELS[levelId] ?? LEVEL_1_CONFIG;
}
