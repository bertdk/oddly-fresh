import {ArrowLeft, CheckCircle2, Lock, Play, ShieldAlert} from 'lucide-react';
import {isLevelCompleted, isLevelUnlocked} from '../game/campaign';
import {RECIPES} from '../game/config';
import {getLevelConfig, LEVEL_ORDER} from '../game/levels';
import {CampaignProgress, GameMode, LevelId} from '../game/types';

interface LevelSelectScreenProps {
  progress: CampaignProgress;
  selectedLevelId: LevelId;
  gameMode: GameMode;
  onSelectLevel: (levelId: LevelId) => void;
  onStartLevel: (levelId: LevelId) => void;
  onBack: () => void;
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function LevelSelectScreen({
  progress,
  selectedLevelId,
  gameMode,
  onSelectLevel,
  onStartLevel,
  onBack,
}: LevelSelectScreenProps) {
  const selectedUnlocked = isLevelUnlocked(progress, selectedLevelId);
  const selectedCompleted = isLevelCompleted(progress, selectedLevelId);
  const activeLevelId: LevelId = selectedUnlocked ? selectedLevelId : 1;

  return (
    <div
      data-menu-overlay="true"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#1c1311]/82 backdrop-blur-[2px] p-4"
    >
      <div className="w-full max-w-2xl max-h-[calc(100vh-2rem)] overflow-y-auto bg-[#281b17] border-2 border-[#4d352c] shadow-2xl p-6 text-[#fdf6e9]">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#e0b887]">
              {gameMode === 'LOCAL_COOP' ? 'Local Co-op' : 'Single Player'} · Campaign
            </div>
            <h2 className="font-pixel text-3xl font-bold tracking-tight leading-none">
              Select Level
            </h2>
          </div>

          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#362520] hover:bg-[#45302a] border border-[#593f36] text-xs font-pixel text-[#e6d5c3] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Title</span>
          </button>
        </div>

        {/* Level cards */}
        <div className="space-y-2.5 mb-5">
          {LEVEL_ORDER.map((id) => {
            const cfg = getLevelConfig(id);
            const unlocked = isLevelUnlocked(progress, id);
            const completed = isLevelCompleted(progress, id);
            const isSelected = activeLevelId === id;
            const recipeLabels = cfg.allowedRecipes
              .map((rid) => RECIPES[rid]?.name ?? rid)
              .join(' · ');

            return (
              <button
                key={id}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelectLevel(id)}
                className={`w-full text-left p-3.5 border-2 transition-colors ${
                  !unlocked
                    ? 'bg-[#1a110f]/80 border-[#33221c] text-[#7a6453] cursor-not-allowed opacity-75'
                    : isSelected
                      ? 'bg-[#33221c] border-[#ffd43b] text-[#fdf6e9] cursor-pointer'
                      : 'bg-[#1e1411] hover:bg-[#2a1d19] border-[#432d25] text-[#fdf6e9] cursor-pointer'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-mono-tabular text-xs font-bold uppercase tracking-wider text-[#e0b887]">
                        Level {cfg.id}
                      </span>
                      {cfg.inspectorEnabled && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-px bg-[#4a1e1a] border border-[#8f342b] text-[10px] font-mono-tabular text-[#ff9c91]">
                          <ShieldAlert className="w-2.5 h-2.5" />
                          Inspector
                        </span>
                      )}
                    </div>
                    <div className="font-pixel text-lg font-bold leading-tight">{cfg.title}</div>
                    <p className="text-xs text-[#c9b097] mt-0.5">{cfg.subtitle}</p>
                  </div>

                  <div className="shrink-0">
                    {!unlocked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#261a16] border border-[#3d2922] text-[11px] font-mono-tabular text-[#8f7662]">
                        <Lock className="w-3 h-3" />
                        Locked
                      </span>
                    ) : completed ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#213a26] border border-[#3b6e44] text-[11px] font-mono-tabular text-[#8ce99a]">
                        <CheckCircle2 className="w-3 h-3" />
                        Completed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#3f2c1a] border border-[#b8862d] text-[11px] font-mono-tabular text-[#ffd43b]">
                        Unlocked
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2.5 pt-2 border-t border-[#3a2721] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#b89f87]">
                  <span>
                    Shift {formatDuration(cfg.shiftDurationSec)} · Goal ${cfg.targetMoney}
                  </span>
                  <span>{recipeLabels}</span>
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-gamepad-default="true"
          onClick={() => onStartLevel(activeLevelId)}
          className="w-full flex items-center justify-center gap-2 bg-[#c83728] hover:bg-[#d94434] active:translate-y-px text-[#fdf6e9] font-pixel text-lg font-semibold py-3 px-5 border border-[#8f2217] transition-colors cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>
            {selectedCompleted ? `Replay Level ${activeLevelId}` : `Start Level ${activeLevelId}`}
          </span>
        </button>
      </div>
    </div>
  );
}
