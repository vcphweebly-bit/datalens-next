import { cookies } from "next/headers";
import type { AppUser } from "@/lib/auth-config";
import { findUserByCredentials, listUsers } from "@/lib/user-store";

export type { AppUser } from "@/lib/auth-config";
export { findUserByCredentials, listUsers } from "@/lib/user-store";

export const SESSION_COOKIE = "datalens_session";

function encodeSession(user: AppUser) {
  return Buffer.from(JSON.stringify(user)).toString("base64url");
}

function decodeSession(value: string): AppUser | null {
  try {
    return JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as AppUser;
  } catch {
    return null;
  }
}

export async function createSession(user: AppUser) {
  const store = await cookies();
  store.set(SESSION_COOKIE, encodeSession(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSessionUser() {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  return decodeSession(raw);
}

export async function requireAdminUser() {
  const user = await getSessionUser();
  return user?.role === "Admin" ? user : null;
}
