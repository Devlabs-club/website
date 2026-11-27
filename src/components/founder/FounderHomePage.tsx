import React, { useEffect, useMemo, useRef, useState } from "react";
import { AuthProvider, useAuth } from "@/components/auth_manager";
import FounderContextIntroModals from "@/components/founder/FounderContextIntroModals";
import { FounderRail } from "@/components/founder/FounderRail";
import { FounderRoleTile, type FounderRoleTileData } from "@/components/founder/FounderRoleTile";
import { FounderUpgradeModal } from "@/components/founder/FounderUpgradeModal";
import type { PlanId } from "@/components/founder/FounderBillingCard";
import FounderHomePrompt from "@/components/founder/FounderHomePrompt";
import BuilderArcMarquee from "@/components/founder/BuilderArcMarquee";
import { Loader2, Plus } from "lucide-react";
import "@/components/founder/founderHomeArc.css";

type Role = FounderRoleTileData;

const FounderHomeInner: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const checkoutStartedRef = useRef(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [mode, setMode] = useState<"list" | "search">("search");
  const [busy, setBusy] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [error, setError] = useState("");
  const [showIntro, setShowIntro] = useState(false);
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; upgradeTarget: PlanId; reason?: string }>({
    open: false,
    upgradeTarget: "growth",
  });

  // Jump straight into a new search when linked here from "+ New Search".
  useEffect(() => {
    if (pageLoading) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("new") !== "1") return;
    const url = new URL(window.location.href);
    url.searchParams.delete("new");
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
    setMode("search");
  }, [pageLoading]);

  // P2: LinkedIn/company enrichment is optional. Lightweight intro for incomplete onboarding.
  useEffect(() => {
    if (!loading && user && user.onboardingStatus && user.onboardingStatus !== "complete") {
      const params = new URLSearchParams(window.location.search);
      const hasCheckoutIntent = params.get("checkout_plan") === "growth" || params.get("checkout_plan") === "custom";
      if (!hasCheckoutIntent) setShowIntro(true);
    }
  }, [loading, user]);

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
    if (checkoutStartedRef.current || loading || !user) return;
    if (user.accountType !== "founder" && user.role !== "founder") return;
    const params = new URLSearchParams(window.location.search);
    const plan = params.get("checkout_plan");
    if (plan !== "growth" && plan !== "custom") return;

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
          body: JSON.stringify({ plan, interval }),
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

  useEffect(() => {
    (async () => {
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
        const data = await res.json();
        if (data.success && Array.isArray(data.jobs) && data.jobs.length > 0) {
          setRoles(data.jobs);
          // Deep-link ?new=1 keeps search mode; otherwise show existing roles.
          if (params.get("new") !== "1") setMode("list");
        }
      } catch {
        setError("Could not load your roles.");
      } finally {
        setPageLoading(false);
      }
    })();
  }, []);

  const firstName = useMemo(() => {
    const raw = (user?.name || "there").split(" ")[0];
    // Avoid showing an email-local-part as the greeting.
    if (raw.includes("@") || raw.includes(".")) return "there";
    return raw;
  }, [user]);

  return (
    <div className="flex min-h-screen bg-white">
      {showIntro && <FounderContextIntroModals onFinish={() => setShowIntro(false)} />}
      <FounderRail onLogout={() => void logout()} initial={firstName.slice(0, 1).toUpperCase()} />

      <main className="relative min-w-0 flex-1 overflow-hidden">
        {pageLoading || busy ? (
          <section className="relative z-10 flex min-h-screen items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-[#ec9149]" />
          </section>
        ) : mode === "list" ? (
          <section className="relative z-10 mx-auto w-full max-w-[1220px] px-6 py-8 sm:px-8">
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-black">Continue your engineer search</h2>
                <p className="mt-1 text-sm text-black/50">
                  {roles.length} active {roles.length === 1 ? "search" : "searches"} · pick up where you left off
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMode("search")}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#ec9149] px-4 text-sm font-bold text-white transition hover:bg-[#dd7f36]"
              >
                <Plus className="h-4 w-4" />
                New Search
              </button>
            </div>

            <div className="grid gap-4">
              {roles.map((role) => (
                <FounderRoleTile key={role.id} role={role} />
              ))}
            </div>
            {error ? <p className="mt-4 text-sm font-medium text-red-500">{error}</p> : null}
          </section>
        ) : (
          <section className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-white">
            <BuilderArcMarquee placement="top" />
            <BuilderArcMarquee placement="bottom" />
            <div className="relative z-20 w-full py-36 sm:py-40">
              <FounderHomePrompt
                firstName={firstName}
                onUpgrade={(upgradeTarget, reason) => setUpgradeModal({ open: true, upgradeTarget, reason })}
              />
              {roles.length > 0 ? (
                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => setMode("list")}
                    className="text-sm font-semibold text-black/45 underline-offset-4 hover:text-black hover:underline"
                  >
                    View existing searches
                  </button>
                </div>
              ) : null}
              {error ? <p className="mt-4 text-center text-sm font-medium text-red-500">{error}</p> : null}
            </div>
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

export const FounderHomePage: React.FC = () => (
  <AuthProvider>
    <FounderHomeInner />
  </AuthProvider>
);

export default FounderHomePage;
