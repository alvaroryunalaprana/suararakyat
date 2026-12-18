import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameModals } from './components/GameModals';
import { TitleScreen } from './components/TitleScreen';
import { retroAudio } from './game/audio';
import { CampaignGameEngine, VIRTUAL_H, VIRTUAL_W } from './game/engine';
import { loadCampaignSave, recordOfficeResult, saveCampaignData } from './game/storage';
import { CampaignSaveData, CandidateId, GameState, HudSnapshot, OfficeId } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  officeId: 'lurah',
  officeTitle: 'Lurah Nusantara',
  hp: 5,
  maxHp: 5,
  stamina: 100,
  maxStamina: 100,
  hype: 30,
  electability: 18,
  targetPercent: 51,
  votes: 1200,
  votersConverted: 0,
  balihosFlipped: 0,
  progress: 0,
  bossActive: false,
  bossName: '',
  bossHp: 14,
  bossMaxHp: 14,
  bossDefeated: false,
  rallyBannerText: '',
  timeSeconds: 0,
  mualafCooldown: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<CampaignGameEngine | null>(null);

  const [saveData, setSaveData] = useState<CampaignSaveData>(() => {
    const loaded = loadCampaignSave();
    retroAudio.setMuted(loaded.muted);
    return loaded;
  });
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [endSummary, setEndSummary] = useState<HudSnapshot | null>(null);

  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;

  const startRace = useCallback(
    (officeId: OfficeId, candidateId: CandidateId) => {
      setEndSummary(null);
      setGameState('PLAYING');
      engineRef.current?.startCampaign(officeId, candidateId);
    },
    []
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new CampaignGameEngine(canvas, {
      onHudUpdate: (snap) => {
        setHud(snap);
      },
      onVictory: (summary) => {
        setEndSummary(summary);
        setGameState('VICTORY');
        setSaveData((prev) => recordOfficeResult(prev, summary.officeId, summary.electability, summary.votes, true));
      },
      onGameOver: (summary) => {
        setEndSummary(summary);
        setGameState('GAME_OVER');
        setSaveData((prev) => recordOfficeResult(prev, summary.officeId, summary.electability, summary.votes, false));
      },
      onPauseRequest: () => {
        if (gameStateRef.current === 'PLAYING') {
          setGameState('PAUSED');
          engineRef.current?.setMode('PAUSED');
        } else if (gameStateRef.current === 'PAUSED') {
          setGameState('PLAYING');
          engineRef.current?.setMode('PLAYING');
        }
      },
    });

    engineRef.current = engine;
    engine.configurePreview(saveData.selectedOffice, saveData.selectedCandidate);
    engine.startLoop();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Enter / Space shortcut on Title Menu to jump straight into play
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gameStateRef.current === 'TITLE_MENU' && (e.code === 'Enter' || e.code === 'Space')) {
        if (document.activeElement?.tagName === 'BUTTON') return;
        e.preventDefault();
        startRace(saveData.selectedOffice, saveData.selectedCandidate);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveData.selectedCandidate, saveData.selectedOffice, startRace]);

  const handleSelectCandidate = (id: CandidateId) => {
    setSaveData((prev) => {
      const next = { ...prev, selectedCandidate: id };
      saveCampaignData(next);
      return next;
    });
    engineRef.current?.configurePreview(saveData.selectedOffice, id);
  };

  const handleSelectOffice = (id: OfficeId) => {
    setSaveData((prev) => {
      const next = { ...prev, selectedOffice: id };
      saveCampaignData(next);
      return next;
    });
    engineRef.current?.configurePreview(id, saveData.selectedCandidate);
  };

  const handleToggleMute = () => {
    setSaveData((prev) => {
      const muted = !prev.muted;
      retroAudio.setMuted(muted);
      if (!muted && gameStateRef.current === 'PLAYING') {
        retroAudio.startMusic();
      }
      const next = { ...prev, muted };
      saveCampaignData(next);
      return next;
    });
  };

  const handlePause = () => {
    setGameState('PAUSED');
    engineRef.current?.setMode('PAUSED');
  };

  const handleResume = () => {
    setGameState('PLAYING');
    engineRef.current?.setMode('PLAYING');
  };

  const handleRestart = () => {
    startRace(saveData.selectedOffice, saveData.selectedCandidate);
  };

  const handleNextOffice = (nextId: OfficeId) => {
    setSaveData((prev) => {
      const next = { ...prev, selectedOffice: nextId };
      saveCampaignData(next);
      return next;
    });
    startRace(nextId, saveData.selectedCandidate);
  };

  const handleBackToTitle = () => {
    setEndSummary(null);
    setGameState('TITLE_MENU');
    engineRef.current?.setMode('TITLE_MENU');
    engineRef.current?.configurePreview(saveData.selectedOffice, saveData.selectedCandidate);
  };

  return (
    <main className="relative w-screen h-screen bg-[#070b14] flex items-center justify-center overflow-hidden">
      {/* Full-Viewport 16:9 Crisp Pixel Canvas Container */}
      <div className="relative w-full h-full flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={VIRTUAL_W}
          height={VIRTUAL_H}
          className="pixelated w-full h-full object-contain"
        />

        {gameState === 'TITLE_MENU' && (
          <TitleScreen
            saveData={saveData}
            onSelectCandidate={handleSelectCandidate}
            onSelectOffice={handleSelectOffice}
            onStart={() => startRace(saveData.selectedOffice, saveData.selectedCandidate)}
            onToggleMute={handleToggleMute}
          />
        )}

        {(gameState === 'PLAYING' || gameState === 'PAUSED') && (
          <GameHUD
            hud={hud}
            muted={saveData.muted}
            onToggleMute={handleToggleMute}
            onPause={handlePause}
            onMualaf={() => engineRef.current?.triggerMualaf()}
            onVirtualInput={(action, pressed) => engineRef.current?.triggerVirtualInput(action, pressed)}
          />
        )}

        <GameModals
          gameState={gameState}
          summary={endSummary}
          onResume={handleResume}
          onRestart={handleRestart}
          onNextOffice={handleNextOffice}
          onBackToTitle={handleBackToTitle}
        />
      </div>
    </main>
  );
}
