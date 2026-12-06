import {ArrowRight, CheckCircle2, Home, LayoutGrid, RotateCcw, ShieldAlert, Trophy, XCircle} from 'lucide-react';
import {LevelId, ShiftOutcome, ShiftStats} from '../game/types';

interface ResultsModalProps {
  levelId: LevelId;
  levelTitle: string;
  stats: ShiftStats;
  shiftOutcome: ShiftOutcome;
  discoveryReason: string | null;
  hasNextLevel: boolean;
  showLevelSelect: boolean;
  onNextLevel?: () => void;
  onRestart: () => void;
  onLevelSelect: () => void;
  onReturnToTitle: () => void;
}

export function ResultsModal({
  levelId,
  levelTitle,
  stats,
  shiftOutcome,
  discoveryReason,
  hasNextLevel,
  showLevelSelect,
  onNextLevel,
  onRestart,
  onLevelSelect,
  onReturnToTitle,
}: ResultsModalProps) {
  const isDiscovered = shiftOutcome === 'DISCOVERED';
  const reachedTarget = stats.moneyEarned >= stats.targetMoney;
  const levelWon = !isDiscovered && reachedTarget;
  const campaignCompleted = levelWon && !hasNextLevel;

  return (
    <div
      data-menu-overlay="true"
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#1c1311]/85 backdrop-blur-[2px] p-6"
    >
      <div
        className={`w-full max-w-md bg-[#281b17] border-2 shadow-2xl p-7 text-[#fdf6e9] ${
          isDiscovered ? 'border-[#b83227]' : levelWon ? 'border-[#4ca65f]' : 'border-[#4d352c]'
        }`}
      >
        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#e0b887] mb-1">
          Level {levelId} · {levelTitle}
        </div>

        <div className="flex items-center gap-2.5 mb-2">
          {isDiscovered ? (
            <ShieldAlert className="w-6 h-6 text-[#ff6b6b] shrink-0" />
          ) : campaignCompleted ? (
            <Trophy className="w-6 h-6 text-[#ffd43b] shrink-0" />
          ) : levelWon ? (
            <CheckCircle2 className="w-6 h-6 text-[#8ce99a] shrink-0" />
          ) : (
            <XCircle className="w-6 h-6 text-[#ffd43b] shrink-0" />
          )}
          <h2 className="font-pixel text-3xl font-bold tracking-tight">
            {isDiscovered
              ? 'Level Failed — Secret Discovered'
              : campaignCompleted
                ? 'Campaign Complete!'
                : levelWon
                  ? 'Level Complete'
                  : 'Level Failed — Short of Target'}
          </h2>
        </div>

        <p className="text-sm text-[#d4bfa9] mb-6">
          {isDiscovered
            ? discoveryReason
              ? `The Health Inspector shut down the pizzeria: ${discoveryReason.toLowerCase()}.`
              : 'The Health Inspector uncovered the restaurant’s secret operation.'
            : campaignCompleted
              ? 'You beat all three levels, passed the inspection, and kept the pizzeria thriving!'
              : levelWon
                ? `Shift goal met! Level ${levelId + 1} is now unlocked.`
                : `Time ran out before reaching the $${stats.targetMoney} target. Retry to unlock the next level.`}
        </p>

        <div className="bg-[#1e1411] border border-[#3d2922] divide-y divide-[#33221c] mb-6">
          <div className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-[#c9b097]">Customers Served</span>
            <span className="font-mono-tabular font-bold text-[#fdf6e9]">{stats.customersServed}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-[#c9b097]">Money Earned</span>
            <span className="font-mono-tabular font-bold text-[#ffd43b]">${stats.moneyEarned}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-[#c9b097]">Shift Target</span>
            <span className="font-mono-tabular font-semibold text-[#d4bfa9]">
              ${stats.targetMoney} · {reachedTarget ? 'Reached' : 'Missed'}
            </span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-[#c9b097]">Processed in Grinder</span>
            <span className="font-mono-tabular font-semibold text-[#d2b8ff]">{stats.customersProcessed}</span>
          </div>
          <div className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-[#c9b097]">Customers Starved</span>
            <span className="font-mono-tabular font-semibold text-[#ff9c91]">{stats.customersStarved}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {levelWon && hasNextLevel && onNextLevel && (
            <button
              type="button"
              data-gamepad-default="true"
              onClick={onNextLevel}
              className="w-full flex items-center justify-center gap-2 bg-[#c83728] hover:bg-[#d94434] text-[#fdf6e9] font-pixel text-base font-semibold py-2.5 px-4 border border-[#8f2217] transition-colors cursor-pointer"
            >
              <span>Next Level</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-gamepad-default={!(levelWon && hasNextLevel && onNextLevel) ? 'true' : undefined}
              onClick={onRestart}
              className={`flex-1 flex items-center justify-center gap-2 font-pixel text-base font-semibold py-2.5 px-4 border transition-colors cursor-pointer ${
                levelWon && hasNextLevel
                  ? 'bg-[#362520] hover:bg-[#45302a] text-[#fdf6e9] border-[#593f36]'
                  : 'bg-[#c83728] hover:bg-[#d94434] text-[#fdf6e9] border-[#8f2217]'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
              <span>{levelWon ? 'Replay Level' : 'Retry Level'}</span>
            </button>

            <button
              type="button"
              onClick={showLevelSelect ? onLevelSelect : onReturnToTitle}
              className="flex-1 flex items-center justify-center gap-2 bg-[#362520] hover:bg-[#45302a] text-[#fdf6e9] font-pixel text-base font-medium py-2.5 px-4 border border-[#593f36] transition-colors cursor-pointer"
            >
              {showLevelSelect ? <LayoutGrid className="w-4 h-4" /> : <Home className="w-4 h-4" />}
              <span>{showLevelSelect ? 'Level Select' : 'Title Screen'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
