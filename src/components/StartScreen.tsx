import {User, Users} from 'lucide-react';
import {GameMode} from '../game/types';

interface StartScreenProps {
  onSelectModeAndPlay: (mode: GameMode) => void;
}

export function StartScreen({onSelectModeAndPlay}: StartScreenProps) {
  return (
    <div
      data-menu-overlay="true"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#1c1311]/78 backdrop-blur-[2px] p-4"
    >
      <div className="w-full max-w-sm bg-[#281b17] border-2 border-[#4d352c] shadow-2xl px-7 py-8 text-center text-[#fdf6e9]">
        <div className="text-[11px] font-mono-tabular uppercase tracking-[0.2em] text-[#e0b887] mb-2">
          Night Shift Pizzeria
        </div>

        <h1 className="font-pixel text-5xl font-bold tracking-tight text-[#fdf6e9] leading-none mb-3">
          Oddly Fresh
        </h1>

        <p className="text-sm text-[#d4bfa9] leading-relaxed mb-7">
          Keep the ovens hot, the orders moving, and the pantry stocked.
        </p>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            data-gamepad-default="true"
            onClick={() => onSelectModeAndPlay('SINGLE_PLAYER')}
            className="w-full flex items-center justify-center gap-2.5 bg-[#c83728] hover:bg-[#d94434] active:translate-y-px text-[#fdf6e9] font-pixel text-lg font-semibold py-3 px-6 border border-[#8f2217] transition-colors cursor-pointer"
          >
            <User className="w-4 h-4" />
            <span>Single Player</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectModeAndPlay('LOCAL_COOP')}
            className="w-full flex items-center justify-center gap-2.5 bg-[#c83728] hover:bg-[#d94434] active:translate-y-px text-[#fdf6e9] font-pixel text-lg font-semibold py-3 px-6 border border-[#8f2217] transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span>Local Co-op</span>
          </button>
        </div>
      </div>
    </div>
  );
}
