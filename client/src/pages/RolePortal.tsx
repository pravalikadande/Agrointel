import {
  farmerT,
  languageOptions,
  portalT,
  type FarmerTextKey,
  type PortalTextKey,
  type SupportedLanguage,
} from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { ShieldCheck } from "lucide-react";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  CloudSun,
  FileBarChart,
  Leaf,
  MapPin,
  Menu,
  Plus,
  UsersRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

type Role = "farmer" | "officer" | "government";

type Section =
  | "overview"
  | "claims"
  | "locations"
  | "reports"
  | "officers"
  | "review"
  | "profile";

type SavedClaim = {
  id: string;
  claimId?: number;
  cropType: string;
  growthStage?: string;
  incidentType?: string;
  incidentDate?: string;
  affectedArea?: string | number;
  surveyNumber?: string;
  description?: string;
  weatherContext?: Record<string, unknown> | null;
  evidenceCount?: number;
  status: string;
  latitude?: string | number | null;
  longitude?: string | number | null;
  locationLabel?: string | null;
};

type LiveClaimRow = {
  claim: {
    id: number;
    claimNumber: string;
    cropType: string;
    growthStage: string;
    incidentType: string;
    incidentDate: Date | string;
    affectedAreaHectares: string;
    description: string;
    status: string;
    weatherContext: Record<string, unknown> | null;
  };
  farm: {
    surveyNumber: string;
    label: string;
    latitude?: string | number | null;
    longitude?: string | number | null;
    locationLabel?: string | null;
  };
};

type ProgrammeSummary = {
  farmerCount: number;
  officerCount: number;
  adminCount: number;
  totalClaims: number;
  openClaims: number;
  statusCounts: Record<string, number>;
  submittedClaims: number;
  underReviewClaims: number;
  clarificationNeeded: number;
  approvedForInspection: number;
  verifiedClaims: number;
  rejectedClaims: number;
  forwardedForCompensation: number;
  compensationProcessed: number;
  claimsByMonth: { month: string; count: number }[];
  farmersByMonth: { month: string; count: number }[];
};

function roleFromQuery(): Role {
  const value = new URLSearchParams(window.location.search).get("role");
  return value === "officer" || value === "government" ? value : "farmer";
}

function portalKey(role: Role): PortalTextKey {
  return role === "farmer"
    ? "farmerPortal"
    : role === "officer"
      ? "officerPortal"
      : "governmentPortal";
}

function portalRoleForUser(role?: string): Role {
  return role === "officer"
    ? "officer"
    : role === "admin"
      ? "government"
      : "farmer";
}

function savedLocalClaims(): SavedClaim[] {
  try {
    return JSON.parse(
      window.localStorage.getItem("agrointel-local-claims") ?? "[]",
    ) as SavedClaim[];
  } catch {
    return [];
  }
}

function pendingUserName() {
  try {
    return (
      (
        JSON.parse(
          window.localStorage.getItem("agrointel-pending-registration") ??
            "null",
        ) as { name?: string } | null
      )?.name ?? ""
    );
  } catch {
    return "";
  }
}

function displayIncident(value?: string) {
  return (value ?? "other")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function claimValue(
  language: SupportedLanguage,
  value: string | undefined,
  kind: "crop" | "stage" | "incident",
) {
  const normalized = (value ?? "")
    .toLowerCase()
    .replaceAll("-", "_")
    .replaceAll(" ", "_");

  const keys: Record<string, FarmerTextKey> =
    kind === "crop"
      ? {
          paddy: "paddy",
          chilli: "chilli",
          cotton: "cotton",
          maize: "maize",
        }
      : kind === "stage"
        ? {
            seedling: "seedling",
            vegetative: "vegetative",
            flowering: "flowering",
            harvest_ready: "harvestReady",
          }
        : {
            heavy_rain: "heavyRain",
            flood: "flood",
            storm: "storm",
            drought: "drought",
            hailstorm: "hailstorm",
          };

  const key = keys[normalized];

  return key ? farmerT(language, key) : value ?? "—";
}

function claimDescription(
  language: SupportedLanguage,
  value?: string,
) {
  const defaultDescription =
    "Standing water across the east plot after sustained heavy rainfall. Lower leaves are yellowing and several patches are lodged.";

  if (value !== defaultDescription) return value ?? "—";

  if (language === "te")
    return "నిరంతర భారీ వర్షం తర్వాత తూర్పు పొలంలో నీరు నిలిచింది. దిగువ ఆకులు పసుపు రంగులోకి మారుతున్నాయి మరియు కొన్ని ప్రాంతాల్లో పంట పడిపోయింది.";

  if (language === "hi")
    return "लगातार भारी बारिश के बाद पूर्वी खेत में पानी भर गया। निचली पत्तियाँ पीली हो रही हैं और कुछ हिस्सों में फसल गिर गई है।";

  return value;
}

function toSavedClaim(row: LiveClaimRow): SavedClaim {
  return {
    id: row.claim.claimNumber,
    claimId: row.claim.id,
    cropType: row.claim.cropType,
    growthStage: row.claim.growthStage,
    incidentType: displayIncident(row.claim.incidentType),
    incidentDate: new Date(row.claim.incidentDate).toLocaleDateString(),
    affectedArea: row.claim.affectedAreaHectares,
    surveyNumber: row.farm.surveyNumber,
    description: row.claim.description,
    weatherContext: row.claim.weatherContext,
    status: row.claim.status,
    latitude: row.farm.latitude,
    longitude: row.farm.longitude,
    locationLabel: row.farm.locationLabel,
  };
}

// ============================================================
// MAIN ROLE PORTAL
// ============================================================

export default function RolePortal() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, loading, user } = useAuth();

  const [role, setRole] = useState<Role>(roleFromQuery);
  const [section, setSection] = useState<Section>("overview");

  const [language, setLanguage] = useState<SupportedLanguage>(
    () =>
      (window.localStorage.getItem(
        "agrointel-preferred-language",
      ) as SupportedLanguage) || "en",
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [localClaims, setLocalClaims] =
    useState<SavedClaim[]>(savedLocalClaims);
  const [selectedClaim, setSelectedClaim] =
    useState<SavedClaim | null>(null);

  const permittedRole = isAuthenticated
    ? portalRoleForUser(user?.role)
    : role;

  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated) {
      setLocation(`/login?role=${role}`);
      return;
    }

    if (role !== permittedRole) {
      setLocation(`/app?role=${permittedRole}`);
    }
  }, [loading, isAuthenticated, role, permittedRole, setLocation]);

  const syncProfile = trpc.agroIntel.profile.save.useMutation();

  const liveClaims = trpc.agroIntel.claims.listMine.useQuery(undefined, {
    enabled: isAuthenticated && role === permittedRole,
    refetchInterval:
      role === "officer" || role === "government" ? 5000 : false,
  });

  const programmeSummary =
    trpc.agroIntel.analytics.programmeSummary.useQuery(undefined, {
      enabled: isAuthenticated && role === "government",
      refetchInterval: 10000,
    });

  const profile = trpc.agroIntel.profile.getMine.useQuery(undefined, {
    enabled: isAuthenticated && role === permittedRole,
  });

  useEffect(() => {
    const pending = (() => {
      try {
        return JSON.parse(
          window.localStorage.getItem("agrointel-pending-registration") ??
            "null",
        ) as {
          role?: string;
          name?: string;
          mobile?: string;
          language?: SupportedLanguage;
          designation?: string;
          department?: string;
        } | null;
      } catch {
        return null;
      }
    })();

    if (
      !isAuthenticated ||
      !profile.data?.user ||
      !pending?.name
    )
      return;

    const syncKey = `agrointel-profile-synced:${profile.data.user.id}:${pending.name}`;

    if (
      window.localStorage.getItem(syncKey) ||
      syncProfile.isPending
    )
      return;

    syncProfile.mutate(
      {
        name: pending.name,
        preferredLanguage:
          pending.language ??
          (window.localStorage.getItem(
            "agrointel-preferred-language",
          ) as SupportedLanguage) ??
          "en",
        mobileNumber: pending.mobile,
        district: pending.department,
      },
      {
        onSuccess: () =>
          window.localStorage.setItem(syncKey, "1"),
      },
    );
  }, [
    isAuthenticated,
    profile.data?.user?.id,
    profile.data?.user?.name,
  ]);

  const tx = (key: PortalTextKey) => portalT(language, key);

  const liveRows = useMemo(
    () =>
      (liveClaims.data as LiveClaimRow[] | undefined)?.map(
        toSavedClaim,
      ) ?? [],
    [liveClaims.data],
  );

  const claims =
    role === "farmer"
      ? [
          ...liveRows,
          ...localClaims.filter(
            (local) =>
              !liveRows.some((live) => live.id === local.id),
          ),
        ]
      : isAuthenticated
        ? liveRows
        : localClaims;

  const changeLanguage = (next: SupportedLanguage) => {
    window.localStorage.setItem(
      "agrointel-preferred-language",
      next,
    );
    setLanguage(next);
  };

  const menu =
    role === "farmer"
      ? [
          ["overview", "dashboard", BarChart3],
          ["claims", "claims", ClipboardList],
          ["locations", "locations", MapPin],
          ["reports", "reports", FileBarChart],
        ] as const
      : role === "officer"
        ? [
            ["overview", "dashboard", BarChart3],
            ["claims", "assignedClaims", ClipboardList],
            ["locations", "locations", MapPin],
            ["reports", "reports", FileBarChart],
          ] as const
        : [
            ["overview", "overview", BarChart3],
            ["claims", "allClaims", ClipboardList],
            ["officers", "officers", UsersRound],
            ["reports", "reports", FileBarChart],
          ] as const;

  const goHome = (next: Role) => {
    setRole(next);
    setSection("overview");
    setSelectedClaim(null);
    setLocation(`/app?role=${next}`);
  };

  const setPage = (next: Section) => {
    setSection(next);
    setMenuOpen(false);
  };

  const openClaim = (claim?: SavedClaim) => {
    setSelectedClaim(claim ?? claims[0] ?? null);
    setPage("review");
  };

  const completeLocalReview = (status: string) => {
    if (!selectedClaim) return;

    const updated = localClaims.map((claim) =>
      claim.id === selectedClaim.id
        ? { ...claim, status }
        : claim,
    );

    setLocalClaims(updated);

    window.localStorage.setItem(
      "agrointel-local-claims",
      JSON.stringify(updated),
    );
  };

  if (
    loading ||
    !isAuthenticated ||
    role !== permittedRole
  ) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#F7F8F4] text-sm font-bold text-emerald-900">
        Opening your assigned portal…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F4] text-stone-900">
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[17rem] flex-col bg-[#123F30] p-4 text-white transition-transform lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between gap-2.5 p-2">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#D5C661] text-[#123F30]">
              <Leaf size={20} />
            </span>

            <span>
              <strong className="block">AgroIntel</strong>
              <small className="text-[10px] uppercase tracking-[.14em] text-emerald-50/55">
                {tx(portalKey(role))}
              </small>
            </span>
          </div>

          <button
            className="rounded-lg p-2 lg:hidden"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-7 rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-[10px] font-bold uppercase tracking-[.14em] text-[#D5C661]">
            {tx("secureAccess")}
          </p>

          <p className="mt-2 text-sm font-bold">
            {pendingUserName() ||
              profile.data?.user?.name ||
              tx(portalKey(role))}
          </p>
        </div>

        <nav className="mt-6 space-y-1">
          {menu.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold ${
                section === id
                  ? "bg-[#D5C661] text-[#123F30]"
                  : "text-emerald-50/72 hover:bg-white/10"
              }`}
            >
              <Icon size={18} />
              {tx(label)}
            </button>
          ))}

          {role === "farmer" && (
            <button
              onClick={() =>
                setLocation("/submit-claim?role=farmer")
              }
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold text-emerald-50/72 hover:bg-white/10"
            >
              <Plus size={18} />
              {tx("newClaim")}
            </button>
          )}
        </nav>

        <div className="mt-auto">
          <button
            onClick={() => setPage("profile")}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-bold text-emerald-50/70 hover:bg-white/10"
          >
            {tx("profile")}
          </button>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="fixed inset-0 z-40 bg-stone-950/45 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-label="Close menu"
        />
      )}

      <main className="lg:pl-[17rem]">
        <header className="flex min-h-20 items-center justify-between border-b border-stone-200 bg-[#F7F8F4] px-4 sm:px-6 lg:px-9">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-xl border border-stone-200 bg-white lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
                {tx(portalKey(role))}
              </p>

              <h1 className="text-base font-extrabold">
                {section === "overview"
                  ? tx("dashboard")
                  : tx(
                      section === "officers"
                        ? "officers"
                        : section === "locations"
                          ? "locations"
                          : section === "reports"
                            ? "reports"
                            : section === "review"
                              ? "review"
                              : "claims",
                    )}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <label className="rounded-xl border border-stone-200 bg-white px-2 py-2 sm:px-3">
              <span className="sr-only">{tx("language")}</span>

              <select
  value={language}
  onChange={(event) =>
    changeLanguage(event.target.value as SupportedLanguage)
  }
>
  {languageOptions.map(({ code, label }) => (
    <option key={code} value={code}>
      {label}
    </option>
  ))}
</select>
            </label>

            <button
              className="grid h-10 w-10 place-items-center rounded-xl border border-stone-200 bg-white"
              aria-label={tx("notifications")}
            >
              <Bell size={18} />
            </button>

            <span className="hidden rounded-xl border border-stone-200 bg-white px-3 py-2 text-[10px] font-extrabold uppercase tracking-[.08em] text-stone-500 sm:inline-flex">
              {tx(portalKey(role))}
            </span>
          </div>
        </header>

        <div className="p-4 sm:p-6 lg:p-9">
          <PortalContent
            role={role}
            language={language}
            programmeSummary={programmeSummary.data as ProgrammeSummary | undefined}
            summaryLoading={programmeSummary.isLoading}
            summaryError={programmeSummary.isError}
            section={section}
            claims={claims}
            selectedClaim={selectedClaim}
            tx={tx}
            startClaim={() =>
              setLocation("/submit-claim?role=farmer")
            }
            showClaims={() => setPage("claims")}
            showOfficers={() => setPage("officers")}
            openClaim={openClaim}
            completeLocalReview={completeLocalReview}
            isAuthenticated={isAuthenticated}
          />
        </div>
      </main>
    </div>
  );
}

// ============================================================
// PORTAL CONTENT ROUTING
// ============================================================

function PortalContent({
  role,
  language,
  programmeSummary,
  summaryLoading,
  summaryError,
  section,
  claims,
  selectedClaim,
  tx,
  startClaim,
  showClaims,
  showOfficers,
  openClaim,
  completeLocalReview,
  isAuthenticated,
}: {
  role: Role;
  language: SupportedLanguage;
  programmeSummary?: ProgrammeSummary;
  summaryLoading: boolean;
  summaryError: boolean;
  section: Section;
  claims: SavedClaim[];
  selectedClaim: SavedClaim | null;
  tx: (key: PortalTextKey) => string;
  startClaim: () => void;
  showClaims: () => void;
  showOfficers: () => void;
  openClaim: (claim?: SavedClaim) => void;
  completeLocalReview: (status: string) => void;
  isAuthenticated: boolean;
}) {
  if (section === "claims")
    return (
      <ClaimsScreen
        role={role}
        language={language}
        claims={claims}
        tx={tx}
        openClaim={openClaim}
        isAuthenticated={isAuthenticated}
      />
    );

  if (section === "profile")
    return <ProfileScreen tx={tx} role={role} />;

  if (section === "review")
    return (
      <ReviewScreen
        role={role}
        language={language}
        claim={selectedClaim}
        tx={tx}
        goBack={showClaims}
        completeLocalReview={completeLocalReview}
        isAuthenticated={isAuthenticated}
      />
    );

  if (section === "locations")
    return (
      <LocationScreen
        tx={tx}
        claims={claims}
        role={role}
      />
    );

  if (section === "reports")
    return (
      <ReportsScreen
        tx={tx}
        claims={claims}
        openClaim={openClaim}
      />
    );

  if (section === "officers")
    return (
      <OfficersScreen
        tx={tx}
        summary={programmeSummary}
        loading={summaryLoading}
      />
    );

  // Admin gets a completely separate dashboard.
  if (role === "government") {
    return (
      <AdminDashboard
        summary={programmeSummary}
        loading={summaryLoading}
        error={summaryError}
        claims={claims}
        language={language}
        tx={tx}
        showClaims={showClaims}
        openClaim={openClaim}
      />
    );
  }

  // Original Farmer and Officer overview remains unchanged.
  const intro =
    role === "farmer"
      ? tx("welcomeFarmer")
      : tx("welcomeOfficer");

  const action =
    role === "farmer"
      ? tx("newClaim")
      : tx("reviewClaims");

  return (
    <div className="space-y-6">
      <section className="rounded-[1.7rem] bg-[#123F30] px-6 py-7 text-white sm:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.15em] text-[#D5C661]">
              {tx(portalKey(role))}
            </p>

            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {tx("dashboard")}
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/75">
              {intro}
            </p>
          </div>

          <button
            onClick={
              role === "farmer" ? startClaim : showClaims
            }
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#D5C661] px-5 text-sm font-extrabold text-[#123F30]"
          >
            <ClipboardList size={17} />
            {action}
          </button>
        </div>
      </section>

      {role === "farmer" &&
        claims.some((claim) => claim.status === "forwarded_for_compensation") && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 text-emerald-700" size={22} />
              <div>
                <h3 className="font-bold text-emerald-900">
                  Claim Verified Successfully!
                </h3>
                <p className="mt-2 text-sm leading-6 text-emerald-800">
                  Your crop damage claim has been verified by the concerned
                  officer and marked as forwarded for Government compensation
                  processing.
                </p>
                <p className="mt-2 text-xs font-bold text-emerald-700">
                  Status: Forwarded for Government Compensation
                </p>
              </div>
            </div>
          </div>
        )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          icon={ClipboardList}
          label={
            role === "farmer"
              ? tx("activeClaims")
              : tx("assignedClaims")
          }
          value={String(claims.length)}
          note={tx("claimStatus")}
        />

        <Metric
          icon={ClipboardCheck}
          label={tx("preliminaryReport")}
          value={tx("underReview")}
          note={tx("manualVerification")}
        />

        <Metric
          icon={Building2}
          label={tx("compensation")}
          value="—"
          note={tx("verified")}
        />

        <Metric
          icon={CloudSun}
          label={tx("weather")}
          value="—"
          note={tx("today")}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
        <div className="rounded-[1.5rem] border border-stone-200 bg-white p-5 sm:p-6">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
                {tx("claimStatus")}
              </p>

              <h3 className="mt-1 text-lg font-extrabold">
                {tx("claims")}
              </h3>
            </div>

            <button
              onClick={showClaims}
              className="text-xs font-extrabold text-emerald-800"
            >
              {tx("viewClaims")}{" "}
              <ChevronRight className="inline h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-5 space-y-3">
            {claims.slice(0, 2).map((claim) => (
              <ClaimRow
                key={claim.id}
                claim={claim}
                language={language}
                tx={tx}
                onOpen={() => openClaim(claim)}
              />
            ))}

            {!claims.length && (
              <p className="rounded-xl bg-stone-50 p-4 text-sm text-stone-500">
                {tx("noClaims")}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-[1.5rem] bg-[#E8F0EA] p-5 sm:p-6">
          <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
            {tx("weather")}
          </p>

          <h3 className="mt-1 text-lg font-extrabold">—</h3>

          <p className="mt-4 text-sm leading-6 text-stone-600">
            {tx("fieldLocation")}
          </p>

          <p className="mt-4 text-xs leading-5 text-stone-600">
            {tx("weatherDisclaimerPortal")}
          </p>
        </div>
      </section>
    </div>
  );
}

// ============================================================
// ADMIN DASHBOARD
// ============================================================

function AdminDashboard({
  summary,
  loading,
  error,
  claims,
  language,
  tx,
  showClaims,
  openClaim,
}: {
  summary?: ProgrammeSummary;
  loading: boolean;
  error: boolean;
  claims: SavedClaim[];
  language: SupportedLanguage;
  tx: (key: PortalTextKey) => string;
  showClaims: () => void;
  openClaim: (claim?: SavedClaim) => void;
}) {
  const total = summary?.totalClaims ?? 0;

  const stages: {
    label: PortalTextKey;
    count: number;
    color: string;
  }[] = [
    { label: "submitted", count: summary?.submittedClaims ?? 0, color: "bg-blue-500" },
    { label: "underReview", count: summary?.underReviewClaims ?? 0, color: "bg-amber-500" },
    { label: "clarificationNeeded", count: summary?.clarificationNeeded ?? 0, color: "bg-orange-500" },
    { label: "approvedInspection", count: summary?.approvedForInspection ?? 0, color: "bg-indigo-500" },
    { label: "verified", count: summary?.verifiedClaims ?? 0, color: "bg-emerald-500" },
    { label: "rejected", count: summary?.rejectedClaims ?? 0, color: "bg-red-500" },
    { label: "forwardedForCompensation", count: summary?.forwardedForCompensation ?? 0, color: "bg-purple-500" },
    { label: "compensationProcessed", count: summary?.compensationProcessed ?? 0, color: "bg-teal-600" },
  ];

  const compensationPercentage =
    total > 0
      ? Math.round(((summary?.compensationProcessed ?? 0) / total) * 100)
      : 0;

  const recentClaims = [...claims]
    .sort((a, b) => {
      const dateA = a.incidentDate ? new Date(a.incidentDate).getTime() : 0;
      const dateB = b.incidentDate ? new Date(b.incidentDate).getTime() : 0;
      return dateB - dateA;
    })
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[1.7rem] bg-[#123F30] px-6 py-7 text-white sm:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.15em] text-[#D5C661]">
              {tx("adminTitle")}
            </p>

            <h2 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {tx("adminDashboard")}
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-emerald-50/75">
              {tx("adminDescription")}
            </p>
          </div>

          <button
            onClick={showClaims}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#D5C661] px-5 text-sm font-extrabold text-[#123F30]"
          >
            <ClipboardList size={17} />
            {tx("viewAllClaims")}
          </button>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
          {tx("unableToLoadStatistics")}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <AdminMetric
          icon={UsersRound}
          label="registeredFarmers"
          value={summary?.farmerCount}
          loading={loading}
          description="totalFarmerAccounts"
          tx={tx}
        />

        <AdminMetric
          icon={ShieldCheck}
          label="registeredOfficers"
          value={summary?.officerCount}
          loading={loading}
          description="totalOfficerAccounts"
          tx={tx}
        />

        <AdminMetric
          icon={ClipboardList}
          label="totalClaims"
          value={summary?.totalClaims}
          loading={loading}
          description="includingDraftClaims"
          tx={tx}
        />

        <AdminMetric
          icon={CalendarClock}
          label="openClaims"
          value={summary?.openClaims}
          loading={loading}
          description="claimsAwaitingAction"
          tx={tx}
        />
      </section>

      <section className="rounded-[1.5rem] border border-stone-200 bg-white p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
              {tx("programmeMonitoring")}
            </p>

            <h3 className="mt-1 text-xl font-extrabold">
              {tx("claimProcessingProgress")}
            </h3>

            <p className="mt-1 text-sm text-stone-500">
              {tx("claimsAcrossStages")}
            </p>
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
            {total} {tx("totalClaims")}
          </span>
        </div>

        {loading ? (
          <p className="mt-6 rounded-xl bg-stone-50 p-5 text-sm text-stone-500">
            {tx("loadingStatistics")}
          </p>
        ) : (
          <div className="mt-7 space-y-5">
            {stages.map((stage) => {
              const percentage =
                total > 0 ? Math.round((stage.count / total) * 100) : 0;

              return (
                <div key={stage.label}>
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-stone-700">
                      {tx(stage.label)}
                    </span>

                    <span className="text-sm font-extrabold text-stone-800">
                      {stage.count}
                      <span className="ml-2 text-xs font-medium text-stone-400">
                        ({percentage}%)
                      </span>
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${stage.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}

            {!total && (
              <p className="text-sm text-stone-500">
                {tx("noClaimRecords")}
              </p>
            )}
          </div>
        )}
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <MonthlyBarChart
          title="monthlyClaims"
          subtitle="monthlyClaimsDescription"
          data={summary?.claimsByMonth ?? []}
          loading={loading}
          language={language}
          tx={tx}
        />

        <MonthlyBarChart
          title="farmerRegistrations"
          subtitle="farmerRegistrationsDescription"
          data={summary?.farmersByMonth ?? []}
          loading={loading}
          language={language}
          tx={tx}
        />
      </section>

      <section className="rounded-[1.5rem] border border-stone-200 bg-white p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
              {tx("compensationTracking")}
            </p>

            <h3 className="mt-1 text-xl font-extrabold">
              {tx("compensationProgress")}
            </h3>

            <p className="mt-1 text-sm text-stone-500">
              {tx("compensationProcessedDescription")}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-3xl font-extrabold text-emerald-800">
              {loading ? "—" : `${compensationPercentage}%`}
            </p>

            <p className="text-xs font-semibold text-stone-500">
              {summary?.compensationProcessed ?? 0} {tx("processed")}
            </p>
          </div>
        </div>

        <div className="mt-5 h-4 overflow-hidden rounded-full bg-stone-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-700"
            style={{ width: `${compensationPercentage}%` }}
          />
        </div>

        <div className="mt-3 flex justify-between text-xs text-stone-500">
          <span>0%</span>
          <span>100%</span>
        </div>
      </section>

      <section className="rounded-[1.5rem] border border-stone-200 bg-white p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
              {tx("latestActivity")}
            </p>

            <h3 className="mt-1 text-xl font-extrabold">
              {tx("recentClaims")}
            </h3>
          </div>

          <button
            onClick={showClaims}
            className="text-sm font-extrabold text-emerald-800"
          >
            {tx("viewAllClaims")} <ChevronRight className="inline h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {recentClaims.length ? (
            recentClaims.map((claim) => (
              <ClaimRow
                key={claim.id}
                claim={claim}
                language={language}
                tx={tx}
                onOpen={() => openClaim(claim)}
              />
            ))
          ) : (
            <p className="rounded-xl bg-stone-50 p-5 text-sm text-stone-500">
              {loading ? tx("loadingRecentClaims") : tx("noClaimsAvailable")}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

// ============================================================
// ADMIN METRIC CARD
// ============================================================

function ShieldCheckIcon(props: { size?: number }) {
  return <CheckCircle2 {...props} />;
}

function AdminMetric({
  icon: Icon,
  label,
  value,
  loading,
  description,
  tx,
}: {
  icon: typeof BarChart3;
  label: PortalTextKey;
  value?: number;
  loading: boolean;
  description: PortalTextKey;
  tx: (key: PortalTextKey) => string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {tx(label)}
          </p>
          <Icon className="h-5 w-5 text-primary" />
        </div>

        <div className="mt-3 text-3xl font-bold">
          {loading ? "..." : (value ?? 0).toLocaleString()}
        </div>

        <p className="mt-1 text-xs text-muted-foreground">
          {tx(description)}
        </p>
      </CardContent>
    </Card>
  );
}
// ============================================================
// MONTHLY BAR CHART
// ============================================================

function MonthlyBarChart({
  title,
  subtitle,
  data,
  loading,
  language,
  tx,
}: {
  title: PortalTextKey;
  subtitle: PortalTextKey;
  data: { month: string; count: number }[];
  loading: boolean;
  language: SupportedLanguage;
  tx: (key: PortalTextKey) => string;
}) {
  const chartData = data.map((item) => ({
    ...item,
    month: new Date(`${item.month}-01T00:00:00`).toLocaleDateString(
      language === "te" ? "te-IN" : language,
      { month: "short" }
    ),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tx(title)}</CardTitle>
        <CardDescription>{tx(subtitle)}</CardDescription>
      </CardHeader>

      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">
            {tx("loadingChartData")}
          </p>
        ) : chartData.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {tx("noMonthlyRecords")}
          </p>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#16a34a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================
// CLAIMS SCREEN
// ============================================================

function ClaimsScreen({
  role,
  language,
  claims,
  tx,
  openClaim,
  isAuthenticated,
}: {
  role: Role;
  language: SupportedLanguage;
  claims: SavedClaim[];
  tx: (key: PortalTextKey) => string;
  openClaim: (claim?: SavedClaim) => void;
  isAuthenticated: boolean;
}) {
  const rows =
    role === "farmer" || isAuthenticated
      ? claims
      : claims.length
        ? claims
        : [
            {
              id: "AG-2026-10482",
              cropType: "Paddy",
              growthStage: "Flowering",
              incidentType: "Heavy rain",
              incidentDate: "18/08/2026",
              affectedArea: "1.8",
              surveyNumber: "14/2B",
              description:
                "Standing water across the east plot after sustained heavy rainfall.",
              status: "under_review",
            },
          ];

  return (
    <section className="rounded-[1.5rem] border border-stone-200 bg-white p-5 sm:p-7">
      <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
        {role === "farmer"
          ? tx("activeClaims")
          : role === "officer"
            ? tx("assignedClaims")
            : tx("allClaims")}
      </p>

      <h2 className="mt-1 text-2xl font-extrabold">
        {tx("claims")}
      </h2>

      <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">
        {role === "officer"
          ? tx("officerQueueHelp")
          : tx("claimUpdates")}
      </p>

      <div className="mt-6 space-y-3">
        {rows.map((claim) => (
          <ClaimRow
            key={claim.id}
            claim={claim}
            language={language}
            tx={tx}
            onOpen={() => openClaim(claim)}
          />
        ))}

        {!rows.length && (
          <p className="rounded-xl bg-stone-50 p-4 text-sm text-stone-500">
            {tx("noClaims")}
          </p>
        )}
      </div>
    </section>
  );
}

function ClaimRow({
  claim,
  language,
  tx,
  onOpen,
}: {
  claim: SavedClaim;
  language: SupportedLanguage;
  tx: (key: PortalTextKey) => string;
  onOpen: () => void;
}) {
  const status =
    claim.status === "clarification_needed"
      ? tx("clarificationNeeded")
      : claim.status === "approved_for_inspection"
        ? tx("approvedInspection")
        : claim.status === "verified"
          ? tx("verified")
          : claim.status === "forwarded_for_compensation"
              ? "Forwarded for Government Compensation"
                        : claim.status === "rejected"
            ? tx("rejected")
            : tx("underReview");

  return (
    <button
      onClick={onOpen}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-stone-100 p-4 text-left transition hover:border-emerald-300 hover:bg-emerald-50/30"
    >
      <div>
        <p className="text-sm font-extrabold">{claim.id}</p>

        <p className="mt-1 text-xs capitalize text-stone-500">
          {claimValue(language, claim.cropType, "crop")} ·{" "}
          {claimValue(language, claim.incidentType, "incident")}{" "}
          {claim.incidentDate ? `· ${claim.incidentDate}` : ""}
        </p>
      </div>

      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800">
        {status}
      </span>
    </button>
  );
}

// ============================================================
// REVIEW SCREEN
// ============================================================

function ReviewScreen({
  role,
  language,
  claim,
  tx,
  goBack,
  completeLocalReview,
  isAuthenticated,
}: {
  role: Role;
  language: SupportedLanguage;
  claim: SavedClaim | null;
  tx: (key: PortalTextKey) => string;
  goBack: () => void;
  completeLocalReview: (status: string) => void;
  isAuthenticated: boolean;
}) {
  const decision = trpc.agroIntel.decisions.record.useMutation();
  const utils = trpc.useUtils();

  const claimDetail = trpc.agroIntel.claims.getById.useQuery(
    { claimId: claim?.claimId ?? 0 },
    {
      enabled: Boolean(isAuthenticated && claim?.claimId),
      staleTime: 30_000,
    },
  );

  const [inspectionDate, setInspectionDate] = useState("");
  const [inspectionLocation, setInspectionLocation] = useState("");
  const [rationale, setRationale] = useState("");

  const [checks, setChecks] = useState({
    details: false,
    evidence: false,
    inspection: false,
  });

  const canVerify =
    checks.details &&
    checks.evidence &&
    checks.inspection &&
    rationale.trim().length >= 20;

  const recordDecision = async (
    action:
      | "approve_inspection"
      | "verify"
      | "request_clarification",
  ) => {
    if (!claim) return;

    if (
      action === "approve_inspection" &&
      (!inspectionDate ||
        !inspectionLocation.trim() ||
        rationale.trim().length < 20)
    ) {
      toast.error(tx("inspectionDetailsRequired"));
      return;
    }

    if (action === "verify" && !canVerify) {
      toast.error(tx("verificationChecklistRequired"));
      return;
    }

    if (isAuthenticated && claim.claimId) {
      try {
        await decision.mutateAsync({
          claimId: claim.claimId,
          action,
          rationale: `${rationale.trim()}${
            inspectionLocation.trim()
              ? ` Inspection location: ${inspectionLocation.trim()}.`
              : ""
          }`,
          inspectionDate: inspectionDate
            ? new Date(inspectionDate)
            : undefined,
        });

        await utils.agroIntel.claims.listMine.invalidate();

        await utils.agroIntel.claims.getById.invalidate({
          claimId: claim.claimId,
        });

        toast.success(
          action === "verify"
            ? tx("verificationSent")
            : tx("farmerNotified"),
        );

        goBack();
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : tx("decisionFailed"),
        );
      }
    } else {
      completeLocalReview(
        action === "verify"
          ? "verified"
          : action === "approve_inspection"
            ? "approved_for_inspection"
            : "clarification_needed",
      );

      toast.success(tx("previewDecisionSaved"));
      goBack();
    }
  };

  return (
    <section className="space-y-5">
      <button
        onClick={goBack}
        className="text-sm font-bold text-emerald-800"
      >
        ← {tx("claims")}
      </button>

      <div className="rounded-[1.5rem] border border-stone-200 bg-white p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
              {tx("preliminaryReport")}
            </p>

            <h2 className="mt-1 text-2xl font-extrabold">
              {claim?.id ?? "AG-2026-10482"}
            </h2>

            <p className="mt-2 text-sm text-stone-500">
              {tx("reportSubmittedByFarmer")}
            </p>
          </div>

          <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
            {claim?.status === "forwarded_for_compensation"
              ? "Forwarded for Government Compensation"
              : tx(
                  claim?.status === "verified"
                    ? "verified"
                    : "underReview",
                )}
          </span>
        </div>

        {claimDetail.isLoading && (
          <p className="mt-5 rounded-xl bg-stone-50 p-4 text-sm text-stone-500">
            {tx("claimDetailLoading")}
          </p>
        )}

        {claimDetail.isError && (
          <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {tx("claimDetailError")}
          </p>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ReportItem
            label={tx("cropTypeReport")}
            value={`${claimValue(language, claim?.cropType ?? "Paddy", "crop")} · ${claimValue(language, claim?.growthStage ?? "Flowering", "stage")}`}
          />

          <ReportItem
            label={tx("reportedIncidentReport")}
            value={`${claimValue(language, claim?.incidentType ?? "Heavy rain", "incident")}${claim?.incidentDate ? ` · ${claim.incidentDate}` : ""}`}
          />

          <ReportItem
            label={tx("landAndSurvey")}
            value={`${claim?.affectedArea ?? "1.8"} ha · ${claim?.surveyNumber ?? "14/2B"}`}
          />

          <ReportItem
            label={tx("fieldLocation")}
            value={
              claimDetail.data?.farm?.locationLabel ??
              claim?.locationLabel ??
              `${claimDetail.data?.farm?.latitude ?? "—"}, ${claimDetail.data?.farm?.longitude ?? "—"}`
            }
          />

          <ReportItem
            label={tx("evidence")}
            value={`${claimDetail.data?.evidence.length ?? claim?.evidenceCount ?? 2} ${tx("imagesAttached")}`}
          />
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_.75fr]">
          <div className="rounded-xl bg-stone-50 p-4">
            <p className="text-xs font-bold uppercase tracking-[.1em] text-stone-400">
              {tx("farmerDescription")}
            </p>

            <p className="mt-2 text-sm leading-6 text-stone-700">
              {claimDescription(language, claim?.description)}
            </p>
          </div>

          <div className="rounded-xl bg-[#E8F0EA] p-4">
            <p className="text-xs font-bold uppercase tracking-[.1em] text-emerald-700">
              {tx("weather")}
            </p>

            <p className="mt-2 text-sm leading-6 text-stone-700">
              {typeof claim?.weatherContext?.condition === "string"
                ? claimValue(
                    language,
                    claim.weatherContext.condition,
                    "incident",
                  )
                : tx("weatherSupportsOnly")}
            </p>

            <p className="mt-2 text-xs leading-5 text-stone-500">
              {tx("weatherDisclaimerPortal")}
            </p>
          </div>
        </div>

        {claimDetail.data?.assessment && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.1em] text-emerald-700">
                  {tx("aiAssessment")}
                </p>

                <p className="mt-1 text-sm font-extrabold text-emerald-950">
                  {claimDetail.data.assessment.damageClass} ·{" "}
                  {claimDetail.data.assessment.severity}
                </p>
              </div>

              <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-800">
                {Math.round(
                  Number(
                    claimDetail.data.assessment.confidence,
                  ) * 100,
                )}
                % {tx("confidence")}
              </span>
            </div>

            <p className="mt-2 text-xs leading-5 text-emerald-900">
              {claimDetail.data.assessment.explanation}
            </p>

            <p className="mt-2 text-[11px] font-semibold text-emerald-700">
              {tx("aiDisclosure")}
            </p>
          </div>
        )}

        {claimDetail.data?.evidence.length ? (
          <div className="mt-5 rounded-xl border border-stone-200 p-4">
            <p className="text-xs font-bold uppercase tracking-[.1em] text-stone-500">
              {tx("supportingEvidence")}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {claimDetail.data.evidence.map((item) => (
                <a
                  key={item.id}
                  href={item.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50"
                >
                  <img
                    src={item.fileUrl}
                    alt={item.filename}
                    className="h-24 w-full object-cover"
                  />

                  <span className="block truncate px-2 py-2 text-[11px] font-semibold text-stone-600">
                    {item.filename}
                  </span>
                </a>
              ))}
            </div>
          </div>
        ) : null}

        {claimDetail.data?.decisions?.length ? (
          <div className="mt-5 rounded-xl border border-stone-200 p-4">
            <p className="text-xs font-bold uppercase tracking-[.1em] text-stone-500">
              {tx("claimStatus")}
            </p>

            <div className="mt-3 space-y-3">
              {claimDetail.data.decisions.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg bg-[#F7F8F4] p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-extrabold capitalize">
                      {item.action.replaceAll("_", " ")}
                    </span>

                    <span className="text-[11px] text-stone-500">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="mt-1 text-xs leading-5 text-stone-600">
                    {item.rationale}
                  </p>

                  {item.inspectionDate && (
                    <p className="mt-1 text-xs font-semibold text-emerald-800">
                      {tx("inspectionDateTime")}:{" "}
                      {new Date(
                        item.inspectionDate,
                      ).toLocaleString()}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {role !== "farmer" ? (
        <OfficerDecisionPanel
          tx={tx}
          inspectionDate={inspectionDate}
          setInspectionDate={setInspectionDate}
          inspectionLocation={inspectionLocation}
          setInspectionLocation={setInspectionLocation}
          rationale={rationale}
          setRationale={setRationale}
          checks={checks}
          setChecks={setChecks}
          canVerify={canVerify}
          recordDecision={recordDecision}
          isPending={decision.isPending}
        />
      ) : (
        <div className="rounded-xl bg-[#E8F0EA] p-4 text-sm leading-6 text-stone-600">
          {tx("claimUpdates")}
        </div>
      )}
    </section>
  );
}

// ============================================================
// OFFICER DECISION PANEL
// ============================================================

function OfficerDecisionPanel({
  tx,
  inspectionDate,
  setInspectionDate,
  inspectionLocation,
  setInspectionLocation,
  rationale,
  setRationale,
  checks,
  setChecks,
  canVerify,
  recordDecision,
  isPending,
}: {
  tx: (key: PortalTextKey) => string;
  inspectionDate: string;
  setInspectionDate: (value: string) => void;
  inspectionLocation: string;
  setInspectionLocation: (value: string) => void;
  rationale: string;
  setRationale: (value: string) => void;
  checks: {
    details: boolean;
    evidence: boolean;
    inspection: boolean;
  };
  setChecks: (
    value: {
      details: boolean;
      evidence: boolean;
      inspection: boolean;
    },
  ) => void;
  canVerify: boolean;
  recordDecision: (
    action:
      | "approve_inspection"
      | "verify"
      | "request_clarification",
  ) => void;
  isPending: boolean;
}) {
  return (
    <div className="rounded-[1.5rem] border border-emerald-200 bg-white p-5 sm:p-7">
      <div className="flex items-start gap-3">
        <CalendarClock
          className="mt-0.5 text-emerald-800"
          size={21}
        />

        <div>
          <h3 className="text-lg font-extrabold">
            {tx("inspectionAndVerification")}
          </h3>

          <p className="mt-1 text-sm leading-6 text-stone-500">
            {tx("officerManualHelp")}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-bold text-stone-700">
          {tx("inspectionDateTime")}

          <input
            type="datetime-local"
            value={inspectionDate}
            onChange={(event) =>
              setInspectionDate(event.target.value)
            }
            className="mt-2 block w-full rounded-xl border border-stone-200 px-3 py-3 text-sm"
          />
        </label>

        <label className="text-xs font-bold text-stone-700">
          {tx("inspectionLocation")}

          <input
            value={inspectionLocation}
            onChange={(event) =>
              setInspectionLocation(event.target.value)
            }
            placeholder={tx("inspectionLocationPlaceholder")}
            className="mt-2 block w-full rounded-xl border border-stone-200 px-3 py-3 text-sm"
          />
        </label>
      </div>

      <label className="mt-4 block text-xs font-bold text-stone-700">
        {tx("officerNotes")}

        <textarea
          rows={4}
          value={rationale}
          onChange={(event) => setRationale(event.target.value)}
          placeholder={tx("officerNotesPlaceholder")}
          className="mt-2 block w-full rounded-xl border border-stone-200 px-3 py-3 text-sm"
        />
      </label>

      <div className="mt-5 rounded-xl bg-[#F7F8F4] p-4">
        <p className="text-xs font-bold uppercase tracking-[.1em] text-emerald-700">
          {tx("manualVerificationChecklist")}
        </p>

        <div className="mt-3 space-y-3 text-sm text-stone-700">
          {(
            [
              ["details", "farmerDetailsMatch"],
              ["evidence", "evidenceReviewed"],
              ["inspection", "inspectionCompleted"],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-start gap-3"
            >
              <input
                type="checkbox"
                checked={checks[key]}
                onChange={(event) =>
                  setChecks({
                    ...checks,
                    [key]: event.target.checked,
                  })
                }
                className="mt-0.5 h-4 w-4 accent-emerald-800"
              />

              <span>{tx(label)}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          disabled={isPending}
          onClick={() =>
            recordDecision("request_clarification")
          }
          className="min-h-11 rounded-xl border border-amber-300 px-4 text-sm font-extrabold text-amber-800"
        >
          {tx("clarificationNeeded")}
        </button>

        <button
          disabled={isPending}
          onClick={() =>
            recordDecision("approve_inspection")
          }
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#123F30] px-4 text-sm font-extrabold text-white"
        >
          <CalendarClock size={17} />
          {tx("scheduleInspection")}
        </button>

        <button
          disabled={isPending || !canVerify}
          onClick={() => recordDecision("verify")}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#D5C661] px-4 text-sm font-extrabold text-[#123F30] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <CheckCircle2 size={17} />
          {tx("confirmVerified")}
        </button>
      </div>

      <p className="mt-3 text-xs leading-5 text-stone-500">
        {tx("verificationGuard")}
      </p>
    </div>
  );
}

// ============================================================
// COMMON COMPONENTS
// ============================================================

function ReportItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-stone-100 bg-stone-50 p-3">
      <p className="text-[10px] font-bold uppercase tracking-[.08em] text-stone-400">
        {label}
      </p>

      <p className="mt-1 text-sm font-extrabold text-stone-800">
        {value}
      </p>
    </div>
  );
}

// ============================================================
// LOCATION SCREEN
// ============================================================

function LocationScreen({
  tx,
  claims,
  role,
}: {
  tx: (key: PortalTextKey) => string;
  claims: SavedClaim[];
  role: Role;
}) {
  const farms = trpc.agroIntel.farms.listMine.useQuery(
    undefined,
    { enabled: role === "farmer" },
  );

  const rows =
    role === "farmer" && farms.data?.length
      ? farms.data.map((farm) => ({
          id: String(farm.id),
          label: farm.label,
          survey: farm.surveyNumber,
          location: farm.locationLabel,
          latitude: farm.latitude,
          longitude: farm.longitude,
        }))
      : claims.map((claim) => ({
          id: claim.id,
          label: claim.cropType,
          survey: claim.surveyNumber,
          location: claim.locationLabel,
          latitude: claim.latitude,
          longitude: claim.longitude,
        }));

  return (
    <section className="rounded-[1.5rem] border border-stone-200 bg-white p-6">
      <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
        {tx("fieldLocation")}
      </p>

      <h2 className="mt-1 text-2xl font-extrabold">
        {tx("locations")}
      </h2>

      <div className="mt-6 space-y-3">
        {rows.length ? (
          rows.map((row) => (
            <div
              key={row.id}
              className="rounded-xl border border-stone-100 bg-[#F7F8F4] p-4"
            >
              <div className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 text-emerald-800"
                  size={20}
                />

                <div>
                  <p className="text-sm font-extrabold">
                    {row.label}
                  </p>

                  <p className="mt-1 text-xs text-stone-500">
                    {tx("landAndSurvey")} · {row.survey ?? "—"}
                  </p>

                  <p className="mt-1 text-xs font-semibold text-emerald-800">
                    {row.location ?? tx("fieldLocation")}
                  </p>

                  <p className="mt-1 text-[11px] text-stone-500">
                    {row.latitude && row.longitude
                      ? `${row.latitude}, ${row.longitude}`
                      : tx("fieldLocation")}
                  </p>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="rounded-xl bg-stone-50 p-4 text-sm text-stone-500">
            {tx("noClaims")}
          </p>
        )}
      </div>
    </section>
  );
}

// ============================================================
// REPORTS SCREEN
// ============================================================

function ReportsScreen({
  tx,
  claims,
  openClaim,
}: {
  tx: (key: PortalTextKey) => string;
  claims: SavedClaim[];
  openClaim: (claim?: SavedClaim) => void;
}) {
  return (
    <section className="rounded-[1.5rem] border border-stone-200 bg-white p-6">
      <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
        {tx("programmeReports")}
      </p>

      <h2 className="mt-1 text-2xl font-extrabold">
        {tx("reports")}
      </h2>

      <p className="mt-2 text-sm leading-6 text-stone-500">
        {tx("claimUpdates")}
      </p>

      <div className="mt-6 space-y-3">
        {claims.length ? (
          claims.map((claim) => (
            <button
              key={claim.id}
              onClick={() => openClaim(claim)}
              className="flex w-full items-center justify-between rounded-xl border border-stone-100 bg-[#F7F8F4] p-4 text-left hover:border-emerald-300"
            >
              <div>
                <p className="text-sm font-extrabold">
                  {tx("preliminaryReport")} · {claim.id}
                </p>

                <p className="mt-1 text-xs text-stone-500">
                  {claim.cropType} · {claim.incidentType} ·{" "}
                  {claim.locationLabel ?? tx("fieldLocation")}
                </p>
              </div>

              <FileBarChart
                size={19}
                className="text-emerald-800"
              />
            </button>
          ))
        ) : (
          <p className="rounded-xl bg-stone-50 p-4 text-sm text-stone-500">
            {tx("noClaims")}
          </p>
        )}
      </div>
    </section>
  );
}

// ============================================================
// OFFICERS SCREEN
// ============================================================

function OfficersScreen({
  tx,
  summary,
  loading,
}: {
  tx: (key: PortalTextKey) => string;
  summary?: ProgrammeSummary;
  loading: boolean;
}) {
  return (
    <section className="rounded-[1.5rem] border border-stone-200 bg-white p-6">
      <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
        {tx("governmentPortal")}
      </p>

      <h2 className="mt-1 text-2xl font-extrabold">
        {tx("manageOfficers")}
      </h2>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Activity
          text={`Registered Officers: ${
            loading ? "Loading..." : summary?.officerCount ?? 0
          }`}
        />

        <Activity
          text={`Registered Farmers: ${
            loading ? "Loading..." : summary?.farmerCount ?? 0
          }`}
        />

        <Activity
          text={`Total Claims: ${
            loading ? "Loading..." : summary?.totalClaims ?? 0
          }`}
        />

        <Activity
          text={`Open Claims: ${
            loading ? "Loading..." : summary?.openClaims ?? 0
          }`}
        />
      </div>
    </section>
  );
}

// ============================================================
// METRIC AND ACTIVITY
// ============================================================

function Metric({
  icon: Icon,
  label,
  value,
  note,
}: {
  icon: typeof BarChart3;
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-[1.3rem] border border-stone-200 bg-white p-4">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#E8F0EA] text-emerald-800">
        <Icon size={18} />
      </span>

      <p className="mt-4 text-[11px] font-bold uppercase tracking-[.1em] text-stone-400">
        {label}
      </p>

      <p className="mt-1 text-lg font-extrabold">
        {value}
      </p>

      <p className="mt-1 text-xs text-stone-500">
        {note}
      </p>
    </div>
  );
}

function Activity({ text }: { text: string }) {
  return (
    <div className="rounded-xl bg-[#F7F8F4] p-4 text-sm font-bold text-stone-700">
      {text}
    </div>
  );
}

// ============================================================
// PROFILE SCREEN
// ============================================================

function ProfileScreen({
  tx,
  role,
}: {
  tx: (key: PortalTextKey) => string;
  role: Role;
}) {
  const profile = trpc.agroIntel.profile.getMine.useQuery();
  const { logout } = useAuth();
  const [, setLocation] = useLocation();

  const farms = trpc.agroIntel.farms.listMine.useQuery(
    undefined,
    { enabled: role === "farmer" },
  );

  const save = trpc.agroIntel.profile.save.useMutation();

  const [name, setName] = useState(pendingUserName());
  const [mobileNumber, setMobileNumber] = useState("");
  const [village, setVillage] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [taluk, setTaluk] = useState("");

  const pending = (() => {
    try {
      return JSON.parse(
        window.localStorage.getItem("agrointel-pending-registration") ??
          "null",
      ) as {
        designation?: string;
        department?: string;
      } | null;
    } catch {
      return null;
    }
  })();

  useMemo(() => {
    const value = profile.data?.profile;

    if (value) {
      setName(
        pendingUserName() ||
          profile.data?.user?.name ||
          "",
      );

      setMobileNumber(value.mobileNumber ?? "");
      setVillage(value.village ?? "");
      setDistrict(value.district ?? "");
      setState(value.state ?? "");
      setTaluk(value.taluk ?? "");
    }

    return null;
  }, [profile.data?.profile]);

  const submit = async () => {
    try {
      await save.mutateAsync({
        name,
        preferredLanguage: (profile.data?.profile
          ?.preferredLanguage ?? "en") as SupportedLanguage,
        mobileNumber,
        village,
        district,
        state,
        taluk,
      });

      toast.success(tx("profileSaved"));
    } catch {
      toast.error(tx("profileSaveFailed"));
    }
  };

  return (
    <section className="rounded-[1.5rem] border border-stone-200 bg-white p-5 sm:p-7">
      <p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">
        {tx("profile")}
      </p>

      <h2 className="mt-1 text-2xl font-extrabold">
        {tx("profileDetails")}
      </h2>

      <div className="mt-5 rounded-xl border border-emerald-100 bg-stone-50 p-4">
        <p className="text-[10px] font-bold uppercase tracking-[.1em] text-stone-400">
          {tx("secureAccess")}
        </p>

        {role === "farmer" && (
          <div className="mt-2 space-y-1 text-sm font-semibold text-stone-700">
            <p>
              {tx("locations")}: {farms.data?.length ?? 0}
            </p>

            <p>
              {farms.data?.[0]?.primaryCrop ??
                tx("claimUpdates")}
            </p>
          </div>
        )}

        {role === "officer" && (
          <div className="mt-2 space-y-1 text-sm font-semibold text-stone-700">
            <p>
              {pending?.designation || tx("officerPortal")}
            </p>

            <p>
              {pending?.department || tx("fieldLocation")}
            </p>
          </div>
        )}

        {role === "government" && (
          <p className="mt-2 text-sm font-semibold text-stone-700">
            {tx("manageOfficers")} · {tx("allClaims")}
          </p>
        )}
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {(
          [
            [tx("profileDetails"), name, setName],
            [tx("mobileNumber"), mobileNumber, setMobileNumber],
            [tx("state"), state, setState],
            [tx("district"), district, setDistrict],
            [tx("taluk"), taluk, setTaluk],
            [tx("village"), village, setVillage],
          ] as Array<
            [string, string, (value: string) => void]
          >
        ).map(([label, value, setter]) => (
          <label
            key={label}
            className="block text-xs font-bold text-stone-700"
          >
            <span>{label}</span>

            <input
              value={value}
              onChange={(event) =>
                setter(event.target.value)
              }
              className="mt-2 block w-full rounded-xl border border-stone-200 px-3 py-3 text-sm"
            />
          </label>
        ))}
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          onClick={submit}
          disabled={save.isPending}
          className="min-h-11 rounded-xl bg-[#123F30] px-5 text-sm font-extrabold text-white"
        >
          {save.isPending
            ? tx("saving")
            : tx("saveProfile")}
        </button>

        <button
          onClick={async () => {
            await logout();
            setLocation("/");
          }}
          className="min-h-11 rounded-xl border border-red-200 bg-white px-5 text-sm font-extrabold text-red-700 hover:bg-red-50"
        >
          Logout
        </button>
      </div>
    </section>
  );
}