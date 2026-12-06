export type GamePhase =
  | 'START_SCREEN'
  | 'LEVEL_SELECT'
  | 'PLAYING'
  | 'PAUSED'
  | 'SHIFT_RESULTS';

export type GameMode = 'SINGLE_PLAYER' | 'LOCAL_COOP';

export type LevelId = 1 | 2 | 3;

export interface CampaignProgress {
  unlockedLevel: LevelId;
  completedLevels: LevelId[];
}

export type ShiftOutcome = 'IN_PROGRESS' | 'SURVIVED' | 'DISCOVERED';

export type IngredientId = 'dough' | 'sauce' | 'cheese' | 'meat' | 'sausage';

export type CrateIngredient = 'cheese' | 'meat' | 'sausage';

export type ContainerType = 'bottle' | 'bag';

export type PizzaBakeState = 'RAW' | 'BAKING' | 'COOKED';

export interface PizzaItem {
  id: string;
  recipeId: string;
  layers: IngredientId[];
  bakeState: PizzaBakeState;
  bakeProgress: number; // 0..1
}

export interface ContainerItem {
  id: string;
  containerType: ContainerType;
  fill: number; // 0 (empty) .. 4 (full)
  maxFill: number; // 4 => 5 visual fill states (0..4)
  needsReturn: boolean; // true when emptied during prep until returned to storage
}

export type CarriedItem =
  | {
      kind: 'pizza';
      pizza: PizzaItem;
    }
  | {
      kind: 'container';
      container: ContainerItem;
    }
  | {
      kind: 'portion';
      ingredient: CrateIngredient;
    };

export interface CrateStorageState {
  ingredient: CrateIngredient;
  count: number;
}

export interface ContainerStorageState {
  containerType: ContainerType;
  containers: ContainerItem[];
}

export interface GrinderOutputState {
  dough: number;
  sauce: number;
  meat: number;
  sausage: number;
}

export interface PizzaRecipe {
  id: string;
  name: string;
  price: number;
  steps: IngredientId[];
  bakeDurationSec: number;
  description: string;
}

export type FacingDirection = 'SE' | 'SW' | 'NE' | 'NW';

export interface GridPoint {
  x: number;
  y: number;
}

export interface ChefAppearance {
  variantIndex: number;
  name: string;
  accentColor: string;
  accentDark: string;
  hairColor: string;
  skinColor: string;
}

export interface ChefEntity {
  id: string;
  pos: GridPoint;
  facing: FacingDirection;
  isMoving: boolean;
  animTimer: number;
  holding: CarriedItem | null;
  appearance: ChefAppearance;
}

export type CustomerState =
  | 'ENTERING'
  | 'WAITING_AT_DOOR'
  | 'WALKING_TO_TABLE'
  | 'SITTING_ORDERING'
  | 'WAITING_FOR_FOOD'
  | 'WALKING_TO_COUNTER'
  | 'COLLECTING_AND_PAYING'
  | 'LEAVING'
  | 'DEAD'
  | 'BEING_CARRIED';

export interface CustomerAppearance {
  variantIndex: number;
  shirtColor: string;
  shirtShadow: string;
  hairColor: string;
  skinColor: string;
}

export interface OrderTicket {
  id: string;
  customerNumber: number;
  recipeId: string;
  recipeName: string;
  price: number;
  status: 'PENDING' | 'READY_ON_COUNTER' | 'COMPLETED';
  isInspector?: boolean;
}

export type InspectorBehaviorState =
  | 'NORMAL'
  | 'IMPATIENT'
  | 'SUSPICIOUS'
  | 'INVESTIGATING'
  | 'DISCOVERY';

export type InspectorLocomotionState =
  | 'OFFSITE'
  | 'ENTERING'
  | 'WAITING_AT_DOOR'
  | 'WALKING_TO_TABLE'
  | 'SITTING_ORDERING'
  | 'WAITING_FOR_FOOD'
  | 'WALKING_TO_COUNTER'
  | 'COLLECTING_AND_PAYING'
  | 'RETURNING_TO_TABLE'
  | 'EATING'
  | 'FOLLOWING_TO_KITCHEN'
  | 'INVESTIGATING_KITCHEN'
  | 'UPSET_REACTING'
  | 'RETURNING_FROM_KITCHEN'
  | 'DISCOVERED_FREEZE'
  | 'LEAVING_CLEAN'
  | 'LEFT_CLEAN';

export type InspectorVisitOutcome = 'NONE' | 'SATISFIED' | 'FAILED_INSPECTION' | 'DISCOVERY';

export interface InspectorEntity {
  id: string;
  hasArrived: boolean;
  nextArrivalSec: number;
  visitOutcome: InspectorVisitOutcome;
  seatId: string | null;
  claimedPizzaId: string | null;
  followTargetKind: 'RECOVERY_WORKER' | 'CHEF' | 'NONE';
  behaviorState: InspectorBehaviorState;
  locomotionState: InspectorLocomotionState;
  pos: GridPoint;
  facing: FacingDirection;
  waypoints: GridPoint[];
  stateTimer: number;
  animTimer: number;
  scanTimer: number;
  suspicion: number; // 0..maxSuspicion
  maxSuspicion: number;
  patience: number;
  maxPatience: number;
  order: OrderTicket | null;
  carryingPizza: PizzaItem | null;
  suspiciousAlertTimer: number;
  discoveryTimer: number;
  discoveryReason: string | null;
  discoveryEvidencePos: GridPoint | null;
  cleanInspectTimer: number;
}

export interface CustomerEntity {
  id: string;
  number: number;
  seatId: string | null;
  claimedPizzaId: string | null;
  state: CustomerState;
  pos: GridPoint;
  facing: FacingDirection;
  waypoints: GridPoint[];
  stateTimer: number;
  animTimer: number;
  hunger: number; // maxHunger..0 (0 = starved/dead)
  maxHunger: number;
  queuedForRecovery: boolean;
  order: OrderTicket | null;
  carryingPizza: PizzaItem | null;
  appearance: CustomerAppearance;
}

export type RecoveryWorkerState =
  | 'IDLE'
  | 'COLLECTING'
  | 'CARRYING'
  | 'TRANSPORTING'
  | 'DEPOSITING'
  | 'RETURNING';

export interface RecoveryWorkerEntity {
  id: string;
  state: RecoveryWorkerState;
  pos: GridPoint;
  facing: FacingDirection;
  waypoints: GridPoint[];
  stateTimer: number;
  animTimer: number;
  idlePatrolIndex: number;
  targetCustomerId: string | null;
  carryingCustomer: CustomerEntity | null;
  queue: string[];
}

export type GrinderStatus = 'IDLE' | 'LOADED' | 'WORKING';

export interface GrinderState {
  status: GrinderStatus;
  progress: number; // 0..1
  bodyCustomerId: string | null;
}

export type StationType =
  | 'PREP_COUNTER'
  | 'DOUGH_STORAGE'
  | 'SAUCE_STORAGE'
  | 'CHEESE_CRATE'
  | 'MEAT_CRATE'
  | 'SAUSAGE_CRATE'
  | 'PIZZA_OVEN'
  | 'SERVING_COUNTER'
  | 'GRINDER_STATION'
  | 'GRINDER_OUTPUT';

export interface StationEntity {
  id: string;
  type: StationType;
  label: string;
  tile: GridPoint;
  interactionTiles: GridPoint[];
  pizza: PizzaItem | null;
  placedItem?: CarriedItem | null;
}

export interface FloorItem {
  id: string;
  pos: GridPoint;
  item: CarriedItem;
}

export interface FloatingFeedback {
  id: string;
  pos: GridPoint;
  zOffset: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface SteamParticle {
  id: string;
  pos: GridPoint;
  zOffset: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
}

export type InteractionTargetKind = 'STATION' | 'FLOOR_ITEM' | 'FLOOR_DROP';

export interface InteractionPrompt {
  targetKind: InteractionTargetKind;
  stationId: string;
  stationType: StationType;
  floorItemId?: string;
  pos?: GridPoint;
  actionLabel: string;
  keyHint: string;
  canPerform: boolean;
  tile: GridPoint;
}

export type SoundEvent =
  | 'PREP_STEP'
  | 'PICK_UP'
  | 'SERVE_PIZZA'
  | 'CUSTOMER_ORDER'
  | 'CASH_PAY'
  | 'CUSTOMER_STARVED'
  | 'SHIFT_END'
  | 'SWITCH_CHEF'
  | 'INSPECTOR_ARRIVE'
  | 'INSPECTOR_SUSPICIOUS'
  | 'INSPECTOR_DISCOVERY'
  | 'BUMP';

export type InputDevice = 'keyboard' | 'gamepad';

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  analogX?: number;
  analogY?: number;
}

export interface ShiftStats {
  moneyEarned: number;
  targetMoney: number;
  customersServed: number;
  customersStarved: number;
  customersProcessed: number;
  totalCustomersSpawned: number;
  timeRemainingSec: number;
  shiftDurationSec: number;
}

export interface TutorialState {
  visitedPrepTable: boolean;
  firstPizzaServed: boolean;
  replenishmentIntroduced: boolean;
  replenishmentGrinderInteracted: boolean;
  replenishmentDoughCollected: boolean;
  replenishmentSauceCollected: boolean;
  introducedMeatStorage: boolean;
  introducedSausageStorage: boolean;
  firstNonMargheritaServed: boolean;
  introducedInspector: boolean;
  inspectorIntroTimer: number;
}

export interface GameState {
  phase: GamePhase;
  gameMode: GameMode;
  levelId: LevelId;
  shiftOutcome: ShiftOutcome;
  stats: ShiftStats;
  tutorialState: TutorialState;
  crates: Record<CrateIngredient, CrateStorageState>;
  containerStorages: Record<ContainerType, ContainerStorageState>;
  grinderOutput: GrinderOutputState;
  chefs: ChefEntity[];
  activeChefIndex: number;
  p2ActiveChefIndex: number | null;
  customers: CustomerEntity[];
  inspectorEnabled: boolean;
  inspector: InspectorEntity;
  recoveryWorker: RecoveryWorkerEntity;
  grinder: GrinderState;
  stations: StationEntity[];
  floorItems: FloorItem[];
  activeOrder: OrderTicket | null;
  highlightedPrompt: InteractionPrompt | null;
  p2HighlightedPrompt: InteractionPrompt | null;
  p1InputDevice: InputDevice;
  p2InputDevice: InputDevice;
  nextCustomerDelay: number;
  nextCustomerNumber: number;
  feedbacks: FloatingFeedback[];
  particles: SteamParticle[];
  pendingSounds: SoundEvent[];
  shiftEndingSoundTriggered: boolean;
  statusHint: string | null;
  statusHintTimer: number;
  elapsedTime: number;
}
