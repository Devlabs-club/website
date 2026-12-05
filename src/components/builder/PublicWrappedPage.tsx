import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { AgentWrappedReport } from '@/lib/agentWrapped/types';
import { StoryStage } from './wrapped/spotify/StoryStage';

export const PublicWrappedPage: React.FC<{ publicId: string }> = ({ publicId }) => {
  const [report, setReport] = useState<AgentWrappedReport | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/wrapped/${encodeURIComponent(publicId)}`);
        const data = await res.json();
        if (!res.ok || !data.ok || !data.report) throw new Error('This Wrapped is not public.');
        setReport(data.report);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not open this Wrapped.');
      }
    })();
  }, [publicId]);

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FFE14A] px-6 text-center text-[#0B0B0F]">
        <p className="font-gatwick text-3xl font-black uppercase">{error}</p>
        <a href="/agentwrapped" className="font-mono text-sm font-bold uppercase underline">
          Get yours
        </a>
      </main>
    );
  }

  if (!report) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FF2BD6]">
        <Loader2 className="h-6 w-6 animate-spin" />
      </main>
    );
  }

  if (!open) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FF6A1A] px-6 text-[#0B0B0F]">
        <button type="button" onClick={() => setOpen(true)} className="bg-[#0B0B0F] px-6 py-4 font-gatwick text-2xl font-black uppercase text-white">
          Replay
        </button>
        <a href="/agentwrapped" className="font-mono text-sm font-bold uppercase underline">
          Get yours
        </a>
      </main>
    );
  }

  const claim = `/auth/signup?redirect=${encodeURIComponent('/builder/home')}&wrapped=${encodeURIComponent(publicId)}`;

  return (
    <StoryStage
      report={report}
      onExit={() => setOpen(false)}
      onGetWrapped={() => {
        window.location.href = '/agentwrapped';
      }}
      getWrappedLabel="Get yours"
      claimHref={claim}
      claimLabel="Claim on DevLabs"
    />
  );
};

export default PublicWrappedPage;
