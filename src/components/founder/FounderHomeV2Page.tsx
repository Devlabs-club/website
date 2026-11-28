"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuthProvider, useAuth } from "@/components/auth_manager";
import { AgentChatPanel, type AgentChatMessage } from "@/components/beautiful-ui/AgentChatPanel";
import { LoadingState } from "@/components/beautiful-ui/LoadingState";
import FounderContextIntroModals from "@/components/founder/FounderContextIntroModals";
import { FounderRail } from "@/components/founder/FounderRail";
import { FounderUpgradeModal } from "@/components/founder/FounderUpgradeModal";
import type { PlanId } from "@/components/founder/FounderBillingCard";
import { BadgeCheck, ExternalLink, Github, Globe, GraduationCap, Linkedin, Loader2, Plus, X } from "lucide-react";
import { resolveTrustedCompanyLogoUrl } from "@/lib/talent/companyLogo";
import { githubProfileHref, hrefForProfileField, sanitizeBuilderProfileLinks, websiteHref } from "@/lib/talent/externalProfileHref";
import { toFounderFacingWhyHire } from "@/lib/talent/founderFacingWhyHire";
import "@/components/beautiful-ui/agent.css";

type ChatTab = {
  id: string;
  title: string;
  draft?: boolean;
};

type Recommendation = {
  builderId: string;
  name: string;
  headline?: string | null;
  avatarUrl?: string | null;
  matchScore?: number;
  matchLabel?: string | null;
  whyTheyMatch?: string | null;
  location?: string | null;
  topSkills?: string[];
  domainSkillsMatched?: string[];
  introRequested?: boolean;
  builderVerificationLabel?: string | null;
  proofStrengthLabel?: string | null;
  availabilityNote?: string | null;
  experiences?: Array<{
    title?: string;
    company?: string;
    companyLogoUrl?: string | null;
    companyLinkedInUrl?: string | null;
    isCurrent?: boolean;
  }>;
  education?: Array<{
    school: string;
    degree?: string | null;
    field?: string | null;
    schoolLogoUrl?: string | null;
  }>;
  projects?: Array<{
    projectName: string;
    links?: { github?: string | null; demo?: string | null; devpost?: string | null };
  }>;
  founderSignals?: Array<{ label: string; detail: string }>;
  founderHighlights?: Array<{ title: string; detail: string }>;
  links?: {
    github?: string | null;
    linkedin?: string | null;
    portfolio?: string | null;
  };
  teasers?: {
    agentTrace?: {
      visibleInsight?: string;
      projectHighlight?: string | null;
      roleFitTrace?: { roleSummary?: string } | null;
    };
  };
};

type BillingPlan = "free" | "growth" | "custom";

const FREE_VISIBLE = 5;
const PLACEHOLDER = "i want an ai native engineer who has experience in infra...";
const SEARCH_CAPTIONS = [
  "Scanning builder proof-of-work…",
  "Matching must-have skills…",
  "Ranking shipped projects…",
  "Building your shortlist…",
];

const SWITCH_CAPTIONS = [
  "Opening this chat…",
  "Loading the conversation…",
  "Pulling recommendations…",
];

function ChatBubbleShimmer({ align = "start" }: { align?: "start" | "end" }) {
  return (
    <div className={`flex ${align === "end" ? "justify-end" : "justify-start"}`}>
      <div className={`space-y-2 ${align === "end" ? "w-[58%]" : "w-[72%]"} rounded-[18px] bg-[#f5f1ec] px-4 py-3`}>
        <div className="bui-shimmer h-3 w-[88%] rounded-full" />
        <div className="bui-shimmer h-3 w-[64%] rounded-full" />
        {align === "start" ? <div className="bui-shimmer h-3 w-[42%] rounded-full" /> : null}
      </div>
    </div>
  );
}

function RecommendationCardShimmer() {
  return (
    <div className="rounded-2xl border border-[#ece7e1] bg-white p-4">
      <div className="flex items-start gap-3">
        <div className="bui-shimmer h-12 w-12 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="bui-shimmer h-3.5 w-36 rounded-full" />
          <div className="bui-shimmer h-3 w-48 rounded-full" />
          <div className="bui-shimmer h-3 w-28 rounded-full" />
        </div>
        <div className="bui-shimmer h-8 w-10 rounded-lg" />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="bui-shimmer h-5 w-5 rounded" />
        <div className="bui-shimmer h-3 w-40 rounded-full" />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="bui-shimmer h-5 w-5 rounded" />
        <div className="bui-shimmer h-3 w-44 rounded-full" />
      </div>
      <div className="mt-3 flex -space-x-1.5">
        <div className="bui-shimmer h-6 w-6 rounded" />
        <div className="bui-shimmer h-6 w-6 rounded" />
        <div className="bui-shimmer h-6 w-6 rounded" />
      </div>
      <div className="mt-3 space-y-2 rounded-xl border border-[#f0ebe4] bg-[#fff7ef]/70 px-3 py-3">
        <div className="bui-shimmer h-2.5 w-16 rounded-full" />
        <div className="bui-shimmer h-3.5 w-full rounded-full" />
        <div className="bui-shimmer h-3.5 w-[80%] rounded-full" />
      </div>
    </div>
  );
}

function ChatLoadingFallback() {
  return (
    <div className="space-y-4 px-1 py-3" aria-busy="true" aria-live="polite">
      <p className="px-1 text-[13px] font-medium text-black/40">Opening this chat…</p>
      <ChatBubbleShimmer />
      <ChatBubbleShimmer align="end" />
      <ChatBubbleShimmer />
    </div>
  );
}

function RecommendationsLoadingFallback() {
  return (
    <div className="space-y-3" aria-busy="true" aria-live="polite">
      <div className="rounded-xl border border-[#ece7e1] bg-[#fffcfa] px-3.5 py-3">
        <LoadingState active variant="orbit" label="Loading matches" captions={SWITCH_CAPTIONS} />
      </div>
      <RecommendationCardShimmer />
      <RecommendationCardShimmer />
      <RecommendationCardShimmer />
    </div>
  );
}

function inferChatThinkingSteps(message: string): string[] {
  const text = message.toLowerCase();
  if (/\b(search|find|shortlist|match|look for|show me|give me)\b/.test(text)) {
    return ["Reading your request…", "Searching the talent pool…", "Ranking matches…"];
  }
  if (/\b(remove|exclude|pass|drop|keep only|filter|narrow)\b/.test(text)) {
    return ["Updating recommendations…", "Applying your filter…"];
  }
  return ["Reading your message…", "Figuring out the next move…"];
}

function appendThinkingStep(prev: string[], step: string) {
  if (prev.includes(step)) return prev;
  return [...prev, step];
}

function tabTitleFromJob(job: { title?: string | null; roleTitle?: string | null }) {
  const title = String(job.title || job.roleTitle || "").trim();
  if (!title || title === "Builder role" || title === "New role") return "New chat";
  return title.length > 28 ? `${title.slice(0, 26)}…` : title;
}

function Avatar({ name, avatarUrl }: { name: string; avatarUrl?: string | null }) {
  const [broken, setBroken] = React.useState(false);
  const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
  if (avatarUrl && !broken) {
    return (
      <img
        src={avatarUrl}
        alt=""
        className="h-12 w-12 shrink-0 rounded-full object-cover ring-1 ring-[#ece7e1]"
        loading="lazy"
        onError={() => setBroken(true)}
      />
    );
  }
  return (
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#f3ede4] to-[#ece3d5] text-sm font-semibold text-black/55 ring-1 ring-[#ece7e1]">
      {initial}
    </span>
  );
}

function LogoMark({
  label,
  logoUrl,
  className = "h-5 w-5",
}: {
  label: string;
  logoUrl?: string | null;
  className?: string;
}) {
  const [broken, setBroken] = React.useState(false);
  if (!logoUrl || broken) return null;
  return (
    <img
      src={logoUrl}
      alt=""
      title={label}
      className={`${className} rounded object-cover bg-white ring-1 ring-[#ece7e1]`}
      loading="lazy"
      onError={() => setBroken(true)}
    />
  );
}

function orgKey(value?: string | null) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b(at|the|of|and)\b/g, " ")
    .replace(/\b(co\.?|company|inc\.?|incorporated|llc|ltd\.?|limited|corp\.?|corporation|university|college|institute|private)\b/g, " ")
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

function logoDomainKey(logoUrl?: string | null) {
  const value = String(logoUrl || "");
  const match = value.match(/[?&]domain=([^&]+)/i);
  if (match?.[1]) return decodeURIComponent(match[1]).toLowerCase();
  return value.trim().toLowerCase() || null;
}

function cleanLocation(value?: string | null): string | null {
  const text = String(value || "").trim();
  if (!text) return null;
  if (/privacy|cookie|choices|consent|california privacy/i.test(text)) return null;
  return text;
}

function shortSchoolName(school: string) {
  return school
    .replace(/\s*[–—-]\s*.*$/, "")
    .replace(/,\s*(Eller|Ira A\. Fulton|Polytechnic).*$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function CredentialLogoRow({
  items,
}: {
  items: Array<{ key: string; label: string; logoUrl: string }>;
}) {
  const [failed, setFailed] = React.useState<Record<string, boolean>>({});
  const visible = items.filter((item) => !failed[item.key]);
  if (visible.length === 0) return null;

  return (
    <div className="mt-3 flex items-center gap-2">
      <div className="flex items-center gap-1">
        {items.map((item) =>
          failed[item.key] ? null : (
            <img
              key={item.key}
              src={item.logoUrl}
              alt=""
              title={item.label}
              className="h-6 w-6 rounded object-cover bg-white ring-1 ring-[#ece7e1]"
              loading="lazy"
              onError={() => setFailed((prev) => ({ ...prev, [item.key]: true }))}
            />
          )
        )}
      </div>
      <p className="line-clamp-1 text-[11px] text-black/40">
        {visible
          .slice(0, 3)
          .map((item) => shortSchoolName(item.label))
          .join(" · ")}
        {visible.length > 3 ? " +" : ""}
      </p>
    </div>
  );
}

function pickProofBullets(rec: Recommendation, reason: string | null): string[] {
  const bullets: string[] = [];
  const seen = new Set<string>();
  const push = (value?: string | null) => {
    const text = String(value || "").trim();
    if (!text || text.length < 8) return;
    const key = text.toLowerCase();
    if (seen.has(key)) return;
    if (reason && key.includes(reason.toLowerCase().slice(0, 36))) return;
    seen.add(key);
    bullets.push(text);
  };

  for (const signal of rec.founderSignals || []) {
    if (/role-?fit|why (they )?match|reason to hire/i.test(signal.label)) continue;
    push(signal.detail);
    if (bullets.length >= 2) break;
  }
  if (bullets.length < 2) {
    for (const highlight of rec.founderHighlights || []) {
      push(highlight.detail || highlight.title);
      if (bullets.length >= 2) break;
    }
  }
  if (bullets.length < 2 && rec.projects?.[0]?.projectName) {
    push(`Shipped ${rec.projects[0].projectName}`);
  }
  return bullets;
}

const RecommendationCard: React.FC<{
  rec: Recommendation;
  inviteBusy: string | null;
  onInvite: () => void;
  onPass: () => void;
}> = ({ rec, inviteBusy, onInvite, onPass }) => {
  const skills = (rec.domainSkillsMatched?.length ? rec.domainSkillsMatched : rec.topSkills || []).slice(0, 4);
  const experiences = rec.experiences || [];
  const current = experiences.find((item) => item.isCurrent) || experiences[0];
  const education = rec.education?.[0] || null;
  const verified = Boolean(rec.builderVerificationLabel && rec.builderVerificationLabel !== "Unverified");
  const links = sanitizeBuilderProfileLinks(rec.links || {});
  const location = cleanLocation(rec.location);
  const reason =
    toFounderFacingWhyHire(
      String(rec.whyTheyMatch || "").trim() ||
        String(rec.teasers?.agentTrace?.roleFitTrace?.roleSummary || "").trim() ||
        String(rec.teasers?.agentTrace?.visibleInsight || "").trim() ||
        "",
      rec.name
    ) || "Strong match from projects and profile proof.";
  const proofBullets = pickProofBullets(rec, reason).slice(0, 2);
  const primaryProject = rec.projects?.[0] || null;
  const projectHref =
    websiteHref(primaryProject?.links?.demo) ||
    githubProfileHref(primaryProject?.links?.github) ||
    hrefForProfileField("devpost", primaryProject?.links?.devpost);

  const companyLogo = current?.company
    ? resolveTrustedCompanyLogoUrl(current.company, current.companyLogoUrl, current.companyLinkedInUrl)
    : null;
  const schoolLogo = education
    ? resolveTrustedCompanyLogoUrl(education.school, education.schoolLogoUrl)
    : null;

  const credentialLogos = (() => {
    const items: Array<{ key: string; label: string; logoUrl: string }> = [];
    const seenNames = new Set<string>();
    const seenDomains = new Set<string>();

    // Skip orgs already shown in the role / school rows above.
    for (const shown of [current?.company, education?.school]) {
      const key = orgKey(shown);
      if (key) seenNames.add(key);
    }
    for (const shownLogo of [companyLogo, schoolLogo]) {
      const domain = logoDomainKey(shownLogo);
      if (domain) seenDomains.add(domain);
    }

    const push = (label?: string | null, logoUrl?: string | null) => {
      const name = String(label || "").trim();
      const resolved = String(logoUrl || "").trim();
      if (!name || !resolved) return;
      if (/^(none|n\/a|part-time|full-time|internship|career break|unemployed)$/i.test(name)) return;
      const key = orgKey(name);
      const domain = logoDomainKey(resolved);
      if (!key || seenNames.has(key)) return;
      if (domain && seenDomains.has(domain)) return;
      // Soft overlap: "EdPlus at Arizona State University" vs "Arizona State University"
      for (const existing of seenNames) {
        if (key.includes(existing) || existing.includes(key)) return;
      }
      seenNames.add(key);
      if (domain) seenDomains.add(domain);
      items.push({ key, label: name, logoUrl: resolved });
    };

    for (const exp of experiences) {
      if (exp === current) continue;
      push(
        exp.company,
        resolveTrustedCompanyLogoUrl(exp.company || "", exp.companyLogoUrl, exp.companyLinkedInUrl)
      );
      if (items.length >= 4) break;
    }
    for (const edu of (rec.education || []).slice(1)) {
      push(edu.school, resolveTrustedCompanyLogoUrl(edu.school, edu.schoolLogoUrl));
      if (items.length >= 4) break;
    }
    return items;
  })();

  return (
    <article className="rounded-2xl border border-[#ece7e1] bg-white p-4 shadow-[0_1px_3px_rgba(16,24,40,0.04)] transition hover:border-[#ec9149]/35 hover:shadow-[0_8px_24px_rgba(16,24,40,0.06)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <Avatar name={rec.name} avatarUrl={rec.avatarUrl} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <a
                href={`/founder/builders/${rec.builderId}`}
                className="truncate text-[15px] font-semibold text-black hover:underline"
              >
                {rec.name}
              </a>
              {verified ? <BadgeCheck className="h-3.5 w-3.5 text-[#ec9149]" /> : null}
              {rec.matchLabel ? (
                <span className="rounded-full border border-[#ec9149]/25 bg-[#fff7ef] px-2 py-0.5 text-[10px] font-semibold text-[#c56a12]">
                  {rec.matchLabel}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 line-clamp-1 text-sm text-black/50">{rec.headline || "Builder"}</p>
            <p className="mt-1 text-[11px] text-black/40">
              {[location, rec.availabilityNote].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-black/35">Fit</p>
          <p className="text-xl font-semibold text-black">{Math.round(rec.matchScore || 0)}%</p>
          {rec.proofStrengthLabel ? (
            <p className="mt-0.5 text-[10px] font-medium text-[#c56a12]">{rec.proofStrengthLabel}</p>
          ) : null}
        </div>
      </div>

      {(current?.company || education) && (
        <div className="mt-3 flex flex-col gap-1.5">
          {current?.company ? (
            <div className="flex items-center gap-2 text-[12px] text-black/60">
              <LogoMark label={current.company} logoUrl={companyLogo} />
              <span className="line-clamp-1">
                {[current.title, current.company].filter(Boolean).join(" · ")}
              </span>
            </div>
          ) : null}
          {education ? (
            <div className="flex items-center gap-2 text-[12px] text-black/55">
              <LogoMark label={education.school} logoUrl={schoolLogo} />
              <span className="inline-flex min-w-0 items-center gap-1">
                <GraduationCap className="h-3 w-3 shrink-0 text-black/35" />
                <span className="line-clamp-1">
                  {[education.degree || education.field, shortSchoolName(education.school)].filter(Boolean).join(" · ")}
                </span>
              </span>
            </div>
          ) : null}
        </div>
      )}

      {credentialLogos.length > 0 ? (
        <CredentialLogoRow items={credentialLogos} />
      ) : null}

      <div className="mt-3 rounded-xl border border-[#ec9149]/30 bg-[#fff7ef] px-3 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#c56a12]">Why hire</p>
        <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-black/85">{reason}</p>
      </div>

      {proofBullets.length ? (
        <ul className="mt-2.5 space-y-1.5">
          {proofBullets.map((bullet) => (
            <li key={bullet} className="flex gap-2 text-[13px] leading-snug text-black/60">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ec9149]" />
              <span className="line-clamp-2">{bullet}</span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {primaryProject ? (
          projectHref ? (
            <a
              href={projectHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex max-w-full items-center gap-1 rounded-full border border-[#ece7e1] bg-[#fdfaf7] px-2.5 py-1 text-[11px] font-medium text-black/60 hover:bg-[#f3ede4]"
            >
              <span className="truncate">{primaryProject.projectName}</span>
              <ExternalLink className="h-2.5 w-2.5 shrink-0" />
            </a>
          ) : (
            <span className="inline-flex max-w-full rounded-full border border-[#ece7e1] bg-[#fdfaf7] px-2.5 py-1 text-[11px] font-medium text-black/60">
              <span className="truncate">{primaryProject.projectName}</span>
            </span>
          )
        ) : null}
        {skills.map((skill) => (
          <span key={skill} className="rounded-full border border-[#ece7e1] px-2.5 py-1 text-[11px] text-black/55">
            {skill}
          </span>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#ece7e1] pt-3">
        <div className="flex items-center gap-1.5">
          {links.linkedin ? (
            <a
              href={links.linkedin}
              target="_blank"
              rel="noreferrer"
              className="grid h-8 w-8 place-items-center rounded-lg border border-[#ece7e1] text-black/45 hover:bg-[#fdfaf7] hover:text-black"
              aria-label={`${rec.name} LinkedIn`}
            >
              <Linkedin className="h-3.5 w-3.5" />
            </a>
          ) : null}
          {links.github ? (
            <a
              href={links.github}
              target="_blank"
              rel="noreferrer"
              className="grid h-8 w-8 place-items-center rounded-lg border border-[#ece7e1] text-black/45 hover:bg-[#fdfaf7] hover:text-black"
              aria-label={`${rec.name} GitHub`}
            >
              <Github className="h-3.5 w-3.5" />
            </a>
          ) : null}
          {links.portfolio ? (
            <a
              href={links.portfolio}
              target="_blank"
              rel="noreferrer"
              className="grid h-8 w-8 place-items-center rounded-lg border border-[#ece7e1] text-black/45 hover:bg-[#fdfaf7] hover:text-black"
              aria-label={`${rec.name} portfolio`}
            >
              <Globe className="h-3.5 w-3.5" />
            </a>
          ) : null}
          <a
            href={`/founder/builders/${rec.builderId}`}
            className="inline-flex h-8 items-center rounded-lg px-2 text-xs font-medium text-black/50 hover:bg-[#fdfaf7] hover:text-black"
          >
            Profile
          </a>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPass}
            className="inline-flex h-9 items-center rounded-lg border border-[#ece7e1] px-3 text-sm font-semibold text-black hover:bg-[#fdfaf7]"
          >
            Pass
          </button>
          <button
            type="button"
            onClick={onInvite}
            disabled={rec.introRequested || inviteBusy === rec.builderId}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#ec9149] px-3 text-sm font-semibold text-white hover:bg-[#dd7f36] disabled:opacity-50"
          >
            {inviteBusy === rec.builderId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {rec.introRequested ? "Invited" : "Invite"}
          </button>
        </div>
      </div>
    </article>
  );
};

const UpgradeWallCard: React.FC<{ onUpgrade: () => void }> = ({ onUpgrade }) => (
  <div className="relative overflow-hidden rounded-2xl border border-[#ece7e1] bg-white">
    <div className="pointer-events-none select-none blur-[6px] opacity-70" aria-hidden>
      <div className="space-y-3 p-4">
        <div className="flex items-start gap-3">
          <span className="h-11 w-11 rounded-full bg-[#f3ede4]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-36 rounded bg-[#ece7e1]" />
            <div className="h-3 w-48 rounded bg-[#f0ebe4]" />
          </div>
          <div className="h-8 w-10 rounded bg-[#ece7e1]" />
        </div>
        <div className="h-16 rounded-xl bg-[#fff7ef]" />
        <div className="flex gap-2">
          <div className="h-6 w-16 rounded-full bg-[#ece7e1]" />
          <div className="h-6 w-20 rounded-full bg-[#ece7e1]" />
        </div>
      </div>
    </div>
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/55 px-6 text-center backdrop-blur-[2px]">
      <p className="text-sm font-semibold text-black">Upgrade to see more</p>
      <p className="mt-1 text-xs text-black/50">Free includes 5 recommendations per search.</p>
      <button
        type="button"
        onClick={onUpgrade}
        className="mt-3 inline-flex h-9 items-center rounded-xl bg-[#ec9149] px-4 text-sm font-bold text-white hover:bg-[#dd7f36]"
      >
        Upgrade
      </button>
    </div>
  </div>
);

const FounderHomeV2Inner: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const checkoutStartedRef = useRef(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const bootstrappedRef = useRef(false);
  const loadRequestRef = useRef(0);
  const panelAnimRef = useRef(0);

  const [tabs, setTabs] = useState<ChatTab[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [plan, setPlan] = useState<BillingPlan>("free");
  const [pageLoading, setPageLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showIntro, setShowIntro] = useState(false);
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; upgradeTarget: PlanId; reason?: string }>({
    open: false,
    upgradeTarget: "growth",
  });

  const [chat, setChat] = useState<AgentChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [thinkingSteps, setThinkingSteps] = useState<string[]>(["Reading your message…"]);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [recsLoading, setRecsLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [inviteBusy, setInviteBusy] = useState<string | null>(null);
  const [panelKey, setPanelKey] = useState(0);
  const [switching, setSwitching] = useState(false);

  const firstName = useMemo(() => {
    const raw = (user?.name || "there").split(" ")[0];
    if (raw.includes("@") || raw.includes(".")) return "there";
    return raw;
  }, [user]);

  const activeTab = tabs.find((tab) => tab.id === activeId) || null;
  const isDraft = Boolean(activeTab?.draft);
  const workspaceLoading = switching || chatLoading || recsLoading;
  const showSplit = Boolean(
    activeId &&
      !isDraft &&
      (workspaceLoading || chat.length > 0 || recommendations.length > 0 || searching || chatSending)
  );
  const freePlan = plan === "free";
  const visibleRecs = freePlan ? recommendations.slice(0, FREE_VISIBLE) : recommendations;
  const showUpgradeWall = freePlan && recommendations.length >= FREE_VISIBLE && !workspaceLoading;

  const syncUrl = useCallback((chatId: string | null) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (!chatId || chatId === "new") url.searchParams.delete("chat");
    else url.searchParams.set("chat", chatId);
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
  }, []);

  const openUpgrade = (reason?: string) => {
    setUpgradeModal({ open: true, upgradeTarget: "growth", reason });
  };

  useEffect(() => {
    if (!loading && !user) {
      const redirect = `${window.location.pathname}${window.location.search}`;
      window.location.href = `/auth/login?redirect=${encodeURIComponent(redirect)}`;
    }
    if (!loading && user && user.accountType !== "founder" && user.role !== "founder" && user.role !== "admin") {
      if (user.role === "user" && !user.accountType) {
        const redirect = `${window.location.pathname}${window.location.search}`;
        window.location.href = `/auth/select-role?redirect=${encodeURIComponent(redirect)}`;
      } else {
        window.location.href = "/access-denied?area=founder";
      }
    }
  }, [loading, user]);

  useEffect(() => {
    if (!loading && user && user.onboardingStatus && user.onboardingStatus !== "complete") {
      const params = new URLSearchParams(window.location.search);
      const hasCheckoutIntent = params.get("checkout_plan") === "growth" || params.get("checkout_plan") === "custom";
      if (!hasCheckoutIntent) setShowIntro(true);
    }
  }, [loading, user]);

  useEffect(() => {
    if (checkoutStartedRef.current || loading || !user) return;
    if (user.accountType !== "founder" && user.role !== "founder") return;
    const params = new URLSearchParams(window.location.search);
    const checkoutPlan = params.get("checkout_plan");
    if (checkoutPlan !== "growth" && checkoutPlan !== "custom") return;

    checkoutStartedRef.current = true;
    const interval = params.get("checkout_interval") === "yearly" ? "yearly" : "monthly";
    setBusy(true);
    setError("");

    void (async () => {
      try {
        const res = await fetch("/api/billing/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ plan: checkoutPlan, interval }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.success || !data.url) {
          throw new Error(data.error || "Could not start checkout.");
        }
        window.location.href = data.url;
      } catch (checkoutError) {
        const url = new URL(window.location.href);
        url.searchParams.delete("checkout_plan");
        url.searchParams.delete("checkout_interval");
        window.history.replaceState({}, "", `${url.pathname}${url.search}`);
        setError(checkoutError instanceof Error ? checkoutError.message : "Could not start checkout.");
        setBusy(false);
      }
    })();
  }, [loading, user]);

  const bumpPanel = useCallback(() => {
    panelAnimRef.current += 1;
    setPanelKey(panelAnimRef.current);
  }, []);

  const resetWorkspace = useCallback(() => {
    setChat([]);
    setSessionId(null);
    setRecommendations([]);
    setQuickReplies([]);
    setMessage("");
    setError("");
    setSearching(false);
    setInviteBusy(null);
  }, []);

  const loadChatSession = useCallback(async (jobId: string) => {
    const requestId = ++loadRequestRef.current;
    setChatLoading(true);
    setRecsLoading(true);
    setSwitching(true);
    setError("");
    try {
      const [roleRes, chatRes] = await Promise.all([
        fetch(`/api/founder/roles/${jobId}`, { credentials: "include" }),
        fetch(`/api/founder/roles/${jobId}/chat`, { credentials: "include" }),
      ]);
      if (requestId !== loadRequestRef.current) return;

      const roleData = await roleRes.json().catch(() => null);
      const chatData = await chatRes.json().catch(() => null);
      if (requestId !== loadRequestRef.current) return;

      if (roleData?.success) {
        if (roleData.job) {
          setTabs((prev) =>
            prev.map((tab) =>
              tab.id === jobId ? { ...tab, title: tabTitleFromJob(roleData.job), draft: false } : tab
            )
          );
        }
        setRecommendations(Array.isArray(roleData.recommendations) ? roleData.recommendations : []);
      } else {
        setRecommendations([]);
      }

      if (chatData?.success) {
        if (chatData.session?.id) setSessionId(chatData.session.id);
        const history = (Array.isArray(chatData.history) ? chatData.history : [])
          .filter((m: { role?: string; content?: string }) => (m.role === "founder" || m.role === "assistant") && m.content)
          .map((m: { role: "founder" | "assistant"; content: string }) => ({
            role: m.role,
            content: String(m.content),
          }));
        setChat(history);
        setQuickReplies(Array.isArray(chatData.quickReplies) ? chatData.quickReplies.map(String).filter(Boolean) : []);
      } else {
        setChat([]);
        setSessionId(null);
        setQuickReplies([]);
      }
    } catch {
      if (requestId !== loadRequestRef.current) return;
      setError("Could not load this chat.");
      setChat([]);
      setRecommendations([]);
    } finally {
      if (requestId !== loadRequestRef.current) return;
      setChatLoading(false);
      setRecsLoading(false);
      setSwitching(false);
    }
  }, []);

  const selectTab = useCallback(
    (tabId: string) => {
      if (tabId === activeId && !switching) return;
      bumpPanel();
      setActiveId(tabId);
      syncUrl(tabId === "new" ? null : tabId);
      resetWorkspace();
      if (tabId === "new") {
        loadRequestRef.current += 1;
        setChatLoading(false);
        setRecsLoading(false);
        setSwitching(false);
        return;
      }
      void loadChatSession(tabId);
    },
    [activeId, bumpPanel, loadChatSession, resetWorkspace, switching, syncUrl]
  );

  const createDraftTab = useCallback(() => {
    const existing = tabs.find((tab) => tab.draft);
    if (existing) {
      selectTab(existing.id);
      return;
    }
    bumpPanel();
    loadRequestRef.current += 1;
    setTabs((prev) => [{ id: "new", title: "New chat", draft: true }, ...prev]);
    setActiveId("new");
    syncUrl(null);
    resetWorkspace();
    setChatLoading(false);
    setRecsLoading(false);
    setSwitching(false);
  }, [bumpPanel, resetWorkspace, selectTab, syncUrl, tabs]);

  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;

    void (async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const guestHire = params.get("guestHire");
        if (guestHire) {
          const claimRes = await fetch("/api/founder/guest-hire/claim", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ token: guestHire }),
          });
          const claimData = await claimRes.json().catch(() => null);
          if (claimData?.success && claimData.next) {
            window.location.href = claimData.next;
            return;
          }
          const url = new URL(window.location.href);
          url.searchParams.delete("guestHire");
          window.history.replaceState({}, "", `${url.pathname}${url.search}`);
        }

        const res = await fetch("/api/founder/roles", { credentials: "include" });
        const data = await res.json().catch(() => null);
        const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
        const nextPlan = (data?.billing?.account?.plan || data?.billing?.entitlements?.plan || "free") as BillingPlan;
        setPlan(nextPlan);

        const nextTabs: ChatTab[] = jobs.map((job: { id: string; title?: string; roleTitle?: string }) => ({
          id: job.id,
          title: tabTitleFromJob(job),
        }));

        const requested = params.get("chat");
        const wantNew = params.get("new") === "1";

        if (wantNew || nextTabs.length === 0) {
          const withDraft = [{ id: "new", title: "New chat", draft: true }, ...nextTabs];
          setTabs(withDraft);
          setActiveId("new");
          syncUrl(null);
          if (wantNew) {
            const url = new URL(window.location.href);
            url.searchParams.delete("new");
            window.history.replaceState({}, "", `${url.pathname}${url.search}`);
          }
        } else {
          setTabs(nextTabs);
          const initial = nextTabs.find((tab) => tab.id === requested)?.id || nextTabs[0]?.id || null;
          setActiveId(initial);
          if (initial) {
            syncUrl(initial);
            await loadChatSession(initial);
          }
        }
      } catch {
        setError("Could not load your chats.");
        setTabs([{ id: "new", title: "New chat", draft: true }]);
        setActiveId("new");
      } finally {
        setPageLoading(false);
      }
    })();
  }, [loadChatSession, syncUrl]);

  const refreshRecommendations = async (jobId: string) => {
    setSearching(true);
    try {
      const res = await fetch(`/api/founder/roles/${jobId}`, { credentials: "include" });
      const data = await res.json().catch(() => null);
      if (data?.success) {
        setRecommendations(Array.isArray(data.recommendations) ? data.recommendations : []);
        if (data.job) {
          setTabs((prev) =>
            prev.map((tab) => (tab.id === jobId ? { ...tab, title: tabTitleFromJob(data.job), draft: false } : tab))
          );
        }
      }
    } catch {
      // keep current list
    } finally {
      setSearching(false);
    }
  };

  const ensureJobId = async (query: string): Promise<string | null> => {
    if (activeId && activeId !== "new" && !isDraft) return activeId;

    const res = await fetch("/api/founder/roles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ query }),
    });
    const data = await res.json().catch(() => null);
    if (res.status === 402 && data?.upgradeTarget) {
      openUpgrade(data.error || "Upgrade to start another search.");
      return null;
    }
    if (!res.ok || !data?.success || !data?.jobId) {
      setError(data?.error || "Could not start chat.");
      return null;
    }

    const jobId = String(data.jobId);
    const title = tabTitleFromJob({ title: query.slice(0, 40) });
    setTabs((prev) => {
      const withoutDraft = prev.filter((tab) => !tab.draft && tab.id !== jobId);
      return [{ id: jobId, title }, ...withoutDraft];
    });
    setActiveId(jobId);
    syncUrl(jobId);
    return jobId;
  };

  const sendChatMessage = async (rawMessage: string) => {
    const nextMessage = rawMessage.trim();
    if (!nextMessage || chatSending) return;

    setChatSending(true);
    setError("");
    setMessage("");
    setQuickReplies([]);
    setThinkingSteps(inferChatThinkingSteps(nextMessage));
    setChat((prev) => [...prev, { role: "founder", content: nextMessage }]);

    const progressTimers = [
      window.setTimeout(() => {
        setThinkingSteps((prev) => appendThinkingStep(prev, "Talking to the hiring agent…"));
      }, 1200),
      window.setTimeout(() => {
        setThinkingSteps((prev) => appendThinkingStep(prev, "Preparing a short reply…"));
      }, 2800),
    ];

    try {
      const jobId = await ensureJobId(nextMessage);
      if (!jobId) {
        setChat((prev) => prev.slice(0, -1));
        setMessage(nextMessage);
        return;
      }

      const res = await fetch(`/api/founder/roles/${jobId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ message: nextMessage, sessionId }),
      });
      const data = await res.json().catch(() => null);
      if (data?.success) {
        if (data.session?.id) setSessionId(data.session.id);
        if (data.job) {
          setTabs((prev) =>
            prev.map((tab) => (tab.id === jobId ? { ...tab, title: tabTitleFromJob(data.job), draft: false } : tab))
          );
        }
        setChat((prev) => [...prev, { role: "assistant", content: String(data.message || "Updated.").trim() || "Updated." }]);
        if (Array.isArray(data.quickReplies)) {
          setQuickReplies(data.quickReplies.map(String).filter(Boolean));
        }
        if (data.searchRan || data.shortlistChanged) {
          setThinkingSteps((prev) => appendThinkingStep(prev, "Refreshing recommendations…"));
          void refreshRecommendations(jobId);
        }
      } else {
        setChat((prev) => [...prev, { role: "assistant", content: data?.error || "I could not update that." }]);
      }
    } catch {
      setChat((prev) => [...prev, { role: "assistant", content: "Network error. Please try again." }]);
    } finally {
      for (const timer of progressTimers) window.clearTimeout(timer);
      setChatSending(false);
    }
  };

  const closeTab = async (tabId: string, event: React.MouseEvent) => {
    event.stopPropagation();
    const remaining = tabs.filter((tab) => tab.id !== tabId);
    const closingActive = activeId === tabId;

    if (tabId !== "new") {
      void fetch(`/api/founder/roles/${tabId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: "closed" }),
      }).catch(() => null);
    }

    if (remaining.length === 0) {
      bumpPanel();
      loadRequestRef.current += 1;
      setTabs([{ id: "new", title: "New chat", draft: true }]);
      setActiveId("new");
      syncUrl(null);
      resetWorkspace();
      setChatLoading(false);
      setRecsLoading(false);
      setSwitching(false);
      return;
    }

    setTabs(remaining);
    if (closingActive) {
      selectTab(remaining[0].id);
    }
  };

  const invite = async (builderId: string) => {
    if (!activeId || activeId === "new" || inviteBusy) return;
    setInviteBusy(builderId);
    try {
      const summaryRes = await fetch("/api/billing/summary", { credentials: "include" });
      const summary = await summaryRes.json().catch(() => ({}));
      if (summary?.entitlements?.lifecycleAccess !== "enabled") {
        openUpgrade("Unlock Growth to invite builders and continue hiring.");
        return;
      }
      const res = await fetch("/api/founder/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ jobId: activeId, builderId }),
      });
      const data = await res.json().catch(() => ({}));
      if (data.success) {
        setRecommendations((prev) =>
          prev.map((rec) => (rec.builderId === builderId ? { ...rec, introRequested: true } : rec))
        );
      } else if (res.status === 402 && data.upgradeTarget) {
        openUpgrade(data.error);
      } else {
        setError(data.error || "Could not invite this builder.");
      }
    } finally {
      setInviteBusy(null);
    }
  };

  const passBuilder = async (builderId: string) => {
    if (!activeId || activeId === "new") return;
    const res = await fetch("/api/agent/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        action: "reject_builder",
        payload: { opportunityId: activeId, builderId },
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (data.success) {
      setRecommendations((prev) => prev.filter((rec) => rec.builderId !== builderId));
    } else {
      setError(data.error || "Could not pass on this builder.");
    }
  };

  const emptyState = (
    <p className="text-center text-[clamp(1.35rem,2.4vw,1.85rem)] font-medium tracking-tight text-black/35">
      Lets make your first hire.
    </p>
  );

  return (
    <div className="flex h-dvh overflow-hidden bg-white">
      {showIntro ? <FounderContextIntroModals onFinish={() => setShowIntro(false)} /> : null}
      <FounderRail onLogout={() => void logout()} initial={firstName.slice(0, 1).toUpperCase()} />

      <main className="bui-agent relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#ece7e1] px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            {tabs.map((tab) => {
              const active = tab.id === activeId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  className={`group relative inline-flex max-w-[220px] items-center gap-2 rounded-xl border px-3 py-2 text-sm transition-all duration-200 ease-out ${
                    active
                      ? "border-[#ece7e1] bg-[#fdfaf7] font-semibold text-black shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
                      : "border-transparent text-black/45 hover:border-[#ece7e1] hover:bg-[#fdfaf7] hover:text-black/70"
                  }`}
                >
                  <span className="truncate">{tab.title}</span>
                  {active && workspaceLoading ? (
                    <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-[#ec9149]/25 border-t-[#ec9149]" aria-hidden />
                  ) : (
                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={`Close ${tab.title}`}
                      onClick={(event) => void closeTab(tab.id, event)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          void closeTab(tab.id, event as unknown as React.MouseEvent);
                        }
                      }}
                      className="grid h-5 w-5 place-items-center rounded-md text-black/35 opacity-70 transition hover:bg-black/5 hover:text-black group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={createDraftTab}
            aria-label="New chat"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#ece7e1] text-black/45 transition duration-200 hover:bg-[#fdfaf7] hover:text-black"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {pageLoading || busy ? (
          <section className="flex min-h-0 flex-1 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#ec9149]" />
          </section>
        ) : (
          <section className="flex min-h-0 flex-1 flex-col overflow-hidden p-3 sm:p-4 lg:p-5">
            <div key={panelKey} className="bui-panel-enter flex min-h-0 flex-1 flex-col overflow-hidden">
              {showSplit ? (
                <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
                  <AgentChatPanel
                    className="min-h-0 flex-1 overflow-hidden lg:h-full"
                    showHeader={false}
                    messages={workspaceLoading ? [] : chat}
                    loading={workspaceLoading}
                    sending={chatSending}
                    thinkingSteps={thinkingSteps}
                    value={message}
                    onChange={setMessage}
                    onSend={() => void sendChatMessage(message)}
                    quickReplies={workspaceLoading ? [] : quickReplies}
                    onQuickReply={(reply) => void sendChatMessage(reply)}
                    placeholder={PLACEHOLDER}
                    endRef={chatEndRef}
                    voiceEnabled
                    emptyState={emptyState}
                    loadingFallback={<ChatLoadingFallback />}
                  />

                  <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] border border-[#ece7e1] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.04)] lg:h-full">
                    <div className="shrink-0 border-b border-[#ece7e1] px-4 py-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-semibold text-black">Recommendations</p>
                          <p className="mt-0.5 text-xs text-black/45">
                            {workspaceLoading ? "Loading matched builders…" : "Builders matched while you chat."}
                          </p>
                        </div>
                        {!workspaceLoading && visibleRecs.length > 0 ? (
                          <span className="rounded-full bg-[#f3ede4] px-2 py-0.5 text-[11px] font-semibold text-black/55">
                            {visibleRecs.length}
                            {freePlan ? ` / ${FREE_VISIBLE}` : ""}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
                      {workspaceLoading ? <RecommendationsLoadingFallback /> : null}

                      {!workspaceLoading && searching ? (
                        <div className="rounded-xl border border-[#ece7e1] bg-[#fffcfa] px-3.5 py-3">
                          <LoadingState
                            active
                            variant="orbit"
                            label={visibleRecs.length ? "Updating matches" : "Searching builders"}
                            captions={
                              visibleRecs.length
                                ? ["Refreshing ranked shortlist…", "Re-scoring against this role…"]
                                : SEARCH_CAPTIONS
                            }
                          />
                        </div>
                      ) : null}

                      {!workspaceLoading && !searching && visibleRecs.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#e3ddd4] p-8 text-center">
                          <p className="text-sm text-black/45">
                            {error || "Ask for the kind of person you want. Matches show up here."}
                          </p>
                        </div>
                      ) : null}

                      {!workspaceLoading
                        ? visibleRecs.map((rec) => (
                            <RecommendationCard
                              key={rec.builderId}
                              rec={rec}
                              inviteBusy={inviteBusy}
                              onInvite={() => void invite(rec.builderId)}
                              onPass={() => void passBuilder(rec.builderId)}
                            />
                          ))
                        : null}

                      {showUpgradeWall ? (
                        <UpgradeWallCard
                          onUpgrade={() =>
                            openUpgrade("Upgrade to Growth to unlock more recommendations per search.")
                          }
                        />
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] border border-[#ece7e1] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.04),0_8px_24px_rgba(16,24,40,0.04)]">
                  <AgentChatPanel
                    className="h-full min-h-0 flex-1 border-0 shadow-none"
                    showHeader={false}
                    messages={chat}
                    loading={false}
                    sending={chatSending}
                    thinkingSteps={thinkingSteps}
                    value={message}
                    onChange={setMessage}
                    onSend={() => void sendChatMessage(message)}
                    quickReplies={quickReplies}
                    onQuickReply={(reply) => void sendChatMessage(reply)}
                    placeholder={PLACEHOLDER}
                    endRef={chatEndRef}
                    voiceEnabled
                    emptyState={emptyState}
                  />
                </div>
              )}
            </div>
            {error ? <p className="mt-2 shrink-0 text-sm font-medium text-red-500">{error}</p> : null}
          </section>
        )}
      </main>

      <FounderUpgradeModal
        open={upgradeModal.open}
        onClose={() => setUpgradeModal((prev) => ({ ...prev, open: false }))}
        upgradeTarget={upgradeModal.upgradeTarget}
        reason={upgradeModal.reason}
      />
    </div>
  );
};

export const FounderHomeV2Page: React.FC = () => (
  <AuthProvider>
    <FounderHomeV2Inner />
  </AuthProvider>
);

export default FounderHomeV2Page;
