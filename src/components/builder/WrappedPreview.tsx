import React, { useMemo, useState } from 'react';
import { deriveStory } from './wrapped/spotify/deriveStory';
import { SAMPLE_WRAPPED } from './wrapped/spotify/previewFixture';
import { StoryStage } from './wrapped/spotify/StoryStage';

export const WrappedPreview: React.FC = () => {
  const [open, setOpen] = useState(true);
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const shot = params.get('shot') === '1';
  const requested = params.get('card') || 'intro';
  const story = useMemo(() => deriveStory(SAMPLE_WRAPPED), []);
  const index = Math.max(0, story.cards.findIndex((card) => card.id === requested));

  if (!open) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FFE14A]">
        <button type="button" onClick={() => setOpen(true)} className="bg-[#0B0B0F] px-5 py-3 font-gatwick text-xl font-black uppercase text-white">
          Open sample
        </button>
      </main>
    );
  }

  return (
    <>
      <StoryStage
        report={SAMPLE_WRAPPED}
        freeze={shot}
        initialIndex={index}
        onExit={() => setOpen(false)}
        onGetWrapped={() => {
          window.location.href = '/agentwrapped';
        }}
        getWrappedLabel="Get yours"
      />
      <p className="pointer-events-none fixed left-4 top-1/2 z-50 hidden max-w-[180px] -translate-y-1/2 bg-[#0B0B0F] px-3 py-2 font-mono text-[11px] font-bold uppercase leading-snug tracking-[0.08em] text-[#FFE14A] md:block">
        Sample fixture. Not a real builder. Score and percentile stay off the cards.
      </p>
    </>
  );
};

export default WrappedPreview;
