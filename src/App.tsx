import {useCallback, useEffect, useRef, useState} from 'react';
import {GameHudTop} from './components/GameHud';
import {LevelSelectScreen} from './components/LevelSelectScreen';
import {
  CustomerOutcomeSnapshot,
  OrderTicketsBar,
  OrderTicketSnapshot,
} from './components/OrderTicketsBar';
import {ResultsModal} from './components/ResultsModal';
import {StartScreen} from './components/StartScreen';
import {soundManager} from './game/audio';
import {
  loadCampaignProgress,
  markLevelCompleted,
  saveCampaignProgress,
} from './game/campaign';
import {ISO_CONFIG} from './game/config';
import {getLevelConfig} from './game/levels';
import {
  createInitialGameState,
  handleChefInteract,
  setGameMode,
  setInspectorEnabled,
  swapPlayerChef,
  switchActiveChef,
  updateGameState,
} from './game/simulation';
import {CampaignProgress, GameMode, GameState, InputState, LevelId} from './game/types';
import {renderGameCanvas} from './render/canvasRenderer';

interface HudSnapshot {
  phase: GameState['phase'];
  levelId: LevelId;
  levelTitle: string;
  gameMode: GameMode;
  p1ChefName: string;
  p1ChefColor: string;
  p2ChefName: string | null;
  p2ChefColor: string | null;
  shiftOutcome: GameState['shiftOutcome'];
  stats: GameState['stats'];
  grinder: GameState['grinder'];
  inspector: GameState['inspector'];
  inspectorEnabled: boolean;
  highlightInspectorHud: boolean;
  bgmIndex: number;
  elapsedTime: number;
  activeOrders: OrderTicketSnapshot[];
  customers: CustomerOutcomeSnapshot[];
  ovenStation: GameState['stations'][0] | null;
}

function extractHudSnapshot(state: GameState): HudSnapshot {
  const activeOrders: OrderTicketSnapshot[] = [];
  const customers: CustomerOutcomeSnapshot[] = [];

  for (const c of state.customers) {
    customers.push({
      id: c.id,
      state: c.state,
      orderId: c.order ? c.order.id : null,
      orderStatus: c.order ? c.order.status : null,
    });

    if (c.order && c.order.status !== 'COMPLETED') {
      activeOrders.push({
        orderId: c.order.id,
        customerId: c.id,
        customerNumber: c.number,
        recipeId: c.order.recipeId,
        recipeName: c.order.recipeName,
        price: c.order.price,
        status: c.order.status,
        remaining: c.hunger,
        maxRemaining: c.maxHunger,
        isInspector: false,
      });
    }
  }

  const ins = state.inspector;
  if (state.inspectorEnabled && ins.hasArrived && ins.locomotionState !== 'LEFT_CLEAN') {
    customers.push({
      id: ins.id,
      state: ins.locomotionState === 'LEAVING_CLEAN' ? 'LEAVING' : 'WAITING_FOR_FOOD',
      orderId: ins.order ? ins.order.id : null,
      orderStatus: ins.order ? ins.order.status : null,
    });

    if (ins.order && ins.order.status !== 'COMPLETED') {
      activeOrders.push({
        orderId: ins.order.id,
        customerId: ins.id,
        customerNumber: 0,
        recipeId: ins.order.recipeId,
        recipeName: ins.order.recipeName,
        price: ins.order.price,
        status: ins.order.status,
        remaining: ins.patience,
        maxRemaining: ins.maxPatience,
        isInspector: true,
      });
    }
  }

  const p1Chef = state.chefs[state.activeChefIndex] ?? state.chefs[0];
  const p2Chef =
    state.gameMode === 'LOCAL_COOP' && state.p2ActiveChefIndex !== null
      ? state.chefs[state.p2ActiveChefIndex] ?? null
      : null;

  const level = getLevelConfig(state.levelId);

  return {
    phase: state.phase,
    levelId: state.levelId,
    levelTitle: level.title,
    gameMode: state.gameMode,
    p1ChefName: p1Chef?.appearance.name ?? 'Marco',
    p1ChefColor: p1Chef?.appearance.accentColor ?? '#c83728',
    p2ChefName: p2Chef ? p2Chef.appearance.name : null,
    p2ChefColor: p2Chef ? p2Chef.appearance.accentColor : null,
    shiftOutcome: state.shiftOutcome,
    stats: {...state.stats},
    grinder: {...state.grinder},
    inspector: {...state.inspector},
    inspectorEnabled: state.inspectorEnabled,
    highlightInspectorHud:
      state.levelId === 3 &&
      state.inspectorEnabled &&
      state.inspector.hasArrived &&
      (state.tutorialState.inspectorIntroTimer > 0 || state.inspector.suspiciousAlertTimer > 0),
    bgmIndex: soundManager.getBgmIndex(),
    elapsedTime: state.elapsedTime,
    activeOrders,
    customers,
    ovenStation: state.stations.find((s) => s.type === 'PIZZA_OVEN') ?? null,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [campaignProgress, setCampaignProgress] = useState<CampaignProgress>(() =>
    loadCampaignProgress(),
  );
  const selectedGameModeRef = useRef<GameMode>('SINGLE_PLAYER');
  const selectedLevelRef = useRef<LevelId>(campaignProgress.unlockedLevel);
  const [selectedLevelId, setSelectedLevelId] = useState<LevelId>(campaignProgress.unlockedLevel);

  const gameStateRef = useRef<GameState>(
    createInitialGameState(
      'START_SCREEN',
      selectedGameModeRef.current,
      selectedLevelRef.current,
    ),
  );
  const p1InputRef = useRef<InputState>({up: false, down: false, left: false, right: false});
  const p2InputRef = useRef<InputState>({up: false, down: false, left: false, right: false});

  const [hud, setHud] = useState<HudSnapshot>(() => extractHudSnapshot(gameStateRef.current));
  const [sessionKey, setSessionKey] = useState(0);
  const [muted, setMuted] = useState(false);

  const syncHud = useCallback(() => {
    setHud(extractHudSnapshot(gameStateRef.current));
  }, []);

  const resetInputs = useCallback(() => {
    p1InputRef.current.up = false;
    p1InputRef.current.down = false;
    p1InputRef.current.left = false;
    p1InputRef.current.right = false;
    p2InputRef.current.up = false;
    p2InputRef.current.down = false;
    p2InputRef.current.left = false;
    p2InputRef.current.right = false;
  }, []);

  const syncAudioLoops = useCallback((dt = 0) => {
    const state = gameStateRef.current;
    const ovenActive = state.stations.some(
      (s) => s.type === 'PIZZA_OVEN' && s.pizza?.bakeState === 'BAKING',
    );
    soundManager.syncLoops({
      isPlaying: state.phase === 'PLAYING',
      isPaused: state.phase === 'PAUSED',
      grinderActive: state.grinder.status === 'WORKING',
      ovenActive,
      dt,
    });
  }, []);

  const handleSelectGameMode = useCallback(
    (mode: GameMode) => {
      selectedGameModeRef.current = mode;
      setGameMode(gameStateRef.current, mode);
      resetInputs();
      syncHud();
    },
    [resetInputs, syncHud],
  );

  const hasMultipleLevelsAvailable = campaignProgress.unlockedLevel > 1;

  const handleOpenLevelSelect = useCallback(() => {
    resetInputs();
    soundManager.stopMachineLoops();
    soundManager.unlock();
    if (campaignProgress.unlockedLevel <= 1) {
      selectedLevelRef.current = 1;
      setSelectedLevelId(1);
      gameStateRef.current = createInitialGameState(
        'PLAYING',
        selectedGameModeRef.current,
        1,
      );
    } else {
      gameStateRef.current = createInitialGameState(
        'LEVEL_SELECT',
        selectedGameModeRef.current,
        selectedLevelRef.current,
      );
    }
    setSessionKey((k) => k + 1);
    syncAudioLoops(0);
    syncHud();
  }, [campaignProgress.unlockedLevel, resetInputs, syncAudioLoops, syncHud]);

  const handleSelectLevel = useCallback(
    (levelId: LevelId) => {
      selectedLevelRef.current = levelId;
      setSelectedLevelId(levelId);
      if (gameStateRef.current.phase === 'LEVEL_SELECT') {
        gameStateRef.current = createInitialGameState(
          'LEVEL_SELECT',
          selectedGameModeRef.current,
          levelId,
        );
      }
      syncHud();
    },
    [syncHud],
  );

  const handleStartLevel = useCallback(
    (levelId: LevelId = selectedLevelRef.current) => {
      selectedLevelRef.current = levelId;
      setSelectedLevelId(levelId);
      resetInputs();
      soundManager.stopMachineLoops();
      soundManager.unlock();
      gameStateRef.current = createInitialGameState(
        'PLAYING',
        selectedGameModeRef.current,
        levelId,
      );
      setSessionKey((k) => k + 1);
      syncAudioLoops(0);
      syncHud();
    },
    [resetInputs, syncAudioLoops, syncHud],
  );

  const handleStartFromTitle = useCallback(
    (mode: GameMode) => {
      selectedGameModeRef.current = mode;
      if (campaignProgress.unlockedLevel <= 1) {
        handleStartLevel(1);
      } else {
        handleOpenLevelSelect();
      }
    },
    [campaignProgress.unlockedLevel, handleOpenLevelSelect, handleStartLevel],
  );

  const handleNextLevel = useCallback(() => {
    const current = gameStateRef.current.levelId;
    if (current < 3) {
      handleStartLevel((current + 1) as LevelId);
    }
  }, [handleStartLevel]);

  const handleReturnToTitle = useCallback(() => {
    resetInputs();
    soundManager.stopMachineLoops();
    gameStateRef.current = createInitialGameState(
      'START_SCREEN',
      selectedGameModeRef.current,
      selectedLevelRef.current,
    );
    setSessionKey((k) => k + 1);
    syncAudioLoops(0);
    syncHud();
  }, [resetInputs, syncAudioLoops, syncHud]);

  const handleTogglePause = useCallback(() => {
    const st = gameStateRef.current;
    if (st.phase === 'PLAYING') {
      st.phase = 'PAUSED';
      resetInputs();
      syncAudioLoops();
      syncHud();
    } else if (st.phase === 'PAUSED') {
      soundManager.unlock();
      st.phase = 'PLAYING';
      syncAudioLoops();
      syncHud();
    }
  }, [resetInputs, syncAudioLoops, syncHud]);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    soundManager.muted = next;
    if (!next) {
      soundManager.unlock();
    }
    setMuted(next);
  }, [muted]);

  const handleToggleInspector = useCallback(() => {
    const st = gameStateRef.current;
    setInspectorEnabled(st, !st.inspectorEnabled);
    syncHud();
  }, [syncHud]);

  const handleSelectBgmTrack = useCallback(
    (trackIndex: number) => {
      soundManager.unlock();
      soundManager.selectBgmTrack(trackIndex);
      syncHud();
    },
    [syncHud],
  );

  const handleSelectChef = useCallback(
    (index: number) => {
      if (switchActiveChef(gameStateRef.current, index)) {
        syncHud();
      }
    },
    [syncHud],
  );

  // Keyboard controls (Single Player + Local 2-Player Co-op)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const state = gameStateRef.current;
      const isCoop = state.gameMode === 'LOCAL_COOP';

      if (code === 'KeyW' || (!isCoop && code === 'ArrowUp')) {
        p1InputRef.current.up = true;
      } else if (code === 'KeyS' || (!isCoop && code === 'ArrowDown')) {
        p1InputRef.current.down = true;
      } else if (code === 'KeyA' || (!isCoop && code === 'ArrowLeft')) {
        p1InputRef.current.left = true;
      } else if (code === 'KeyD' || (!isCoop && code === 'ArrowRight')) {
        p1InputRef.current.right = true;
      } else if (code === 'KeyI') {
        p2InputRef.current.up = true;
      } else if (code === 'KeyK') {
        p2InputRef.current.down = true;
      } else if (code === 'KeyJ') {
        p2InputRef.current.left = true;
      } else if (code === 'KeyL') {
        p2InputRef.current.right = true;
      } else if (!isCoop && (code === 'Digit1' || code === 'Numpad1')) {
        if (!e.repeat && state.phase === 'PLAYING') {
          handleSelectChef(0);
        }
      } else if (!isCoop && (code === 'Digit2' || code === 'Numpad2')) {
        if (!e.repeat && state.phase === 'PLAYING') {
          handleSelectChef(1);
        }
      } else if (!isCoop && (code === 'Digit3' || code === 'Numpad3')) {
        if (!e.repeat && state.phase === 'PLAYING') {
          handleSelectChef(2);
        }
      } else if (isCoop && code === 'KeyQ') {
        if (!e.repeat && state.phase === 'PLAYING') {
          if (swapPlayerChef(state, 1)) {
            syncHud();
          }
        }
      } else if (isCoop && code === 'KeyU') {
        if (!e.repeat && state.phase === 'PLAYING') {
          if (swapPlayerChef(state, 2)) {
            syncHud();
          }
        }
      } else if (code === 'KeyE' || (!isCoop && code === 'Space')) {
        if (state.phase === 'PLAYING') {
          e.preventDefault();
          if (!e.repeat) {
            handleChefInteract(state, state.activeChefIndex);
            syncHud();
          }
        }
      } else if (isCoop && code === 'KeyO') {
        if (state.phase === 'PLAYING') {
          e.preventDefault();
          if (!e.repeat && state.p2ActiveChefIndex !== null) {
            handleChefInteract(state, state.p2ActiveChefIndex);
            syncHud();
          }
        }
      } else if (code === 'Escape' || code === 'KeyP') {
        if (!e.repeat && (state.phase === 'PLAYING' || state.phase === 'PAUSED')) {
          handleTogglePause();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') {
        p1InputRef.current.up = false;
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        p1InputRef.current.down = false;
      } else if (code === 'KeyA' || code === 'ArrowLeft') {
        p1InputRef.current.left = false;
      } else if (code === 'KeyD' || code === 'ArrowRight') {
        p1InputRef.current.right = false;
      } else if (code === 'KeyI') {
        p2InputRef.current.up = false;
      } else if (code === 'KeyK') {
        p2InputRef.current.down = false;
      } else if (code === 'KeyJ') {
        p2InputRef.current.left = false;
      } else if (code === 'KeyL') {
        p2InputRef.current.right = false;
      }
    };

    const onBlur = () => resetInputs();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleSelectChef, handleTogglePause, resetInputs, syncHud]);

  // Preload looping audio tracks and unlock on first user interaction
  useEffect(() => {
    soundManager.preloadLoops();
    syncAudioLoops(0);
    const handleUnlock = () => {
      soundManager.unlock();
    };
    window.addEventListener('pointerdown', handleUnlock);
    window.addEventListener('keydown', handleUnlock);
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
      soundManager.stopAllLoops();
    };
  }, [syncAudioLoops]);

  // Fixed-timestep friendly animation loop driving simulation + pixel renderer
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudAccumulator = 0;

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const state = gameStateRef.current;
      const prevPhase = state.phase;

      updateGameState(state, dt, p1InputRef.current, p2InputRef.current);

      // Persist campaign completion when winning a level
      if (
        prevPhase !== 'SHIFT_RESULTS' &&
        state.phase === 'SHIFT_RESULTS' &&
        state.shiftOutcome === 'SURVIVED' &&
        state.stats.moneyEarned >= state.stats.targetMoney
      ) {
        const completedLevelId = state.levelId;
        setCampaignProgress((prev) => {
          const next = markLevelCompleted(prev, completedLevelId);
          saveCampaignProgress(next);
          return next;
        });
      }

      // Flush sound events
      if (state.pendingSounds.length > 0) {
        for (const snd of state.pendingSounds) {
          soundManager.play(snd);
        }
        state.pendingSounds.length = 0;
      }

      syncAudioLoops(dt);

      // Render isometric pixel-art canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          renderGameCanvas(ctx, state);
        }
      }

      // Throttle React HUD snapshots (~12 Hz + immediate on phase transitions)
      hudAccumulator += dt;
      if (hudAccumulator >= 0.08 || state.phase !== prevPhase) {
        hudAccumulator = 0;
        setHud(extractHudSnapshot(state));
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [syncAudioLoops]);

  return (
    <div className="h-screen w-screen bg-[#1c1311] text-[#fdf6e9] flex flex-col overflow-hidden">
      <GameHudTop
        phase={hud.phase}
        levelId={hud.levelId}
        levelTitle={hud.levelTitle}
        gameMode={hud.gameMode}
        p1ChefName={hud.p1ChefName}
        p1ChefColor={hud.p1ChefColor}
        p2ChefName={hud.p2ChefName}
        p2ChefColor={hud.p2ChefColor}
        stats={hud.stats}
        grinder={hud.grinder}
        inspector={hud.inspector}
        inspectorEnabled={hud.inspectorEnabled}
        highlightInspectorHud={hud.highlightInspectorHud}
        elapsedTime={hud.elapsedTime}
        ovenStation={hud.ovenStation}
        muted={muted}
        onToggleMute={handleToggleMute}
        onTogglePause={handleTogglePause}
        onRestart={() => handleStartLevel(hud.levelId)}
      />

      {/* Centered Isometric Pizzeria Stage */}
      <main className="relative flex-1 min-h-0 w-full flex items-center justify-center px-3 py-2">
        <div className="relative w-full h-full flex items-center justify-center">
          <canvas
            ref={canvasRef}
            width={ISO_CONFIG.CANVAS_W}
            height={ISO_CONFIG.CANVAS_H}
            className="pixel-canvas w-full h-full object-contain"
          />

          {/* Overcooked-inspired horizontal Order Tickets pinned in top-left */}
          {hud.phase !== 'START_SCREEN' && hud.phase !== 'LEVEL_SELECT' && (
            <OrderTicketsBar
              key={sessionKey}
              activeOrders={hud.activeOrders}
              customers={hud.customers}
            />
          )}

          {hud.phase === 'START_SCREEN' && (
            <StartScreen onSelectModeAndPlay={handleStartFromTitle} />
          )}

          {hud.phase === 'LEVEL_SELECT' && hasMultipleLevelsAvailable && (
            <LevelSelectScreen
              progress={campaignProgress}
              selectedLevelId={selectedLevelId}
              gameMode={hud.gameMode}
              onSelectLevel={handleSelectLevel}
              onStartLevel={handleStartLevel}
              onBack={handleReturnToTitle}
            />
          )}

          {hud.phase === 'PAUSED' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#1c1311]/75 backdrop-blur-[1px] p-4">
              <div className="bg-[#281b17] border-2 border-[#4d352c] p-5 text-center w-80 max-h-[calc(100vh-2rem)] overflow-y-auto shadow-2xl">
                <h2 className="font-pixel text-2xl font-bold mb-1.5">Shift Paused</h2>
                <p className="text-xs text-[#c9b097] mb-3.5">Press P or Escape to resume.</p>

                <div className="mb-3 p-3 bg-[#1e1411] border border-[#422c24] text-left">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#a98e77] mb-2">
                    Game Mode
                  </div>
                  <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Pause menu game mode">
                    <button
                      type="button"
                      aria-pressed={hud.gameMode === 'SINGLE_PLAYER'}
                      onClick={() => handleSelectGameMode('SINGLE_PLAYER')}
                      className={`py-1.5 px-2 text-xs font-pixel font-semibold border transition-colors cursor-pointer ${
                        hud.gameMode === 'SINGLE_PLAYER'
                          ? 'bg-[#c83728] text-[#fdf6e9] border-[#e86050]'
                          : 'bg-[#362520] hover:bg-[#45302a] text-[#c9b097] border-[#593f36]'
                      }`}
                    >
                      Single Player
                    </button>
                    <button
                      type="button"
                      aria-pressed={hud.gameMode === 'LOCAL_COOP'}
                      onClick={() => handleSelectGameMode('LOCAL_COOP')}
                      className={`py-1.5 px-2 text-xs font-pixel font-semibold border transition-colors cursor-pointer ${
                        hud.gameMode === 'LOCAL_COOP'
                          ? 'bg-[#c83728] text-[#fdf6e9] border-[#e86050]'
                          : 'bg-[#362520] hover:bg-[#45302a] text-[#c9b097] border-[#593f36]'
                      }`}
                    >
                      Local Co-op
                    </button>
                  </div>
                </div>

                <div className="mb-3 p-3 bg-[#1e1411] border border-[#422c24] text-left">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#a98e77] mb-2">
                    Controls
                  </div>
                  {hud.gameMode === 'SINGLE_PLAYER' ? (
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[#c9b097]">Move</span>
                        <span className="font-mono-tabular font-semibold text-[#fdf6e9]">WASD / Arrows</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[#c9b097]">Interact</span>
                        <span className="font-mono-tabular font-semibold text-[#fdf6e9]">E / Space</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[#c9b097]">Switch Chef</span>
                        <span className="font-mono-tabular font-semibold text-[#fdf6e9]">1 / 2 / 3</span>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[#c9b097]">Pause</span>
                        <span className="font-mono-tabular font-semibold text-[#fdf6e9]">P / Esc</span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#ffd43b] font-semibold">P1 ({hud.p1ChefName})</span>
                        <span className="font-mono-tabular text-[#fdf6e9]">WASD · Q · E</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#38bdf8] font-semibold">
                          P2 ({hud.p2ChefName ?? '—'})
                        </span>
                        <span className="font-mono-tabular text-[#fdf6e9]">IJKL · U · O</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#c9b097]">Pause</span>
                        <span className="font-mono-tabular font-semibold text-[#fdf6e9]">P / Esc</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mb-4 p-3 bg-[#1e1411] border border-[#422c24] text-left space-y-2.5">
                  <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#a98e77]">
                    Debug
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#e6d5c3]">Health Inspector</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={hud.inspectorEnabled}
                      onClick={handleToggleInspector}
                      className={`px-2.5 py-1 text-xs font-mono-tabular font-bold border transition-colors cursor-pointer ${
                        hud.inspectorEnabled
                          ? 'bg-[#2f6e3c] hover:bg-[#388247] text-[#fdf6e9] border-[#4ca65f]'
                          : 'bg-[#362520] hover:bg-[#45302a] text-[#c9b097] border-[#593f36]'
                      }`}
                    >
                      {hud.inspectorEnabled ? 'ON' : 'OFF'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#e6d5c3]">Music Track</span>
                    <div className="flex items-center gap-1" role="group" aria-label="Background music track">
                      {[0, 1, 2, 3].map((trackIdx) => {
                        const isSelected = hud.bgmIndex === trackIdx;
                        return (
                          <button
                            key={trackIdx}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => handleSelectBgmTrack(trackIdx)}
                            className={`w-7 py-1 text-xs font-mono-tabular font-bold border transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#c83728] text-[#fdf6e9] border-[#e86050]'
                                : 'bg-[#362520] hover:bg-[#45302a] text-[#c9b097] border-[#593f36]'
                            }`}
                          >
                            {trackIdx + 1}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={handleTogglePause}
                    className="w-full py-2 px-4 bg-[#c83728] hover:bg-[#d94434] text-[#fdf6e9] font-pixel text-base font-semibold border border-[#8f2217] cursor-pointer"
                  >
                    Resume Shift
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStartLevel(hud.levelId)}
                    className="w-full py-2 px-4 bg-[#362520] hover:bg-[#45302a] text-[#fdf6e9] font-pixel text-base border border-[#593f36] cursor-pointer"
                  >
                    Restart Level
                  </button>
                  {hasMultipleLevelsAvailable && (
                    <button
                      type="button"
                      onClick={handleOpenLevelSelect}
                      className="w-full py-2 px-4 bg-[#362520] hover:bg-[#45302a] text-[#fdf6e9] font-pixel text-base border border-[#593f36] cursor-pointer"
                    >
                      Level Select
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleReturnToTitle}
                    className="w-full py-2 px-4 bg-[#362520] hover:bg-[#45302a] text-[#fdf6e9] font-pixel text-base border border-[#593f36] cursor-pointer"
                  >
                    Title Screen
                  </button>
                </div>
              </div>
            </div>
          )}

          {hud.phase === 'SHIFT_RESULTS' && (
            <ResultsModal
              levelId={hud.levelId}
              levelTitle={hud.levelTitle}
              stats={hud.stats}
              shiftOutcome={hud.shiftOutcome}
              discoveryReason={hud.inspector.discoveryReason}
              hasNextLevel={hud.levelId < 3}
              showLevelSelect={hasMultipleLevelsAvailable}
              onNextLevel={handleNextLevel}
              onRestart={() => handleStartLevel(hud.levelId)}
              onLevelSelect={handleOpenLevelSelect}
              onReturnToTitle={handleReturnToTitle}
            />
          )}
        </div>
      </main>
    </div>
  );
}
