import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");

  const resetMutation = trpc.auth.requestPasswordReset.useMutation({
    onSuccess: (data) => {
      toast.success(
        data.message || "If your account exists, a reset link has been sent."
      );
      setEmail("");
    },
    onError: (error) => {
      toast.error(error.message || "Unable to process your request.");
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error("Please enter your registered email address.");
      return;
    }

    resetMutation.mutate({
      email: email.trim(),
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-green-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="mb-2 text-2xl font-bold text-green-800">
          Forgot Password?
        </h1>

        <p className="mb-6 text-sm text-gray-600">
          Enter your registered email address. We will send you a password
          reset link if an account exists.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Email Address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              required
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-green-600"
            />
          </div>

          <button
            type="submit"
            disabled={resetMutation.isPending}
            className="w-full rounded-lg bg-green-700 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
          >
            {resetMutation.isPending ? "Sending..." : "Send Reset Link"}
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