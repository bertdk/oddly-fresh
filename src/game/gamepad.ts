import {InputState} from './types';

export const XBOX_BUTTON = {
  A: 0,
  B: 1,
  X: 2,
  Y: 3,
  LB: 4,
  RB: 5,
  LT: 6,
  RT: 7,
  VIEW: 8,
  MENU: 9,
  LS: 10,
  RS: 11,
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15,
} as const;

const STICK_DEADZONE = 0.24;
const MENU_STICK_THRESHOLD = 0.52;
const NAV_REPEAT_INITIAL_SEC = 0.34;
const NAV_REPEAT_INTERVAL_SEC = 0.13;

export interface GamepadPlayerSnapshot {
  connected: boolean;
  isActive: boolean;
  move: InputState;
  interactPressed: boolean;
  switchNextPressed: boolean;
  switchPrevPressed: boolean;
  pausePressed: boolean;
  confirmPressed: boolean;
  backPressed: boolean;
  navUpPressed: boolean;
  navDownPressed: boolean;
  navLeftPressed: boolean;
  navRightPressed: boolean;
  anyButtonJustPressed: boolean;
}

interface NavDirectionState {
  held: boolean;
  timer: number;
}

interface GamepadTrackerState {
  prevButtons: boolean[];
  navUp: NavDirectionState;
  navDown: NavDirectionState;
  navLeft: NavDirectionState;
  navRight: NavDirectionState;
}

const EMPTY_MOVE: InputState = {
  up: false,
  down: false,
  left: false,
  right: false,
  analogX: 0,
  analogY: 0,
};

export function emptyGamepadSnapshot(): GamepadPlayerSnapshot {
  return {
    connected: false,
    isActive: false,
    move: {...EMPTY_MOVE},
    interactPressed: false,
    switchNextPressed: false,
    switchPrevPressed: false,
    pausePressed: false,
    confirmPressed: false,
    backPressed: false,
    navUpPressed: false,
    navDownPressed: false,
    navLeftPressed: false,
    navRightPressed: false,
    anyButtonJustPressed: false,
  };
}

function isButtonDown(gamepad: Gamepad, index: number): boolean {
  const btn = gamepad.buttons[index];
  if (!btn) return false;
  return btn.pressed || btn.value > 0.5;
}

function stepNavRepeat(nav: NavDirectionState, isDown: boolean, dt: number): boolean {
  if (!isDown) {
    nav.held = false;
    nav.timer = 0;
    return false;
  }
  if (!nav.held) {
    nav.held = true;
    nav.timer = NAV_REPEAT_INITIAL_SEC;
    return true;
  }
  nav.timer -= dt;
  if (nav.timer <= 0) {
    nav.timer = NAV_REPEAT_INTERVAL_SEC;
    return true;
  }
  return false;
}

export function applyRadialDeadzone(
  rawX: number,
  rawY: number,
  deadzone = STICK_DEADZONE,
): {x: number; y: number} {
  const mag = Math.hypot(rawX, rawY);
  if (mag <= deadzone) {
    return {x: 0, y: 0};
  }
  const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
  return {
    x: (rawX / mag) * scaled,
    y: (rawY / mag) * scaled,
  };
}

export function mergeMovementInputs(keyboard: InputState, gamepad: InputState): InputState {
  return {
    up: keyboard.up || gamepad.up,
    down: keyboard.down || gamepad.down,
    left: keyboard.left || gamepad.left,
    right: keyboard.right || gamepad.right,
    analogX: gamepad.analogX ?? 0,
    analogY: gamepad.analogY ?? 0,
  };
}

export class GamepadManager {
  private trackers = new Map<number, GamepadTrackerState>();

  private getTracker(gamepadIndex: number): GamepadTrackerState {
    let tracker = this.trackers.get(gamepadIndex);
    if (!tracker) {
      tracker = {
        prevButtons: [],
        navUp: {held: false, timer: 0},
        navDown: {held: false, timer: 0},
        navLeft: {held: false, timer: 0},
        navRight: {held: false, timer: 0},
      };
      this.trackers.set(gamepadIndex, tracker);
    }
    return tracker;
  }

  public poll(dt: number, gamepadsOverride?: Array<Gamepad | null>): {
    p1: GamepadPlayerSnapshot;
    p2: GamepadPlayerSnapshot;
    connectedCount: number;
  } {
    const rawPads =
      gamepadsOverride ??
      (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function'
        ? Array.from(navigator.getGamepads())
        : []);

    const connected = rawPads
      .filter((gp): gp is Gamepad => Boolean(gp && gp.connected))
      .sort((a, b) => a.index - b.index);

    const activeIndices = new Set(connected.map((gp) => gp.index));
    for (const knownIdx of Array.from(this.trackers.keys())) {
      if (!activeIndices.has(knownIdx)) {
        this.trackers.delete(knownIdx);
      }
    }

    const p1 = connected[0] ? this.readGamepad(connected[0], dt) : emptyGamepadSnapshot();
    const p2 = connected[1] ? this.readGamepad(connected[1], dt) : emptyGamepadSnapshot();

    return {
      p1,
      p2,
      connectedCount: connected.length,
    };
  }

  private readGamepad(gamepad: Gamepad, dt: number): GamepadPlayerSnapshot {
    const tracker = this.getTracker(gamepad.index);
    const currButtons: boolean[] = gamepad.buttons.map((_, idx) => isButtonDown(gamepad, idx));

    const justPressed = (idx: number): boolean =>
      Boolean(currButtons[idx]) && !Boolean(tracker.prevButtons[idx]);

    let anyButtonJustPressed = false;
    let anyButtonHeld = false;
    for (let i = 0; i < currButtons.length; i++) {
      if (currButtons[i]) anyButtonHeld = true;
      if (currButtons[i] && !tracker.prevButtons[i]) {
        anyButtonJustPressed = true;
      }
    }

    const stick = applyRadialDeadzone(gamepad.axes[0] ?? 0, gamepad.axes[1] ?? 0);
    const dpadUp = Boolean(currButtons[XBOX_BUTTON.DPAD_UP]);
    const dpadDown = Boolean(currButtons[XBOX_BUTTON.DPAD_DOWN]);
    const dpadLeft = Boolean(currButtons[XBOX_BUTTON.DPAD_LEFT]);
    const dpadRight = Boolean(currButtons[XBOX_BUTTON.DPAD_RIGHT]);

    const navUpDown = dpadUp || (gamepad.axes[1] ?? 0) < -MENU_STICK_THRESHOLD;
    const navDownDown = dpadDown || (gamepad.axes[1] ?? 0) > MENU_STICK_THRESHOLD;
    const navLeftDown = dpadLeft || (gamepad.axes[0] ?? 0) < -MENU_STICK_THRESHOLD;
    const navRightDown = dpadRight || (gamepad.axes[0] ?? 0) > MENU_STICK_THRESHOLD;

    const navUpPressed = stepNavRepeat(tracker.navUp, navUpDown, dt);
    const navDownPressed = stepNavRepeat(tracker.navDown, navDownDown, dt);
    const navLeftPressed = stepNavRepeat(tracker.navLeft, navLeftDown, dt);
    const navRightPressed = stepNavRepeat(tracker.navRight, navRightDown, dt);

    const interactPressed = justPressed(XBOX_BUTTON.A);
    const switchNextPressed =
      justPressed(XBOX_BUTTON.RB) ||
      justPressed(XBOX_BUTTON.X) ||
      justPressed(XBOX_BUTTON.Y);
    const switchPrevPressed = justPressed(XBOX_BUTTON.LB);
    const pausePressed = justPressed(XBOX_BUTTON.MENU);
    const confirmPressed = justPressed(XBOX_BUTTON.A);
    const backPressed = justPressed(XBOX_BUTTON.B);

    tracker.prevButtons = currButtons;

    const isMovingStick = stick.x !== 0 || stick.y !== 0;

    return {
      connected: true,
      isActive: anyButtonHeld || isMovingStick,
      move: {
        up: dpadUp,
        down: dpadDown,
        left: dpadLeft,
        right: dpadRight,
        analogX: stick.x,
        analogY: stick.y,
      },
      interactPressed,
      switchNextPressed,
      switchPrevPressed,
      pausePressed,
      confirmPressed,
      backPressed,
      navUpPressed,
      navDownPressed,
      navLeftPressed,
      navRightPressed,
      anyButtonJustPressed,
    };
  }
}
