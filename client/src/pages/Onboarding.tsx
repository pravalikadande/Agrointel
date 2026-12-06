import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { languageOptions, type SupportedLanguage } from "@/lib/i18n";
import { trpc } from "@/lib/trpc";
import { ArrowRight, CheckCircle2, Leaf, LockKeyhole, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, loading } = useAuth();
  const [language, setLanguage] = useState<SupportedLanguage>("en");
  const [mobileNumber, setMobileNumber] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [taluk, setTaluk] = useState("");
  const [village, setVillage] = useState("");
  const [farmLabel, setFarmLabel] = useState("Main field");
  const [surveyNumber, setSurveyNumber] = useState("");
  const [area, setArea] = useState("");
  const [crop, setCrop] = useState("Paddy");
  const saveProfile = trpc.agroIntel.profile.save.useMutation();
  const createFarm = trpc.agroIntel.farms.create.useMutation();
  const busy = saveProfile.isPending || createFarm.isPending;

  useEffect(() => {
    const saved = window.localStorage.getItem("agrointel-preferred-language") as SupportedLanguage | null;
    if (saved && languageOptions.some((option) => option.code === saved)) setLanguage(saved);
  }, []);

  const beginRegistration = () => {
    window.localStorage.setItem("agrointel-preferred-language", language);
    startLogin();
  };

  const finish = async () => {
    const landAreaHectares = Number(area);
    if (!state || !district || !village || !surveyNumber || !Number.isFinite(landAreaHectares) || landAreaHectares <= 0) {
      toast.error("Add your locality and first-farm details so claims can be linked to the right field.");
      return;
    }
    try {
      await saveProfile.mutateAsync({ preferredLanguage: language, mobileNumber: mobileNumber || undefined, state, district, taluk: taluk || undefined, village });
      await createFarm.mutateAsync({ label: farmLabel, surveyNumber, landAreaHectares, primaryCrop: crop, locationLabel: `${village}, ${district}, ${state}` });
      window.localStorage.removeItem("agrointel-preferred-language");
      toast.success("Your farmer profile and first farm are ready.");
      setLocation("/app?role=farmer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We could not save your profile. Please try again.");
    }
  };

  if (loading) return <div className="grid min-h-screen place-items-center bg-[#F5F0F1] text-sm font-bold text-emerald-900">Preparing registration…</div>;

  if (!isAuthenticated) return <main className="grid min-h-screen place-items-center bg-[#F5F0F1] px-4 py-10"><section className="w-full max-w-[31rem] rounded-2xl border border-stone-200 bg-white px-7 py-9 shadow-[0_18px_55px_rgba(36,43,37,.12)] sm:px-10"><div className="flex flex-col items-center text-center"><span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#123F30] text-[#D5C661]"><Leaf size={27} strokeWidth={2.4} /></span><h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#123F30]">AgroIntel</h1><p className="mt-1 text-xs font-semibold tracking-wide text-stone-500">Smart Disaster Compensation Assistance</p></div><div className="mt-9 border-t border-stone-100 pt-7"><h2 className="text-center text-xl font-extrabold tracking-tight text-stone-900">Choose Your Preferred Language</h2><p className="mt-1 text-center text-sm font-semibold text-stone-500">మీరు కావాలనుకున్న భాషను ఎంచుకోండి.</p><label className="mt-7 block"><span className="mb-2 block text-sm font-bold text-stone-700">Preferred Language / మీరు ఎంచుకున్న భాష</span><select value={language} onChange={(event) => setLanguage(event.target.value as SupportedLanguage)} className="min-h-12 border-stone-300 text-sm font-semibold"><option value="" disabled>Select a language</option>{languageOptions.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}</select></label><button onClick={beginRegistration} className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#123F30] text-sm font-extrabold text-white hover:bg-[#1C5741]">Continue <ArrowRight size={17} /></button><p className="mt-5 flex items-center justify-center gap-2 text-xs font-medium text-stone-500"><LockKeyhole size={14} className="text-[#123F30]" />Your information is kept secure</p></div><button onClick={() => setLocation("/welcome")} className="mt-7 block w-full text-center text-xs font-bold text-emerald-800 hover:text-emerald-600">Learn about AgroIntel first</button></section></main>;

  return <main className="min-h-screen bg-[#F7F8F4] px-4 py-6 sm:px-7 sm:py-10"><div className="mx-auto max-w-4xl"><div className="overflow-hidden rounded-[1.75rem] border border-stone-200 bg-white shadow-[0_22px_70px_rgba(18,52,42,.1)]"><div className="bg-[#12342A] px-6 py-7 text-white sm:px-9"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[#D5C661] text-[#12342A]"><Leaf size={21} /></span><p className="mt-5 text-xs font-bold uppercase tracking-[.14em] text-[#D5C661]">Step 2 of 2 · Farmer registration</p><h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Set up a claim-ready farm record.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-emerald-50/72">Selected language: <strong>{languageOptions.find((option) => option.code === language)?.label}</strong>. Add only the information needed to link crop-damage claims to the right field.</p></div><div className="grid gap-9 p-6 sm:p-9 lg:grid-cols-[1fr_1fr]"><section><p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">Profile & locality</p><h2 className="mt-1 text-xl font-extrabold tracking-tight">How should AgroIntel support you?</h2><div className="mt-6 space-y-4"><Field label="Preferred language"><select value={language} onChange={(event) => setLanguage(event.target.value as SupportedLanguage)}>{languageOptions.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}</select></Field><Field label="Mobile number (optional)"><input value={mobileNumber} onChange={(event) => setMobileNumber(event.target.value)} inputMode="tel" placeholder="For claim updates if your programme enables it" /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="State"><input value={state} onChange={(event) => setState(event.target.value)} /></Field><Field label="District"><input value={district} onChange={(event) => setDistrict(event.target.value)} /></Field><Field label="Mandal / Taluk"><input value={taluk} onChange={(event) => setTaluk(event.target.value)} /></Field><Field label="Village"><input value={village} onChange={(event) => setVillage(event.target.value)} /></Field></div></div></section><section><p className="text-[11px] font-bold uppercase tracking-[.12em] text-emerald-700">First farm</p><h2 className="mt-1 text-xl font-extrabold tracking-tight">Create a field record.</h2><div className="mt-6 space-y-4"><Field label="Farm label"><input value={farmLabel} onChange={(event) => setFarmLabel(event.target.value)} /></Field><Field label="Survey / land number"><input value={surveyNumber} onChange={(event) => setSurveyNumber(event.target.value)} placeholder="For example: 14/2B" /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Land area (hectares)"><input value={area} onChange={(event) => setArea(event.target.value)} inputMode="decimal" /></Field><Field label="Primary crop"><select value={crop} onChange={(event) => setCrop(event.target.value)}><option>Paddy</option><option>Chilli</option><option>Cotton</option><option>Maize</option><option>Other</option></select></Field></div><div className="rounded-xl bg-[#E8F0EA] p-4 text-xs leading-5 text-stone-600"><MapPin className="mr-1 inline h-4 w-4 text-emerald-700" />You can add or correct the approximate field location at claim submission. Precise location is never shown publicly.</div></div></section></div><div className="flex flex-col-reverse gap-3 border-t border-stone-100 bg-stone-50 px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-9"><p className="text-xs leading-5 text-stone-500"><CheckCircle2 className="mr-1 inline h-4 w-4 text-emerald-700" />You can add more farms later. Avoid entering sensitive identity numbers here.</p><button disabled={busy} onClick={finish} className="min-h-11 rounded-xl bg-[#12342A] px-5 text-sm font-extrabold text-white hover:bg-[#1C4A3B] disabled:opacity-60">{busy ? "Saving your profile…" : "Save and open workspace"}</button></div></div></div></main>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block"><span className="mb-2 block text-xs font-bold text-stone-700">{label}</span>{children}</label>; }
