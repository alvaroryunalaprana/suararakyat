import { OFFICES } from '../game/offices';
import { GameState, HudSnapshot, OfficeId } from '../game/types';

interface GameModalsProps {
  gameState: GameState;
  summary: HudSnapshot | null;
  onResume: () => void;
  onRestart: () => void;
  onNextOffice: (nextId: OfficeId) => void;
  onBackToTitle: () => void;
}

export function GameModals({
  gameState,
  summary,
  onResume,
  onRestart,
  onNextOffice,
  onBackToTitle,
}: GameModalsProps) {
  if (gameState !== 'PAUSED' && gameState !== 'VICTORY' && gameState !== 'GAME_OVER') {
    return null;
  }

  const currentIdx = summary ? OFFICES.findIndex((o) => o.id === summary.officeId) : -1;
  const nextOffice = currentIdx >= 0 && currentIdx < OFFICES.length - 1 ? OFFICES[currentIdx + 1] : null;
  const stars = summary ? (summary.electability >= 80 ? 3 : summary.electability >= 65 ? 2 : 1) : 1;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md bg-[#0b1120] border-2 border-amber-400 p-6 retro-shadow text-slate-100">
        {gameState === 'PAUSED' && (
          <>
            <h2 className="font-pixel text-xl text-amber-300">Campaign Paused</h2>
            <p className="text-sm text-slate-300 mt-2">
              Take a breather before returning to the campaign trail.
            </p>
            <div className="mt-4 bg-slate-900 border border-slate-700 p-3 text-xs text-slate-300 space-y-1">
              <div>Move & Jump: WASD / Arrow Keys / Space</div>
              <div>Megaphone Orasi: J or Z (converts voters & clears hoaxes)</div>
              <div>Visi-Misi Card: K or X (flips Balihos & fixes potholes)</div>
              <div>Panggung Rakyat: L or E (when Hype hits 100%)</div>
              <div>Mualaf: M or click Mualaf (+1 Reputasi, 10s cooldown)</div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onResume}
                className="retro-btn px-5 py-2.5 bg-red-600 hover:bg-red-500 border-2 border-amber-300 font-pixel text-xs text-white"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="retro-btn px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border-2 border-slate-500 font-pixel text-xs text-slate-100"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={onBackToTitle}
                className="retro-btn px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border-2 border-slate-600 font-pixel text-xs text-slate-300"
              >
                Title Menu
              </button>
            </div>
          </>
        )}

        {gameState === 'VICTORY' && summary && (
          <>
            <div className="font-pixel text-xs text-emerald-400">ELECTION VICTORY · SAH!</div>
            <h2 className="font-pixel text-2xl text-white mt-1">
              Elected {summary.officeTitle}!
            </h2>
            <div className="font-pixel text-2xl text-amber-300 mt-2 tracking-widest">
              {'★'.repeat(stars)}
              <span className="text-slate-700">{'★'.repeat(3 - stars)}</span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 bg-slate-900 border border-slate-700 p-3.5 text-xs tabular-nums">
              <div>
                <div className="text-slate-400">Final Elektabilitas</div>
                <div className="font-pixel text-lg text-emerald-400">{summary.electability}%</div>
              </div>
              <div>
                <div className="text-slate-400">Total Votes</div>
                <div className="font-pixel text-lg text-amber-300">{summary.votes.toLocaleString()}</div>
              </div>
              <div>
                <div className="text-slate-400">Voters Won</div>
                <div className="font-pixel text-sm text-white">{summary.votersConverted} Citizens</div>
              </div>
              <div>
                <div className="text-slate-400">Balihos Flipped</div>
                <div className="font-pixel text-sm text-white">{summary.balihosFlipped} Boards</div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              {nextOffice && (
                <button
                  type="button"
                  onClick={() => onNextOffice(nextOffice.id)}
                  className="retro-btn px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 border-2 border-amber-300 font-pixel text-xs text-white"
                >
                  Run for {nextOffice.title}
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className="retro-btn px-4 py-2.5 bg-red-600 hover:bg-red-500 border-2 border-slate-300 font-pixel text-xs text-white"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onBackToTitle}
                className="retro-btn px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border-2 border-slate-600 font-pixel text-xs text-slate-300"
              >
                Title Menu
              </button>
            </div>
          </>
        )}

        {gameState === 'GAME_OVER' && summary && (
          <>
            <div className="font-pixel text-xs text-rose-400">CAMPAIGN HALTED</div>
            <h2 className="font-pixel text-2xl text-white mt-1">Lost the Momentum</h2>
            <p className="text-sm text-slate-300 mt-2">
              Hoax attacks and traffic hazards drained your reputation in the {summary.officeTitle} race.
            </p>
            <div className="mt-4 bg-slate-900 border border-slate-700 p-3 text-xs tabular-nums flex justify-between">
              <span className="text-slate-400">Peak Elektabilitas: <strong className="text-amber-300">{summary.electability}%</strong></span>
              <span className="text-slate-400">Votes: <strong className="text-white">{summary.votes.toLocaleString()}</strong></span>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onRestart}
                className="retro-btn px-5 py-2.5 bg-red-600 hover:bg-red-500 border-2 border-amber-300 font-pixel text-xs text-white"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={onBackToTitle}
                className="retro-btn px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border-2 border-slate-600 font-pixel text-xs text-slate-300"
              >
                Title Menu
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
