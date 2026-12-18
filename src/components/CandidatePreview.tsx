import { useEffect, useRef } from 'react';
import { getCandidateSprite } from '../game/pixelArt';
import { CandidateId } from '../game/types';

interface CandidatePreviewProps {
  candidateId: CandidateId;
  active: boolean;
}

export function CandidatePreview({ candidateId, active }: CandidatePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let t = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      t += dt;

      const c = canvasRef.current;
      if (c) {
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.clearRect(0, 0, c.width, c.height);
          const pose = active
            ? (`run_${Math.floor(t * 9) % 6}` as `run_${number}`)
            : Math.floor(t * 2.5) % 2 === 0
            ? 'idle_0'
            : 'idle_1';
          const spr = getCandidateSprite(candidateId, pose);
          ctx.drawImage(spr, 0, 0, 16, 22, 4, 2, 32, 44);
        }
      }
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [candidateId, active]);

  return (
    <canvas
      ref={canvasRef}
      width={40}
      height={48}
      className="pixelated shrink-0"
      aria-hidden="true"
    />
  );
}
