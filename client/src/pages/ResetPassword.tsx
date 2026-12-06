import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const token =
    new URLSearchParams(window.location.search).get("token") || "";

  const resetMutation = trpc.auth.resetPassword.useMutation({
    onSuccess: () => {
      toast.success("Password reset successfully!");
      setPassword("");
      setConfirmPassword("");
      window.location.href = "/login?role=farmer";
    },
    onError: (error) => {
      toast.error(error.message || "Password reset failed.");
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!token) {
      toast.error("Invalid or missing reset link.");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    resetMutation.mutate({
      token,
      newPassword: password,
    });
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-lg">
          <h1 className="mb-3 text-xl font-bold text-red-600">
            Invalid Reset Link
          </h1>

          <p className="mb-5 text-sm text-gray-600">
            This password reset link is missing or invalid. Please request a
            new one.
          </p>

          <Link href="/forgot-password">
            <span className="cursor-pointer font-medium text-green-700 hover:underline">
              Request New Reset Link
            </span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-green-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-2xl font-bold text-green-800">
          Reset Password
        </h1>

        <p className="mb-6 text-sm text-gray-600">
          Create a new password for your AgroIntel account.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              New Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter new password"
              minLength={8}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-green-600"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Confirm Password
            </label>

            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              minLength={8}
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-green-600"
            />
          </div>

          <button
            type="submit"
            disabled={resetMutation.isPending}
            className="w-full rounded-lg bg-green-700 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
          >
            {resetMutation.isPending ? "Updating..." : "Reset Password"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/login?role=farmer">
            <span className="cursor-pointer text-sm font-medium text-green-700 hover:underline">
              Back to Login
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}