import React from "react";
import { ArrowRight, Clock } from "lucide-react";

export type FounderRoleTileData = {
  id: string;
  title?: string;
  roleTitle?: string;
  company?: string | null;
  status?: string;
  skillsNeeded?: string[];
  createdAt?: string;
  updatedAt?: string;
  lastSearchAt?: string | null;
  jobType?: string | null;
  workType?: string | null;
  workMode?: string | null;
  location?: string | null;
  locationPreference?: string | null;
  salary?: string | null;
  budget?: string | null;
  recommendationLimit?: number | null;
  strongMatchCount?: number;
  statusPresentation?: {
    label: string;
    tone: "neutral" | "active" | "success";
  };
  pipeline?: {
    recommended: number;
    strongMatches?: number;
    contacted: number;
    accepted: number;
    trial: number;
    hired: number;
  };
};

function formatRelativeTime(iso?: string | null) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function statusClasses(tone: "neutral" | "active" | "success" = "neutral") {
  if (tone === "success") return "bg-emerald-50 text-emerald-700 ring-emerald-100";
  if (tone === "active") return "bg-[#fff4ea] text-[#c45f12] ring-[#f6dcc3]";
  return "bg-[#f3ede4] text-black/55 ring-[#ece7e1]";
}

export const FounderRoleTile: React.FC<{ role: FounderRoleTileData }> = ({ role }) => {
  const title = role.title || role.roleTitle || "Untitled role";
  const status = role.statusPresentation || { label: "Setting up", tone: "neutral" as const };
  const skills = (role.skillsNeeded || []).slice(0, 4);
  const extraSkills = Math.max((role.skillsNeeded || []).length - skills.length, 0);
  const recommended = role.pipeline?.recommended ?? 0;
  const strongFits = role.strongMatchCount || role.pipeline?.strongMatches || 0;
  const hasSearch = recommended > 0 || Boolean(role.lastSearchAt);
  const updatedLabel = formatRelativeTime(role.lastSearchAt || role.updatedAt || role.createdAt);
  const meta = [role.company, role.jobType || role.workType, role.workMode || role.location || role.locationPreference]
    .filter(Boolean)
    .join(" · ");

  const summaryParts: string[] = [];
  if (hasSearch) {
    summaryParts.push(`${recommended} builder${recommended === 1 ? "" : "s"}`);
    if (strongFits > 0) summaryParts.push(`${strongFits} strong fit${strongFits === 1 ? "" : "s"}`);
  } else {
    summaryParts.push("Ready to search");
  }

  return (
    <a
      href={`/founder/home?chat=${role.id}`}
      className="group flex items-center gap-4 rounded-2xl border border-[#ece7e1] bg-white px-5 py-4 transition hover:border-[#ec9149]/40 hover:bg-[#fffaf6] sm:px-6 sm:py-5"
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-[17px] font-bold tracking-tight text-black">{title}</h3>
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${statusClasses(status.tone)}`}>
            {status.label}
          </span>
        </div>

        {meta ? <p className="mt-1 truncate text-sm text-black/45">{meta}</p> : null}

        {skills.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {skills.map((skill) => (
              <span key={skill} className="rounded-md bg-[#f3ede4] px-2 py-0.5 text-[11px] font-semibold text-black/55">
                {skill}
              </span>
            ))}
            {extraSkills > 0 ? (
              <span className="rounded-md bg-[#f3ede4] px-2 py-0.5 text-[11px] font-semibold text-black/40">+{extraSkills}</span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-black/40">
          <span className="font-medium text-black/55">{summaryParts.join(" · ")}</span>
          {updatedLabel ? (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {updatedLabel}
            </span>
          ) : null}
        </div>
      </div>

      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-[#ec9149] transition group-hover:gap-1.5">
        {hasSearch ? "Continue" : "Start"}
        <ArrowRight className="h-4 w-4" />
      </span>
    </a>
  );
};

export default FounderRoleTile;
