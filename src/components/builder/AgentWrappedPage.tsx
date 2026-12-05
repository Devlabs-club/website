import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import type { AgentWrappedReport } from '@/lib/agentWrapped/types';
import {
  getBuildprintCtaHref,
  getBuildprintSignupHref,
  loadBuildprintAttr,
  persistBuildprintAttr,
  readBuildprintAttrFromSearch,
} from '@/lib/agentWrapped/buildprintAttribution';
import { trackBuildprintEvent } from '@/lib/analytics/buildprintFunnel';
import { AuthProvider, useAuth } from '@/components/auth_manager';
import { WrappedStoryPlayer, type StoryViewerRole } from './wrapped/WrappedStoryPlayer';
import BuildprintDiscoverabilityPrompt from './buildprint/BuildprintDiscoverabilityPrompt';

type WrappedResponse = {
  ok: boolean;
  error?: string;
  message?: string;
  report?: AgentWrappedReport;
  source?: AgentWrappedReport['source'];
};

const AgentWrappedPageInner: React.FC<{ builderId: string }> = ({ builderId }) => {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [report, setReport] = useState<AgentWrappedReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ownBuilderId, setOwnBuilderId] = useState<string | null>(null);
  const [savingIdentity, setSavingIdentity] = useState(false);
  const [showDiscoverability, setShowDiscoverability] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const fromUrl = readBuildprintAttrFromSearch(window.location.search);
    persistBuildprintAttr({
      ...loadBuildprintAttr(),
      ...fromUrl,
      sourceBuilderId: fromUrl.sourceBuilderId || builderId,
    });
  }, [builderId]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/builder/wrapped/${encodeURIComponent(builderId)}`);
        const data: WrappedResponse = await res.json();
        if (!res.ok || !data.ok || !data.report) {
          throw new Error(
            data.message ||
              data.error ||
              'AI Wrapped is only available after you run the local command and approve the upload.'
          );
        }
        setReport(data.report);
        trackBuildprintEvent('buildprint_public_viewed', {
          builderId,
          sourceBuilderId: builderId,
          referringBuildprintId: data.report.reportId,
          methodologyVersion: data.report.buildprint?.methodologyVersion,
        });
        if (data.report.buildprint) {
          trackBuildprintEvent('buildprint_generated', {
            builderId,
            methodologyVersion: data.report.buildprint.methodologyVersion,
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not load AI Wrapped.');
      } finally {
        setLoading(false);
      }
    })();
  }, [builderId]);

  useEffect(() => {
    if (!isAuthenticated || user?.accountType !== 'builder') {
      setOwnBuilderId(null);
      return;
    }
    (async () => {
      try {
        const res = await fetch('/api/builder/profile', { credentials: 'include' });
        const data = await res.json();
        const id = data?.profile?._id || data?.profile?.id || data?.builderId;
        if (id) setOwnBuilderId(String(id));
      } catch {
        setOwnBuilderId(null);
      }
    })();
  }, [isAuthenticated, user?.accountType]);

  const viewer: StoryViewerRole = useMemo(() => {
    if (ownBuilderId && ownBuilderId === builderId) return 'owner';
    if (user?.accountType === 'founder') return 'founder';
    if (user?.accountType === 'builder') return 'builder';
    return 'signed_out';
  }, [ownBuilderId, builderId, user?.accountType]);

  const goGetBuildprint = (placement: string) => {
    trackBuildprintEvent('buildprint_cta_clicked', {
      builderId,
      ctaPlacement: placement,
      sourceBuilderId: builderId,
    });
    persistBuildprintAttr({
      ...loadBuildprintAttr(),
      sourceBuilderId: builderId,
      referringBuildprintId: report?.reportId,
      ctaPlacement: placement,
      campaign: 'buildprint',
      methodologyVersion: report?.buildprint?.methodologyVersion,
      ts: Date.now(),
    });
    window.location.href = getBuildprintCtaHref(viewer === 'owner' ? 'builder' : viewer);
  };

  const goFounder = () => {
    window.location.href = '/founder/home';
  };

  const saveIdentity = async (identityId: string) => {
    setSavingIdentity(true);
    try {
      const res = await fetch('/api/builder/wrapped/public-identity', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identityId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Could not update identity');
      setReport((prev) => {
        if (!prev?.buildprint) return prev;
        const identity = prev.buildprint.earnedIdentities.find((item) => item.id === identityId);
        return {
          ...prev,
          archetype: identity?.label || prev.archetype,
          buildprint: {
            ...prev.buildprint,
            selectedPublicIdentityId: identityId,
            publicCardLine: identity?.cardLine || prev.buildprint.publicCardLine,
          },
        };
      });
    } catch {
      // keep previous selection
    } finally {
      setSavingIdentity(false);
    }
  };

  if (loading || authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fbfaf7] text-[#14110f]">
        <Loader2 className="h-6 w-6 animate-spin text-[#fa7d22]" />
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fbfaf7] px-4 text-[#14110f]">
        <div className="max-w-md rounded-2xl border border-black/10 bg-white p-6 text-center shadow-[0_18px_50px_rgba(33,24,16,0.08)]">
          <AlertCircle className="mx-auto h-8 w-8 text-[#fa7d22]" />
          <h1 className="mt-4 text-xl font-bold">No AI Wrapped yet</h1>
          <p className="mt-2 text-sm text-black/55">
            {error ||
              'This builder has not uploaded local agent traces. AI Wrapped cards only appear after the terminal command is run and approved.'}
          </p>
          <a
            href={getBuildprintSignupHref()}
            className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-[#fa7d22] px-4 text-xs font-extrabold uppercase tracking-[0.08em] text-white"
          >
            Get my AI Wrapped
          </a>
        </div>
      </main>
    );
  }

  return (
    <>
      <WrappedStoryPlayer
        report={report}
        viewer={viewer}
        onSaveIdentity={viewer === 'owner' ? saveIdentity : undefined}
        savingIdentity={savingIdentity}
        onCta={(placement, action) => {
          if (placement === 'share') {
            if (viewer === 'owner') setShowDiscoverability(true);
            return;
          }
          if (viewer === 'founder') {
            if (placement === 'final' && action === 'secondary') {
              goFounder();
              return;
            }
            if (placement === 'final' && action === 'primary') {
              goGetBuildprint('final');
              return;
            }
          }
          if (action === 'secondary') {
            goFounder();
            return;
          }
          goGetBuildprint(placement);
        }}
      />
      <BuildprintDiscoverabilityPrompt
        open={showDiscoverability && viewer === 'owner'}
        onDone={() => setShowDiscoverability(false)}
      />
    </>
  );
};

export const AgentWrappedPage: React.FC<{ builderId: string }> = ({ builderId }) => (
  <AuthProvider>
    <AgentWrappedPageInner builderId={builderId} />
  </AuthProvider>
);

export default AgentWrappedPage;
