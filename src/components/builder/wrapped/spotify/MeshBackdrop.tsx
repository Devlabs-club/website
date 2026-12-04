import React, { useEffect, useRef, useState } from 'react';
import type { CardPalette } from './palette';

export const MeshBackdrop: React.FC<{ palette: CardPalette; paused: boolean; animate: boolean }> = ({
  palette,
  paused,
  animate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused || !animate;
  const [glOn, setGlOn] = useState(false);

  useEffect(() => {
    if (!animate) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dead = false;
    let cleanup = () => {};
    import('./meshGl')
      .then((mod) => {
        if (dead || !canvasRef.current) return;
        cleanup = mod.mountMesh(canvasRef.current, {
          base: palette.bg,
          a: palette.accent,
          b: palette.accent2,
          c: palette.accent3,
        }, () => pausedRef.current);
        setGlOn(true);
      })
      .catch(() => setGlOn(false));
    return () => {
      dead = true;
      cleanup();
      setGlOn(false);
    };
  }, [animate, palette.bg, palette.accent, palette.accent2, palette.accent3]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: palette.bg }} aria-hidden>
      <div
        className={`wrapped-blob absolute -left-[18%] -top-[12%] h-[78%] w-[78%] rounded-full blur-3xl ${animate ? '' : ''}`}
        style={{
          background: palette.accent,
          opacity: glOn ? 0 : 0.9,
          animation: animate ? 'wrapped-blob-a 12s linear infinite' : undefined,
        }}
      />
      <div
        className="wrapped-blob absolute -right-[20%] top-[18%] h-[70%] w-[72%] rounded-full blur-3xl"
        style={{
          background: palette.accent2,
          opacity: glOn ? 0 : 0.82,
          animation: animate ? 'wrapped-blob-b 14s linear infinite' : undefined,
        }}
      />
      <div
        className="wrapped-blob absolute bottom-[-18%] left-[10%] h-[62%] w-[80%] rounded-full blur-3xl"
        style={{
          background: palette.accent3,
          opacity: glOn ? 0 : 0.55,
          animation: animate ? 'wrapped-blob-a 16s linear infinite reverse' : undefined,
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div
        className="absolute inset-0 opacity-[0.22] mix-blend-multiply"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(11,11,15,0.55) 0.6px, transparent 0.85px)',
          backgroundSize: '6px 6px',
        }}
      />
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.55'/></svg>\")",
          mixBlendMode: 'overlay',
        }}
      />
    </div>
  );
};
