import React, { useState } from 'react';
import type { AgentWrappedReport } from '@/lib/agentWrapped/types';
import { trackBuildprintEvent } from '@/lib/analytics/buildprintFunnel';
import { StoryStage } from './spotify/StoryStage';

export type StoryViewerRole = 'signed_out' | 'builder' | 'founder' | 'owner';

type Props = {
  report: AgentWrappedReport;
  viewer?: StoryViewerRole;
  onCta?: (placement: 'post_identity' | 'final' | 'share', action: 'primary' | 'secondary') => void;
  captionDraft?: string;
  onSaveIdentity?: (id: string) => void;
  savingIdentity?: boolean;
  freeze?: boolean;
  initialIndex?: number;
};

export const WrappedStoryPlayer: React.FC<Props> = ({
  report,
  viewer = 'signed_out',
  onCta,
  onSaveIdentity,
  savingIdentity,
  freeze = false,
  initialIndex = 0,
}) => {
  const [open, setOpen] = useState(true);

  const trackShare = (channel: string, phase: 'started' | 'completed') => {
    trackBuildprintEvent(phase === 'started' ? 'buildprint_share_started' : 'buildprint_share_completed', {
      builderId: report.builderId,
      channel,
      card: 'identity',
    });
  };

  if (!open) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#FF6A1A] px-6 text-[#0B0B0F]">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="bg-[#0B0B0F] px-6 py-4 font-gatwick text-2xl font-black uppercase tracking-[-0.04em] text-white"
        >
          Replay your Wrapped
        </button>
      </main>
    );
  }

  const getWrapped =
    viewer === 'owner'
      ? undefined
      : viewer === 'founder'
        ? { label: 'Find builders', run: () => onCta?.('final', 'secondary') }
        : { label: 'Get your Wrapped', run: () => onCta?.('final', 'primary') };

  return (
    <StoryStage
      report={report}
      viewer={viewer}
      freeze={freeze}
      initialIndex={initialIndex}
      onExit={() => setOpen(false)}
      onShare={trackShare}
      onShared={() => {
        if (viewer === 'owner') onCta?.('share', 'primary');
      }}
      onGetWrapped={getWrapped?.run}
      getWrappedLabel={getWrapped?.label}
      onSaveIdentity={viewer === 'owner' ? onSaveIdentity : undefined}
      savingIdentity={savingIdentity}
      canEditCaption={viewer === 'owner'}
    />
  );
};

export default WrappedStoryPlayer;
