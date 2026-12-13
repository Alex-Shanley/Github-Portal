"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, secretEquals, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const username = String(form.get("username") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "/");

  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedPass = process.env.ADMIN_PASSWORD;
  if (!expectedUser || !expectedPass || !process.env.SESSION_SECRET) {
    return { error: "Login isn't configured yet. Set ADMIN_USERNAME, ADMIN_PASSWORD and SESSION_SECRET." };
  }

  const [userOk, passOk] = await Promise.all([
    secretEquals(username.toLowerCase(), expectedUser.toLowerCase()),
    secretEquals(password, expectedPass),
  ]);
  if (!userOk || !passOk) {
    await new Promise((r) => setTimeout(r, 600));
    return { error: "That username and password don't match." };
  }

  (await cookies()).set(SESSION_COOKIE, await createSession(username), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : "/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
