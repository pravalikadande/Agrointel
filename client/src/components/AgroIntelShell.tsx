import { languageOptions, type SupportedLanguage, t } from "@/lib/i18n";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import {
  BarChart3,
  Bell,
  ClipboardList,
  FileBarChart,
  Leaf,
  MapPinned,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";

export type WorkspaceRole = "farmer" | "officer" | "government" | "administrator";
export type AppSection = "overview" | "claims" | "new-claim" | "locations" | "reports" | "operations";

const menuByRole: Record<WorkspaceRole, Array<{ id: AppSection; label: string; icon: typeof ClipboardList }>> = {
  farmer: [
    { id: "overview", label: "My dashboard", icon: BarChart3 },
    { id: "claims", label: "My claims", icon: ClipboardList },
    { id: "new-claim", label: "New claim", icon: Plus },
    { id: "locations", label: "Farm locations", icon: MapPinned },
    { id: "reports", label: "My reports", icon: FileBarChart },
  ],
  officer: [
    { id: "overview", label: "Review queue", icon: ClipboardList },
    { id: "claims", label: "Assigned claims", icon: ShieldCheck },
    { id: "locations", label: "Field locations", icon: MapPinned },
    { id: "reports", label: "Verification reports", icon: FileBarChart },
  ],
  government: [
    { id: "overview", label: "Government overview", icon: BarChart3 },
    { id: "claims", label: "All claims", icon: ClipboardList },
    { id: "operations", label: "Officers & operations", icon: UsersRound },
    { id: "reports", label: "Reports & analytics", icon: FileBarChart },
  ],
  administrator: [
    { id: "overview", label: "Programme overview", icon: BarChart3 },
    { id: "claims", label: "Claim monitoring", icon: ClipboardList },
    { id: "operations", label: "People & operations", icon: UsersRound },
    { id: "reports", label: "Analytics & reports", icon: FileBarChart },
  ],
};

export function AgroIntelShell({
  role,
  setRole,
  section,
  setSection,
  children,
}: {
  role: WorkspaceRole;
  setRole: (role: WorkspaceRole) => void;
  section: AppSection;
  setSection: (section: AppSection) => void;
  children: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const profile = trpc.agroIntel.profile.getMine.useQuery(undefined, { enabled: isAuthenticated });
  const notifications = trpc.agroIntel.notifications.listMine.useQuery(undefined, { enabled: isAuthenticated });
  const markRead = trpc.agroIntel.notifications.markRead.useMutation({ onSuccess: () => notifications.refetch() });
  const menu = menuByRole[role];
  const roleLabel = role === "farmer" ? "Farmer Portal" : role === "officer" ? "Officer Portal" : role === "government" ? "Admin Portal" : "Administrator workspace";
  const unreadCount = notifications.data?.filter((notification) => !notification.read).length ?? 0;

  useEffect(() => {
    const storedLanguage = profile.data?.profile?.preferredLanguage as SupportedLanguage | undefined;
    if (storedLanguage && languageOptions.some((option) => option.code === storedLanguage)) setLanguage(storedLanguage);
  }, [profile.data?.profile?.preferredLanguage]);

  const selectSection = (nextSection: AppSection) => {
    setSection(nextSection);
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F7F8F4] text-stone-900">
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[17.5rem] flex-col border-r border-emerald-950/10 bg-[#12342A] px-4 py-5 text-[#F7F6EF] transition-transform duration-200 lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-2">
          <button onClick={() => setLocation("/")} className="flex items-center gap-2.5 text-left" aria-label="Return to AgroIntel home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#D5C661] text-[#12342A]"><Leaf size={20} strokeWidth={2.7} /></span>
            <span><strong className="block text-base tracking-tight">AgroIntel</strong><small className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-100/55">Claim clarity</small></span>
          </button>
          <button className="rounded-lg p-2 text-emerald-50/75 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close navigation"><X size={19} /></button>
        </div>
        <div className="mt-7 rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D5C661]">Current workspace</p>
          <p className="mt-1 text-sm font-semibold">{roleLabel}</p>
          <p className="mt-1 text-xs leading-5 text-emerald-50/60">Field-friendly tools for clear, traceable decisions.</p>
        </div>
        <nav className="mt-6 space-y-1" aria-label="Workspace navigation">
          {menu.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return <button key={item.id} onClick={() => selectSection(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${active ? "bg-[#D5C661] text-[#12342A] shadow-[0_8px_18px_rgba(0,0,0,.12)]" : "text-emerald-50/72 hover:bg-white/8 hover:text-white"}`}><Icon size={18} />{item.label}</button>;
          })}
        </nav>
        <div className="mt-auto space-y-3">
          <div className="rounded-2xl bg-[#0D281F] p-3.5">
            <p className="flex items-center gap-2 text-xs font-bold"><ShieldCheck size={15} className="text-[#D5C661]" /> Transparent assessment</p>
            <p className="mt-1.5 text-xs leading-5 text-emerald-50/55">AI-assisted results are evidence, not final government decisions.</p>
          </div>
          <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-emerald-50/70 hover:bg-white/8"><Settings size={17} />Preferences</button>
        </div>
      </aside>
      {menuOpen && <button className="fixed inset-0 z-40 bg-stone-950/40 lg:hidden" aria-label="Close navigation overlay" onClick={() => setMenuOpen(false)} />}

      <main className="min-h-screen lg:pl-[17.5rem]">
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between border-b border-stone-200/80 bg-[#F7F8F4]/92 px-4 backdrop-blur-md sm:px-6 lg:px-9">
          <div className="flex items-center gap-3">
            <button onClick={() => setMenuOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-stone-200 bg-white text-stone-700 lg:hidden" aria-label="Open navigation"><Menu size={20} /></button>
            <div><p className="hidden text-xs font-bold uppercase tracking-[0.13em] text-emerald-800 sm:block">{roleLabel}</p><h1 className="text-base font-extrabold tracking-tight sm:text-lg">{t(language, "fieldReady")}</h1></div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <label className="hidden items-center rounded-xl border border-stone-200 bg-white px-2.5 py-2 sm:flex"><span className="sr-only">Display language</span><select value={language} onChange={(event) => setLanguage(event.target.value as SupportedLanguage)} className="max-w-28 bg-transparent text-xs font-semibold outline-none"><option value="en">English</option><option value="te">తెలుగు</option><option value="hi">हिन्दी</option>{languageOptions.slice(3).map(({ code, label }) => <option key={code} value={code}>{label}</option>)}</select></label>
            <div className="hidden rounded-xl border border-stone-200 bg-white p-1 sm:flex" aria-label="Preview different roles">
              {(["farmer", "officer", "government"] as WorkspaceRole[]).map((option) => <button key={option} onClick={() => { setRole(option); setSection("overview"); }} className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold capitalize transition ${role === option ? "bg-[#12342A] text-white" : "text-stone-500 hover:text-stone-900"}`}>{option === "government" ? "Govt" : option}</button>)}
            </div>
            <div className="relative"><button onClick={() => setNotificationsOpen((open) => !open)} className="relative grid h-10 w-10 place-items-center rounded-xl border border-stone-200 bg-white text-stone-700" aria-label="View notifications"><Bell size={18} />{(unreadCount > 0 || !isAuthenticated) && <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#C6624A] ring-2 ring-white" />}</button>{notificationsOpen && <div className="absolute right-0 z-50 mt-2 w-[min(21rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-stone-200 bg-white text-stone-900 shadow-[0_18px_45px_rgba(0,0,0,.14)]"><div className="flex items-center justify-between border-b border-stone-100 px-4 py-3"><p className="text-sm font-extrabold">Claim updates</p><span className="text-[11px] font-bold text-emerald-800">{isAuthenticated ? `${unreadCount} unread` : "Preview"}</span></div>{isAuthenticated ? <div className="max-h-80 overflow-y-auto">{notifications.isLoading ? <p className="p-4 text-xs text-stone-500">Loading updates…</p> : notifications.data?.length ? notifications.data.map((notification) => <button key={notification.id} onClick={() => { if (!notification.read) markRead.mutate({ notificationId: notification.id }); }} className={`w-full border-b border-stone-100 px-4 py-3 text-left last:border-0 ${notification.read ? "bg-white" : "bg-emerald-50/55"}`}><p className="text-xs font-extrabold">{notification.title}</p><p className="mt-1 text-xs leading-5 text-stone-500">{notification.message}</p></button>) : <p className="p-4 text-xs leading-5 text-stone-500">No claim updates yet. New submissions and officer decisions will appear here.</p>}</div> : <div className="p-4"><p className="text-xs font-bold text-stone-800">Sign in to see your live claim updates.</p><p className="mt-1 text-xs leading-5 text-stone-500">This preview shows the notification centre used for clear farmer and officer actions.</p></div>}</div>}</div>
            <div className="hidden h-10 items-center gap-2.5 rounded-xl bg-white pl-1.5 pr-3 sm:flex"><span className="grid h-7 w-7 place-items-center rounded-lg bg-[#E7F0E8] text-xs font-extrabold text-emerald-900">AR</span><span className="text-xs font-bold">A. Reddy</span></div>
          </div>
        </header>
        <div className="px-4 py-6 sm:px-6 lg:px-9 lg:py-8">{children}</div>
      </main>
    </div>
  );
}
