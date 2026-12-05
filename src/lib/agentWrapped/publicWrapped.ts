import { connectAdminDB } from '@/lib/mongodb';
import PublicWrapped from '@/models/talent/PublicWrapped';
import type { AgentWrappedReport } from '@/lib/agentWrapped/types';
import { validateSafeAgentWrappedReport } from '@/lib/agentWrapped/privacy';

const PUBLIC_ID = /^[a-f0-9]{16}$/;

export function isPublicWrappedId(value: string) {
  return PUBLIC_ID.test(value);
}

export function newPublicWrappedId() {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 16);
}

function cleanName(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const name = value.trim().slice(0, 80);
  if (!name || name.includes('@')) return undefined;
  return name;
}

export function preparePublicReport(input: AgentWrappedReport, publicId: string, origin: string): AgentWrappedReport {
  const report: AgentWrappedReport = {
    ...input,
    builderId: `pub_${publicId}`,
    builderName: cleanName(input.builderName),
    source: 'uploaded_agent_usage',
    share: {
      ...(input.share || { publicUrl: '' }),
      publicUrl: `${origin}/w/${publicId}`,
    },
  };
  if (report.percentile != null) delete report.percentile;
  return report;
}

export function assertPublishable(report: AgentWrappedReport) {
  return validateSafeAgentWrappedReport(report);
}

export async function savePublicWrapped(args: {
  publicId: string;
  report: AgentWrappedReport;
  localAnalysisVersion?: string | null;
  approvedAt: string;
}) {
  await connectAdminDB();
  await PublicWrapped.create({
    publicId: args.publicId,
    report: args.report,
    localAnalysisVersion: args.localAnalysisVersion || null,
    consent: {
      approvedAt: new Date(args.approvedAt),
      rawContentUploaded: false,
    },
  });
}

export async function loadPublicWrapped(publicId: string): Promise<AgentWrappedReport | null> {
  if (!isPublicWrappedId(publicId)) return null;
  await connectAdminDB();
  const doc = (await PublicWrapped.findOne({ publicId }).lean()) as { report?: AgentWrappedReport } | null;
  return doc?.report || null;
}
