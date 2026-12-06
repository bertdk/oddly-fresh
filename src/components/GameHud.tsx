import {Pause, Play, RotateCcw, Volume2, VolumeX} from 'lucide-react';
import {GAME_CONFIG} from '../game/config';
import {
  GameMode,
  GamePhase,
  GrinderState,
  InspectorEntity,
  LevelId,
  ShiftStats,
  StationEntity,
} from '../game/types';

interface GameHudTopProps {
  phase: GamePhase;
  levelId: LevelId;
  levelTitle: string;
  gameMode: GameMode;
  p1ChefName: string;
  p1ChefColor: string;
  p2ChefName: string | null;
  p2ChefColor: string | null;
  stats: ShiftStats;
  grinder: GrinderState;
  inspector: InspectorEntity;
  inspectorEnabled: boolean;
  highlightInspectorHud?: boolean;
  elapsedTime: number;
  ovenStation: StationEntity | null;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
}

function formatTime(totalSeconds: number): string {
  const ceil = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(ceil / 60);
  const s = ceil % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function GameHudTop({
  phase,
  levelId,
  levelTitle,
  gameMode,
  p1ChefName,
  p1ChefColor,
  p2ChefName,
  p2ChefColor,
  stats,
  grinder,
  inspector,
  inspectorEnabled,
  highlightInspectorHud,
  elapsedTime,
  ovenStation,
  muted,
  onToggleMute,
  onTogglePause,
  onRestart,
}: GameHudTopProps) {
  const targetReached = stats.moneyEarned >= stats.targetMoney;
  const isLowTime = stats.timeRemainingSec <= 20 && phase === 'PLAYING';
  const ovenPizza = ovenStation?.pizza ?? null;

  const inspectorEtaSec = Math.max(0, inspector.nextArrivalSec - elapsedTime);
  const inspectorPatienceRatio =
    inspector.maxPatience > 0
      ? Math.min(1, Math.max(0, inspector.patience / inspector.maxPatience))
      : 0;
  const inspectorPatiencePct = Math.round(inspectorPatienceRatio * 100);

  let inspectorStateLabel = 'Normal';
  let inspectorTextColor = 'text-[#8ce99a]';
  let inspectorBarColor = '#51cf66';
  let inspectorBadgeBg = 'bg-[#213a26] border-[#3b6e44]';

  if (inspector.behaviorState === 'DISCOVERY') {
    inspectorStateLabel = 'Busted!';
    inspectorTextColor = 'text-[#ff8787]';
    inspectorBarColor = '#ff4d4d';
    inspectorBadgeBg = 'bg-[#5c1b17] border-[#b83227]';
  } else if (inspector.visitOutcome === 'SATISFIED') {
    inspectorStateLabel = 'Satisfied';
    inspectorTextColor = 'text-[#8ce99a]';
    inspectorBarColor = '#51cf66';
    inspectorBadgeBg = 'bg-[#213a26] border-[#3b6e44]';
  } else if (inspector.visitOutcome === 'FAILED_INSPECTION') {
    inspectorStateLabel = 'Upset';
    inspectorTextColor = 'text-[#ffa94d]';
    inspectorBarColor = '#ff6b6b';
    inspectorBadgeBg = 'bg-[#4f2814] border-[#b8561e]';
  } else if (
    inspector.patience <= 0 ||
    inspector.behaviorState === 'SUSPICIOUS' ||
    inspector.behaviorState === 'INVESTIGATING'
  ) {
    inspectorStateLabel = 'Suspicious';
    inspectorTextColor = 'text-[#ff6b6b]';
    inspectorBarColor = '#ff4d4d';
    inspectorBadgeBg = 'bg-[#521e1b] border-[#b83227]';
  } else if (inspectorPatienceRatio < GAME_CONFIG.INSPECTOR_IMPATIENT_THRESHOLD_RATIO) {
    inspectorStateLabel = 'Impatient';
    inspectorTextColor = 'text-[#ffa94d]';
    inspectorBarColor = '#ffa94d';
    inspectorBadgeBg = 'bg-[#4a2e12] border-[#b86f1e]';
  }

  return (
    <header className="w-full max-w-[1360px] mx-auto px-5 py-2.5 border-b border-[#3a2721]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Zone 1: Brand + Shift Metrics */}
        <div className="flex items-center gap-6">
          <div className="flex items-baseline gap-2.5 shrink-0">
            <div className="font-pixel text-2xl font-bold text-[#fdf6e9] tracking-tight whitespace-nowrap">
              Oddly Fresh
            </div>
            {phase !== 'START_SCREEN' && phase !== 'LEVEL_SELECT' && (
              <span className="font-mono-tabular text-xs font-semibold text-[#e0b887] whitespace-nowrap">
                Lv {levelId} · {levelTitle}
              </span>
            )}
          </div>

          <div className="flex items-center gap-5 text-sm">
            <div>
              <div className="text-[11px] text-[#a98e77]">Shift Timer</div>
              <div
                className={`font-mono-tabular text-lg font-bold leading-tight ${
                  isLowTime ? 'text-[#ff7b6b]' : 'text-[#fdf6e9]'
                }`}
              >
                {formatTime(stats.timeRemainingSec)}
              </div>
            </div>

            <div className="h-7 w-px bg-[#3d2a23]" />

            <div>
              <div className="text-[11px] text-[#a98e77]">Earnings / Goal</div>
              <div className="font-mono-tabular text-lg font-bold leading-tight">
                <span className={targetReached ? 'text-[#8ce99a]' : 'text-[#ffd43b]'}>
                  ${stats.moneyEarned}
                </span>
                <span className="text-[#8f7662] text-sm font-medium"> / ${stats.targetMoney}</span>
              </div>
            </div>

            <div className="h-7 w-px bg-[#3d2a23]" />

            <div>
              <div className="text-[11px] text-[#a98e77]">Served</div>
              <div className="font-mono-tabular text-lg font-bold text-[#fdf6e9] leading-tight">
                {stats.customersServed}
              </div>
            </div>

            <div className="h-7 w-px bg-[#3d2a23]" />

            <div className="min-w-[116px]">
              {!inspectorEnabled ? (
                <>
                  <div className="text-[11px] text-[#a98e77]">Inspector</div>
                  <div className="font-mono-tabular text-sm font-semibold text-[#8f7662] leading-tight">
                    Off
                  </div>
                </>
              ) : !inspector.hasArrived ? (
                <>
                  <div className="text-[11px] text-[#a98e77]">Inspector</div>
                  <div
                    className={`font-mono-tabular text-lg font-bold leading-tight ${
                      inspectorEtaSec <= 10 ? 'text-[#ffd43b]' : 'text-[#9ec5fe]'
                    }`}
                  >
                    {formatTime(inspectorEtaSec)}
                  </div>
                </>
              ) : (
                <div
                  className={`flex flex-col gap-1.5 p-1 -m-1 transition-all ${
                    highlightInspectorHud
                      ? 'border border-[#ffd43b] bg-[#ffd43b]/15 shadow-[0_0_12px_rgba(255,212,59,0.5)] animate-pulse'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#a98e77]">Inspector</span>
                    <span
                      className={`px-1.5 py-px border text-[10px] font-bold uppercase tracking-wide leading-tight ${inspectorBadgeBg} ${inspectorTextColor}`}
                    >
                      {inspectorStateLabel}
                    </span>
                  </div>
                  <div
                    className="relative h-2 w-28 bg-[#1e1411] border border-[#4d352c] overflow-hidden"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={inspectorPatiencePct}
                    aria-label={`Inspector patience (${inspectorStateLabel})`}
                  >
                    <div
                      className="h-full transition-[width,background-color] duration-100"
                      style={{
                        width: `${inspectorPatiencePct}%`,
                        backgroundColor: inspectorBarColor,
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 left-1/2 w-px bg-[#1c1311]/70"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Zone 2: Player Chef Assignments (Co-op) + Machine Status + Controls */}
        <div className="flex items-center gap-3">
          {gameMode === 'LOCAL_COOP' &&
            phase !== 'START_SCREEN' &&
            phase !== 'LEVEL_SELECT' && (
            <div className="flex items-center gap-2 text-xs">
              <div className="flex items-center gap-1.5 px-2 py-1 bg-[#281b17] border border-[#5c4820]">
                <span className="font-mono-tabular font-bold text-[#ffd43b]">P1</span>
                <span
                  className="w-2 h-2 inline-block shrink-0"
                  style={{backgroundColor: p1ChefColor}}
                  aria-hidden="true"
                />
                <span className="text-[#fdf6e9] font-medium">{p1ChefName}</span>
              </div>
              {p2ChefName && (
                <div className="flex items-center gap-1.5 px-2 py-1 bg-[#281b17] border border-[#1d4c63]">
                  <span className="font-mono-tabular font-bold text-[#38bdf8]">P2</span>
                  <span
                    className="w-2 h-2 inline-block shrink-0"
                    style={{backgroundColor: p2ChefColor ?? '#38bdf8'}}
                    aria-hidden="true"
                  />
                  <span className="text-[#fdf6e9] font-medium">{p2ChefName}</span>
                </div>
              )}
            </div>
          )}

          {(ovenPizza?.bakeState === 'BAKING' ||
            ovenPizza?.bakeState === 'COOKED' ||
            grinder.status === 'LOADED' ||
            grinder.status === 'WORKING') && (
            <div className="hidden xl:flex items-center gap-2 text-xs text-[#c9b097]">
              {ovenPizza?.bakeState === 'BAKING' ? (
                <span className="font-mono-tabular text-[#ffb703] font-semibold">
                  Oven {Math.round(ovenPizza.bakeProgress * 100)}%
                </span>
              ) : ovenPizza?.bakeState === 'COOKED' ? (
                <span className="font-mono-tabular text-[#8ce99a] font-semibold">Oven Ready</span>
              ) : null}

              {grinder.status === 'LOADED' ? (
                <span className="font-mono-tabular text-[#ffd43b] font-semibold">Grinder Ready</span>
              ) : grinder.status === 'WORKING' ? (
                <span className="font-mono-tabular text-[#f2b84b] font-semibold">
                  Grinding {Math.round(grinder.progress * 100)}%
                </span>
              ) : null}
            </div>
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? 'Unmute audio' : 'Mute audio'}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="p-2 bg-[#281b17] hover:bg-[#382621] border border-[#4d352c] text-[#e6d5c3] transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {phase === 'PLAYING' || phase === 'PAUSED' ? (
              <button
                type="button"
                onClick={onTogglePause}
                title={phase === 'PAUSED' ? 'Resume shift' : 'Pause shift'}
                aria-label={phase === 'PAUSED' ? 'Resume shift' : 'Pause shift'}
                className="p-2 bg-[#281b17] hover:bg-[#382621] border border-[#4d352c] text-[#e6d5c3] transition-colors cursor-pointer"
              >
                {phase === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
            ) : null}

            <button
              type="button"
              onClick={onRestart}
              title="Restart shift"
              aria-label="Restart shift"
              className="p-2 bg-[#281b17] hover:bg-[#382621] border border-[#4d352c] text-[#e6d5c3] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
