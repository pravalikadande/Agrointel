import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { languageOptions, type SupportedLanguage } from "@/lib/i18n";
import { useEffect } from "react";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Landmark,
  Leaf,
  LockKeyhole,
  ShieldCheck,
  Sprout,
  UserRoundCheck,
  Eye,
  EyeOff,
} from "lucide-react";

import { useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

type PortalRole = "farmer" | "officer" | "government";

const roles = [
  {
    id: "farmer" as const,
    title: "Farmer",
    subtitle:
      "Register land, submit crop-damage claims, and follow every update.",
    icon: Sprout,
  },
  {
    id: "officer" as const,
    title: "Officer",
    subtitle:
      "Authorized officers can review assigned claims and record decisions.",
    icon: UserRoundCheck,
  },
  {
    id: "government" as const,
    title: "Government",
    subtitle:
      "Authorized administrators can oversee claims and officer access.",
    icon: Landmark,
  },
];

function roleFromQuery(): PortalRole {
  const role = new URLSearchParams(window.location.search).get("role");

  return role === "officer" || role === "government"
    ? role
    : "farmer";
}

// --------------------------------------------------
// ROLE SELECTION
// --------------------------------------------------


export function RoleSelection() {
  const [, setLocation] = useLocation();

  return (
    <main className="min-h-screen bg-[#F5F1EE] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#123F30] text-[#D5C661]">
            <Leaf size={27} />
          </span>

          <h1 className="mt-5 text-3xl font-extrabold text-[#123F30]">
            AgroIntel
          </h1>

          <p className="mt-2 text-sm font-semibold text-stone-500">
            Smart Crop-Damage Compensation Assistance
          </p>

          <h2 className="mt-11 text-2xl font-extrabold text-stone-900">
            Choose your portal
          </h2>
        </div>

        {/* Farmer and Officer portals only */}
        <div className="mx-auto mt-8 grid max-w-3xl gap-5 md:grid-cols-2">

          {/* Farmer Portal */}
          <button
            onClick={() => setLocation("/login?role=farmer")}
            className="rounded-2xl border border-stone-200 bg-white p-7 text-left shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg"
          >
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
              <Sprout size={23} />
            </span>

            <h3 className="mt-5 text-lg font-extrabold">
              Farmer Portal
            </h3>

            <p className="mt-2 min-h-16 text-sm leading-6 text-stone-500">
              Register land, submit crop-damage claims, and follow every update.
            </p>

            <span className="mt-5 inline-flex items-center gap-1 text-sm font-extrabold text-emerald-800">
              Login / Register
              <ChevronRight size={16} />
            </span>
          </button>

          {/* Officer Portal */}
          <button
            onClick={() => setLocation("/login?role=officer")}
            className="rounded-2xl border border-stone-200 bg-white p-7 text-left shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-lg"
          >
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-50 text-emerald-800">
              <UserRoundCheck size={23} />
            </span>

            <h3 className="mt-5 text-lg font-extrabold">
              Officer Portal
            </h3>

            <p className="mt-2 min-h-16 text-sm leading-6 text-stone-500">
              Authorized officers can review assigned claims and record decisions.
            </p>

            <span className="mt-5 inline-flex items-center gap-1 text-sm font-extrabold text-emerald-800">
              Authorized Login
              <ChevronRight size={16} />
            </span>
          </button>
        </div>

        {/* Separate Admin Login */}
        <div className="mx-auto mt-9 max-w-3xl text-center">
          <div className="border-t border-stone-200 pt-6">
            <button
              onClick={() => setLocation("/login?role=government")}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-stone-500 transition hover:bg-white hover:text-emerald-800"
            >
              <LockKeyhole size={16} />
              Admin Login
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <p className="mt-5 flex items-center justify-center gap-2 text-xs text-stone-500">
          <ShieldCheck size={14} />
          Role-based access protects portal data.
        </p>
      </div>
    </main>
  );
}


// --------------------------------------------------
// FARMER REGISTRATION
// --------------------------------------------------

export function Registration() {
  const [, setLocation] = useLocation();

  const [language, setLanguage] =
    useState<SupportedLanguage>("en");

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const register = trpc.auth.register.useMutation();

  const submit = async () => {
    if (
      !name.trim() ||
      !email.trim() ||
      !mobile.trim() ||
      !password
    ) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    try {
      await register.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        password,
        role: "farmer",
        preferredLanguage: language,
        mobileNumber: mobile.trim(),
      });

      window.localStorage.setItem(
        "agrointel-preferred-language",
        language
      );

      window.localStorage.removeItem(
        "agrointel-pending-registration"
      );

      toast.success("Farmer account created successfully.");

      // Registration does not navigate to the dashboard.
      // Farmer must log in manually.
      setLocation("/login?role=farmer");
    } catch (e) {
      toast.error(
        e instanceof Error
          ? e.message
          : "Registration failed."
      );
    }
  };

  return (
    <main className="min-h-screen bg-[#F5F1EE] px-4 py-8">
      <div className="mx-auto max-w-3xl">
        <button
          onClick={() => setLocation("/login?role=farmer")}
          className="inline-flex items-center gap-2 text-sm font-bold text-emerald-900"
        >
          <ChevronLeft size={17} />
          Back to Login
        </button>

        <section className="mt-5 overflow-hidden rounded-2xl border bg-white shadow-xl">
          <header className="bg-[#123F30] px-6 py-7 text-white">
            <p className="text-xs font-bold uppercase tracking-widest text-[#D5C661]">
              Create account
            </p>

            <h1 className="mt-2 text-2xl font-extrabold">
              Farmer Registration
            </h1>

            <p className="mt-2 text-sm text-emerald-50/80">
              Register using your email and a password.
            </p>
          </header>

          <div className="grid gap-5 p-6 sm:grid-cols-2">
            <Field label="Preferred Language">
              <select
                value={language}
                onChange={(e) =>
                  setLanguage(
                    e.target.value as SupportedLanguage
                  )
                }
              >
                {languageOptions.map((x) => (
                  <option key={x.code} value={x.code}>
                    {x.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Full Name">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
              />
            </Field>

            <Field label="Mobile Number">
              <input
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                inputMode="tel"
                placeholder="Enter mobile number"
              />
            </Field>

            <Field label="Email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
              />
            </Field>

            <Field label="Password (minimum 8 characters)">
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create password"
                  className="pr-12"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-emerald-800"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>
            </Field>
          </div>

          <footer className="flex justify-end border-t bg-stone-50 p-5">
            <button
              disabled={register.isPending}
              onClick={submit}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#123F30] px-5 text-sm font-extrabold text-white disabled:opacity-50"
            >
              {register.isPending
                ? "Creating account..."
                : "Create Account"}

              <ArrowRight size={16} />
            </button>
          </footer>
        </section>
      </div>
    </main>
  );
}

// --------------------------------------------------
// LOGIN PAGE
// --------------------------------------------------

export function RoleLogin() {
  const [, setLocation] = useLocation();

  const { refresh } = useAuth();

  const role = roleFromQuery();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const login = trpc.auth.login.useMutation();
  const logout = trpc.auth.logout.useMutation();

  const submit = async () => {
    if (!email.trim() || !password) {
      toast.error("Please enter your email and password.");
      return;
    }

    try {
      const user = await login.mutateAsync({
        email: email.trim(),
        password,
      });

      const expected =
        role === "government" ? "admin" : role;

      if (user.role !== expected) {
        // Do not leave an authenticated session for the wrong portal.
        await logout.mutateAsync();
        await refresh();

        toast.error(
          "This account is not authorized for the selected portal."
        );

        return;
      }

      await refresh();

      toast.success("Login successful!");

      setLocation("/portal");
    } catch (e) {
      toast.error(
        e instanceof Error
          ? e.message
          : "Login failed."
      );
    }
  };

  const title =
    role === "farmer"
      ? "Farmer"
      : role === "officer"
        ? "Officer"
        : "Government Admin";

  return (
    <main className="grid min-h-screen place-items-center bg-[#F5F1EE] px-4">
      <section className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-xl">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#123F30] text-[#D5C661]">
          <ShieldCheck size={22} />
        </span>

        <p className="mt-5 text-center text-xs font-bold uppercase tracking-widest text-emerald-700">
          Secure local login
        </p>

        <h1 className="mt-2 text-center text-2xl font-extrabold">
          {title} Portal Login
        </h1>

        <div className="mt-7 space-y-4">
          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="username"
            />
          </Field>

          <Field label="Password">
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="pr-12"
                autoComplete="current-password"
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-emerald-800"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>
          </Field>

          <button
            disabled={login.isPending || logout.isPending}
            onClick={submit}
            className="min-h-12 w-full rounded-xl bg-[#123F30] text-sm font-extrabold text-white disabled:opacity-50"
          >
            {login.isPending
              ? "Signing in..."
              : "Login"}
          </button>
        </div>

        {role === "farmer" && (
          <>
            <button
              onClick={() =>
                setLocation("/forgot-password")
              }
              className="mt-4 w-full text-right text-xs font-bold text-emerald-800"
            >
              Forgot Password?
            </button>

            <button
              onClick={() =>
                setLocation("/register?role=farmer")
              }
              className="mt-5 w-full text-xs font-bold text-emerald-800"
            >
              New farmer? Create an account
            </button>
          </>
        )}

        <button
          onClick={() => setLocation("/")}
          className="mt-4 w-full text-xs font-bold text-stone-500"
        >
          Choose another portal
        </button>
      </section>
    </main>
  );
}

// --------------------------------------------------
// PORTAL REDIRECT
// --------------------------------------------------

export function PortalRedirect() {
  const [, setLocation] = useLocation();

  const { user, loading, isAuthenticated } = useAuth();

  useEffect(() => {
    if (loading) return;

    if (!isAuthenticated) {
      setLocation("/login?role=farmer");
      return;
    }

    setLocation(
      user?.role === "admin"
        ? "/app?role=government"
        : `/app?role=${
            user?.role === "officer"
              ? "officer"
              : "farmer"
          }`
    );
  }, [user, loading, isAuthenticated, setLocation]);

  return (
    <div className="grid min-h-screen place-items-center">
      Opening your portal...
    </div>
  );
}

// --------------------------------------------------
// REUSABLE FORM FIELD
// --------------------------------------------------

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold text-stone-700">
        {label}
      </span>

      {children}
    </label>
  );
}