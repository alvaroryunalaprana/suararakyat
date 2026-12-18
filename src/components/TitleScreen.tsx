import { Volume2, VolumeX } from 'lucide-react';
import { CANDIDATES, OFFICES } from '../game/offices';
import { CampaignSaveData, CandidateId, OfficeId } from '../game/types';
import { CandidatePreview } from './CandidatePreview';

interface TitleScreenProps {
  saveData: CampaignSaveData;
  onSelectCandidate: (id: CandidateId) => void;
  onSelectOffice: (id: OfficeId) => void;
  onStart: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  saveData,
  onSelectCandidate,
  onSelectOffice,
  onStart,
  onToggleMute,
}: TitleScreenProps) {
  const selectedOffice = OFFICES.find((o) => o.id === saveData.selectedOffice) ?? OFFICES[0];

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-5 md:p-8 pointer-events-none">
      {/* Top Utility Row */}
      <div className="flex items-start justify-between">
        <div className="pointer-events-auto flex items-center gap-3">
          {/* Bespoke Inline SVG Pixel Emblem + Title Lockup */}
          <svg
            width="44"
            height="44"
            viewBox="0 0 16 16"
            className="pixelated shrink-0"
            aria-hidden="true"
          >
            <rect x="2" y="1" width="12" height="14" fill="#0f172a" />
            <rect x="3" y="2" width="10" height="6" fill="#dc2626" />
            <rect x="3" y="8" width="10" height="6" fill="#f8fafc" />
            <rect x="5" y="4" width="6" height="6" fill="#fbbf24" />
            <rect x="7" y="5" width="2" height="4" fill="#0f172a" />
          </svg>
          <div>
            <h1 className="font-pixel text-2xl md:text-4xl font-bold tracking-tight text-white leading-none drop-shadow-[0_3px_0_rgba(0,0,0,0.85)]">
              SUARA RAKYAT
            </h1>
            <p className="font-pixel text-xs md:text-sm text-amber-300 mt-1 tracking-wide drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]">
              NUSANTARA CAMPAIGN TRAIL
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          className="pointer-events-auto retro-btn flex items-center gap-2 px-3 py-2 bg-[#0f172a]/90 border-2 border-slate-500 text-xs font-pixel text-slate-100 hover:border-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400"
          aria-label={saveData.muted ? 'Unmute audio' : 'Mute audio'}
        >
          {saveData.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-300" />}
          <span className="whitespace-nowrap">{saveData.muted ? 'Sound Off' : 'Sound On'}</span>
        </button>
      </div>

      {/* Main Selection Panel (Left-Anchored, leaving 35-45% live world open on right) */}
      <div className="my-auto max-w-2xl pointer-events-auto">
        <div className="bg-[#0b1120]/90 border-2 border-slate-600 p-4 md:p-5 retro-shadow">
          {/* Step 1: Candidate Archetype */}
          <div className="mb-4">
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="font-pixel text-xs text-amber-300">01. Select Candidate</h2>
              <span className="text-xs text-slate-400">
                {CANDIDATES.find((c) => c.id === saveData.selectedCandidate)?.tagline}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CANDIDATES.map((cand) => {
                const isSelected = saveData.selectedCandidate === cand.id;
                return (
                  <button
                    key={cand.id}
                    type="button"
                    onClick={() => onSelectCandidate(cand.id)}
                    className={`retro-btn flex items-center gap-2.5 p-2 text-left border-2 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isSelected
                        ? 'bg-slate-800 border-amber-400 text-white'
                        : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <CandidatePreview candidateId={cand.id} active={isSelected} />
                    <div className="min-w-0">
                      <div className="font-pixel text-xs text-white truncate">{cand.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{cand.styleLabel}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Political Office Tier */}
          <div className="mb-5">
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="font-pixel text-xs text-amber-300">02. Select Office</h2>
              <span className="text-xs text-slate-400">
                {selectedOffice.regionName} · Rival: {selectedOffice.rivalName}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {OFFICES.map((office) => {
                const rec = saveData.records[office.id];
                const isSelected = saveData.selectedOffice === office.id;
                return (
                  <button
                    key={office.id}
                    type="button"
                    onClick={() => onSelectOffice(office.id)}
                    className={`retro-btn flex flex-col justify-between p-2.5 text-left border-2 transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
                      isSelected
                        ? 'bg-red-950/80 border-amber-400 text-white'
                        : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        Tier {office.tier} · {office.englishTitle}
                      </div>
                      <div className="font-pixel text-xs text-white mt-0.5 truncate">{office.title}</div>
                    </div>
                    <div className="mt-2 text-[11px] text-slate-300 tabular-nums">
                      {rec.won ? (
                        <span className="text-amber-300">
                          {'★'.repeat(rec.stars)}{'☆'.repeat(3 - rec.stars)} · {rec.bestPercent}%
                        </span>
                      ) : (
                        <span className="text-slate-500">Target {office.targetPercent}%</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Start Action */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={onStart}
              className="retro-btn px-6 py-3 bg-red-600 hover:bg-red-500 border-2 border-amber-300 font-pixel text-sm text-white whitespace-nowrap shrink-0 retro-shadow focus-visible:outline-2 focus-visible:outline-white"
            >
              Start Campaign
            </button>
            <div className="text-xs text-slate-300">
              Convert voters with Orasi, flip rival Balihos, and win the KPU Debate.
            </div>
          </div>
        </div>
      </div>

      {/* Single Flat Control-Hint Line */}
      <div className="font-pixel text-[11px] md:text-xs text-slate-200 drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]">
        WASD / Arrows Move · Space Jump · J Orasi · K Visi-Misi · L Rally Burst · Esc Pause
      </div>
    </div>
  );
}
