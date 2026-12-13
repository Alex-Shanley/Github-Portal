"use client";

import { useActionState } from "react";
import { login, type LoginState } from "../actions/auth";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="space-y-4 rounded-xl border border-side-line bg-side-2 p-6">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-side-text">Username</span>
        <input
          name="username"
          autoComplete="username"
          required
          autoFocus
          className="w-full rounded-md border border-side-line bg-side px-3 py-2 text-sm text-white outline-none placeholder:text-side-muted focus:border-accent"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-medium text-side-text">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="w-full rounded-md border border-side-line bg-side px-3 py-2 text-sm text-white outline-none focus:border-accent"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-300">
          {state.error}
        </p>
      )}
      <button
        disabled={pending}
        className="w-full rounded-md bg-accent px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
