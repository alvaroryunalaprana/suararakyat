import { Pause, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onMualaf: () => void;
  onVirtualInput: (action: 'left' | 'right' | 'jump' | 'orasi' | 'toss' | 'rally', pressed: boolean) => void;
}

export function GameHUD({ hud, muted, onToggleMute, onPause, onMualaf, onVirtualInput }: GameHUDProps) {
  const wonVoteShare = hud.electability >= hud.targetPercent;

  return (
    <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-4">
      {/* Top Perimeter HUD Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left: Office, Reputation Hearts, Stamina, Rally Hype */}
        <div className="bg-[#0b1120]/85 border-2 border-slate-600 px-3 py-2 min-w-[195px]">
          <div className="flex items-center justify-between gap-3 text-[11px] font-pixel text-amber-300">
            <span>{hud.officeTitle}</span>
            <span className="tabular-nums text-slate-300">{hud.progress}% TRAIL</span>
          </div>

          {/* Reputation Hearts */}
          <div className="flex items-center justify-between gap-2 mt-1.5">
            <span className="text-[11px] text-slate-300">Reputasi</span>
            <div className="flex items-center gap-1 tabular-nums text-xs font-pixel" aria-label={`Reputation ${hud.hp} of ${hud.maxHp}`}>
              {Array.from({ length: hud.maxHp }).map((_, idx) => (
                <span key={idx} className={idx < hud.hp ? 'text-red-500' : 'text-slate-600'}>
                  ♥
                </span>
              ))}
              <span className="ml-1 text-slate-200">{hud.hp}/{hud.maxHp}</span>
            </div>
          </div>

          {/* Mualaf Reputation Recovery Button (10s Cooldown) */}
          <div className="mt-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={onMualaf}
              disabled={hud.mualafCooldown > 0 || hud.hp >= hud.maxHp}
              className={`retro-btn w-full flex items-center justify-between px-2.5 py-1.5 border text-[11px] font-pixel tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                hud.mualafCooldown > 0
                  ? 'bg-slate-900/90 border-slate-700 text-slate-400 cursor-not-allowed'
                  : hud.hp >= hud.maxHp
                  ? 'bg-slate-900/80 border-slate-700 text-slate-500 cursor-default'
                  : 'bg-emerald-700 hover:bg-emerald-600 border-emerald-300 text-white'
              }`}
              title="Regain +1 Reputasi (10s cooldown, shortcut M)"
            >
              <span>Mualaf [M]</span>
              <span>
                {hud.mualafCooldown > 0
                  ? `${hud.mualafCooldown}s`
                  : hud.hp >= hud.maxHp
                  ? 'FULL'
                  : '+1 ♥'}
              </span>
            </button>
          </div>

          {/* Stamina / Visi-Misi Bar */}
          <div className="mt-1.5">
            <div className="flex justify-between text-[10px] text-slate-300 tabular-nums">
              <span>Visi-Misi [K]</span>
              <span>{hud.stamina}%</span>
            </div>
            <div className="h-1.5 bg-slate-800 mt-0.5 overflow-hidden">
              <div
                className="h-full bg-sky-400 transition-transform duration-100 origin-left"
                style={{ transform: `scaleX(${hud.stamina / hud.maxStamina})` }}
              />
            </div>
          </div>

          {/* Rally Burst Meter */}
          <div className="mt-1.5">
            <div className="flex justify-between text-[10px] tabular-nums">
              <span className={hud.hype >= 100 ? 'text-amber-300 font-pixel' : 'text-slate-300'}>
                {hud.hype >= 100 ? 'RALLY READY [L]' : 'Hype [L]'}
              </span>
              <span className="text-amber-300">{hud.hype}%</span>
            </div>
            <div className="h-1.5 bg-slate-800 mt-0.5 overflow-hidden">
              <div
                className={`h-full transition-transform duration-100 origin-left ${
                  hud.hype >= 100 ? 'bg-amber-400' : 'bg-emerald-400'
                }`}
                style={{ transform: `scaleX(${hud.hype / 100})` }}
              />
            </div>
          </div>
        </div>

        {/* Top-Center: Elektabilitas Poll & Votes */}
        <div className="hidden sm:flex flex-col items-center bg-[#0b1120]/85 border-2 border-slate-600 px-4 py-2 min-w-[230px]">
          <div className="flex items-center gap-3 text-xs font-pixel tabular-nums">
            <span className="text-slate-300">ELEKTABILITAS</span>
            <span className={wonVoteShare ? 'text-emerald-400' : 'text-amber-300'}>
              {hud.electability}% / {hud.targetPercent}%
            </span>
          </div>
          <div className="relative w-full h-2.5 bg-slate-800 mt-1.5 border border-slate-700">
            <div
              className={`h-full transition-transform duration-150 origin-left ${
                wonVoteShare ? 'bg-emerald-500' : 'bg-red-500'
              }`}
              style={{ transform: `scaleX(${Math.min(1, hud.electability / 100)})` }}
            />
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-amber-300"
              style={{ left: `${hud.targetPercent}%` }}
              title="51% Victory Threshold"
            />
          </div>
          <div className="mt-1 text-[11px] text-slate-300 tabular-nums">
            {hud.votes.toLocaleString()} Suara · {hud.votersConverted} Warga
          </div>
        </div>

        {/* Top-Right: Boss Debate Bar + Audio/Pause Controls */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="retro-btn p-2 bg-[#0b1120]/90 border-2 border-slate-600 text-slate-100 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              className="retro-btn flex items-center gap-1.5 px-3 py-2 bg-[#0b1120]/90 border-2 border-slate-600 font-pixel text-xs text-slate-100 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          </div>

          {hud.bossActive && !hud.bossDefeated && (
            <div className="bg-[#0b1120]/90 border-2 border-red-500 px-3 py-1.5 min-w-[180px]">
              <div className="flex justify-between text-[10px] font-pixel text-red-300 tabular-nums">
                <span>{hud.bossName}</span>
                <span>
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="h-2 bg-slate-800 mt-1 overflow-hidden">
                <div
                  className="h-full bg-red-500 transition-transform duration-100 origin-left"
                  style={{ transform: `scaleX(${hud.bossHp / Math.max(1, hud.bossMaxHp)})` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transient Rally / Debate Banner */}
      {hud.rallyBannerText && (
        <div className="mx-auto bg-red-700/95 border-2 border-amber-300 px-4 py-1.5 font-pixel text-xs md:text-sm text-white retro-shadow">
          {hud.rallyBannerText}
        </div>
      )}

      {/* Bottom Touch Controls (Mobile / Touch Devices) */}
      <div className="flex md:hidden items-end justify-between pointer-events-auto pb-1">
        <div className="flex gap-2">
          <button
            type="button"
            onPointerDown={() => onVirtualInput('left', true)}
            onPointerUp={() => onVirtualInput('left', false)}
            onPointerLeave={() => onVirtualInput('left', false)}
            className="w-12 h-12 bg-[#0b1120]/85 border-2 border-slate-500 font-pixel text-sm text-white active:bg-slate-700"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={() => onVirtualInput('right', true)}
            onPointerUp={() => onVirtualInput('right', false)}
            onPointerLeave={() => onVirtualInput('right', false)}
            className="w-12 h-12 bg-[#0b1120]/85 border-2 border-slate-500 font-pixel text-sm text-white active:bg-slate-700"
          >
            ▶
          </button>
        </div>

        <div className="flex gap-2">
          {hud.hype >= 100 && (
            <button
              type="button"
              onPointerDown={() => onVirtualInput('rally', true)}
              onPointerUp={() => onVirtualInput('rally', false)}
              className="px-3 h-12 bg-amber-500 border-2 border-white font-pixel text-[11px] text-slate-950"
            >
              RALLY
            </button>
          )}
          <button
            type="button"
            onPointerDown={() => onVirtualInput('toss', true)}
            onPointerUp={() => onVirtualInput('toss', false)}
            className="px-3 h-12 bg-sky-700/90 border-2 border-sky-300 font-pixel text-[11px] text-white"
          >
            CARD
          </button>
          <button
            type="button"
            onPointerDown={() => onVirtualInput('orasi', true)}
            onPointerUp={() => onVirtualInput('orasi', false)}
            className="px-3 h-12 bg-red-600/90 border-2 border-amber-300 font-pixel text-[11px] text-white"
          >
            ORASI
          </button>
          <button
            type="button"
            onPointerDown={() => onVirtualInput('jump', true)}
            onPointerUp={() => onVirtualInput('jump', false)}
            className="px-3 h-12 bg-emerald-700/90 border-2 border-emerald-300 font-pixel text-[11px] text-white"
          >
            JUMP
          </button>
        </div>
      </div>
    </div>
  );
}
