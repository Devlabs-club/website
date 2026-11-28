export type TrialProjectDraft = {
  title: string;
  goal: string;
  deliverables: string[];
  timeline: string;
  deadlineAt?: string | null;
  successCriteria: string[];
  updatedAt?: string | null;
  status?: 'draft' | 'sent' | 'in_progress' | 'submitted' | 'approved' | 'rejected';
  sentAt?: string | null;
  submittedAt?: string | null;
  submission?: {
    videoUrl?: string | null;
    githubUrl?: string | null;
    notes?: string | null;
    submittedAt?: string | null;
  } | null;
  rejectionNotes?: Array<{ note: string; rejectedAt?: string | null }>;
  rejectionCount?: number;
};

export type CallScheduleData = {
  _id: string;
  opportunityId: string;
  builderId: string;
  status: string;
  proposedBy: string;
  proposedSlot?: { startAt: string; endAt: string; timezone: string } | null;
  confirmedSlot?: { startAt: string; endAt: string; timezone: string } | null;
  meetingUrl?: string | null;
  notes?: string | null;
  rescheduleCount?: number;
  callCompletedAt?: string | null;
};

export type NotificationItem = {
  _id: string;
  type: string;
  title: string;
  body: string;
  link: string;
  readAt?: string | null;
  createdAt: string;
  entityType?: string | null;
  entityId?: string | null;
};

export type AnonymousCandidate = {
  anonymousLabel: string;
  matchScore: number;
  profileStrength?: number;
  matchLabel: string;
  roleType?: string;
  topSkills?: string[];
  proofSummary?: string;
  availabilitySummary?: string;
  whyTheyMatch?: string;
};

export type FullCandidate = {
  builderId: string;
  matchRecordId: string | null;
  anonymousLabel: string | null;
  matchScore: number;
  profileStrength?: number;
  matchLabel: string;
  name: string;
  headline: string | null;
  bio: string | null;
  location: string | null;
  availability: {
    availableNow: boolean;
    remotePreference: string | null;
    desiredCompensation: string | null;
  };
  workTypes: string[];
  topSkills: string[];
  domainSkillsMatched?: string[];
  availabilityNote?: string;
  experiences?: Array<{
    title?: string;
    company?: string;
    companyLogoUrl?: string | null;
    companyLinkedInUrl?: string | null;
    employmentType?: string | null;
    location?: string | null;
    dateRange?: string | null;
    description?: string | null;
    skills?: string[];
    isCurrent?: boolean;
    sourceId?: string;
  }>;
  education?: Array<{
    school: string;
    degree?: string | null;
    field?: string | null;
    schoolLogoUrl?: string | null;
  }>;
  founderClarityLabel: string | null;
  proofStrengthLabel: string;
  builderVerificationLabel: string;
  founderSignals?: Array<{
    label: string;
    detail: string;
    category: 'shipping' | 'leadership' | 'work' | 'public_presence' | 'hackathon' | 'communication' | 'proof';
    source: string;
    confidence: 'high' | 'medium' | 'low';
  }>;
  founderHighlights?: Array<{ title: string; detail: string; source: string }>;
  whyTheyMatch: string | null;
  riskFlags: string[];
  recommendedNextStep: string;
  projects: Array<{
    _id: string;
    projectName: string;
    description: string | null;
    problemSolved: string | null;
    builderContribution: string | null;
    techStack: string[];
    verificationLabel: string;
    links: { github: string | null; devpost: string | null; demo: string | null };
  }>;
  links: {
    github: string | null;
    linkedin: string | null;
    portfolio: string | null;
    devpost: string | null;
    resume: string | null;
  };
  matchStatus: string;
  saved: boolean;
  introRequested: boolean;
  hidden: boolean;
  suggestedInterviewQuestions: string[];
  suggestedTrialProject: string;
  trialProject: TrialProjectDraft | null;
  callCompletedAt?: string | null;
  introRequestStatus?: string | null;
  visibilityMode?: 'teaser' | 'full';
  traceAccess?: 'teaser' | 'full';
  introAccess?: 'locked' | 'enabled';
  outreachAccess?: 'locked' | 'enabled';
  lifecycleAccess?: 'locked' | 'enabled';
  teasers?: {
    agentTrace?: {
      locked: boolean;
      label: string;
      sourceBadges: string[];
      visibleInsight: string;
      quantifiedSignals?: string[];
      redacted: string[];
      hasAgentWrapped?: boolean;
      archetype?: string | null;
      wrappedScore?: number | null;
      bestFitRoles?: string[];
      evidenceStrength?: string | null;
      projectHighlight?: string | null;
      roleFitTrace?: {
        alignmentScore: number;
        confidence: 'low' | 'moderate' | 'high';
        relevantSignals: string[];
        gaps: string[];
        interviewProbes: string[];
        roleSummary: string;
      } | null;
      traceFreshness?: {
        daysSinceUpload: number;
        label: string;
        isFresh: boolean;
        sessionCount?: number;
      } | null;
      visibleRiskFlags?: string[];
      interviewProbes?: string[];
    };
    introDraft?: {
      locked: boolean;
      label: string;
      visibleHook: string;
      redactedBody: string;
    };
    pipeline?: {
      locked: boolean;
      label: string;
      steps: Array<{ key: string; label: string; locked: boolean }>;
    };
    interviewQuestions?: {
      locked: boolean;
      label: string;
      visiblePreview: string;
    };
    trialProject?: {
      locked: boolean;
      label: string;
      visiblePreview: string;
    };
  };
};

export type PipelineEntry = {
  matchRecordId: string;
  builderId: string;
  opportunityId: string;
  candidateName: string;
  roleTitle?: string;
  company?: string;
  matchScore: number;
  matchLabel?: string;
  status: string;
  statusLabel: string;
  matchStatus: string;
  nextStep: string;
  introRequestId: string | null;
  introRequestStatus: string | null;
  introMessage: string | null;
  introRequestedAt?: string | null;
  updatedAt?: string;
  trialProjectStatus?: string | null;
  callCompletedAt?: string | null;
  callScheduleStatus?: string | null;
  callScheduleId?: string | null;
  confirmedCallStartAt?: string | null;
  confirmedCallEndAt?: string | null;
};

export type FounderPipeline = {
  entries: PipelineEntry[];
  grouped: Record<string, PipelineEntry[]>;
};

export type PublicShortlist = {
  _id: string;
  opportunityId: string;
  unlocked: boolean;
  unlockedAt?: string | null;
  totalMatches: number;
  strongMatchCount: number;
  visibilityMode?: 'teaser' | 'full';
  profileLimitApplied?: number | null;
  traceAccess?: 'teaser' | 'full';
  introAccess?: 'locked' | 'enabled';
  upgradeRequiredFor?: string[];
  teaserMetadata?: Record<string, unknown>;
  previewGeneratedAt?: string;
  candidates: AnonymousCandidate[];
  fullCandidates?: FullCandidate[] | null;
};

export type FounderBillingState = {
  entitlements: {
    plan: 'free' | 'growth' | 'custom';
    status: string;
    billingInterval: 'monthly' | 'yearly' | null;
    roleLimitPerMonth: number | null;
    profileLimitPerRole: number | null;
    visibilityMode: 'teaser' | 'full';
    traceAccess: 'teaser' | 'full';
    introAccess: 'locked' | 'enabled';
    outreachAccess: 'locked' | 'enabled';
    lifecycleAccess: 'locked' | 'enabled';
    managedHiring: boolean;
    unlimitedRoles: boolean;
    unlimitedProfiles: boolean;
  };
  account: {
    plan: string;
    status: string;
    billingInterval: string | null;
  };
  usage: {
    periodKey: string;
    rolesUsed: number;
    roleLimit: number | null;
  };
};

export type Opportunity = {
  _id: string;
  company?: string;
  startupSummary?: string;
  industry?: string;
  builderWillDo?: string;
  roleTitle?: string;
  roleType?: string[];
  skillsNeeded?: string[];
  workType?: string;
  timeline?: string;
  budget?: string;
  locationPreference?: string;
  availabilityNeeded?: string;
  niceToHaveSkills?: string[];
  seniority?: string;
  hoursPerWeek?: string;
  deliverables?: string[];
  fundingStage?: string;
  skippedFields?: string[];
  status?: string;
  updatedAt?: string;
};
