import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { AppUser, StoredUserRecord, UserRole } from "@/lib/auth-config";

const USERS_PATH = path.join(process.cwd(), "data", "users.json");
export const ADMIN_SECRET_CODE = "DL-ADMIN-2026-7XQ9-KM42";
export const PRIMARY_ADMIN_ID = "usr_admin_001";

function sanitizeUser(user: StoredUserRecord): AppUser {
  const { passwordHash: _passwordHash, createdAt: _createdAt, active: _active, ...safeUser } = user;
  return safeUser;
}

function toAvatar(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "DL";
}

function hashPassword(password: string, salt = randomBytes(16).toString("hex")) {
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string) {
  const [salt, originalHash] = storedHash.split(":");
  if (!salt || !originalHash) return false;
  const derived = scryptSync(password, salt, 64);
  const original = Buffer.from(originalHash, "hex");
  return original.length === derived.length && timingSafeEqual(original, derived);
}

export async function readUsers() {
  const raw = await fs.readFile(USERS_PATH, "utf8");
  return JSON.parse(raw) as StoredUserRecord[];
}

async function writeUsers(users: StoredUserRecord[]) {
  await fs.writeFile(USERS_PATH, `${JSON.stringify(users, null, 2)}\n`, "utf8");
}

export async function listUsers() {
  const users = await readUsers();
  return users.filter((user) => user.active).map(sanitizeUser);
}

export async function findUserByCredentials(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const users = await readUsers();
  const user = users.find((item) => item.active && item.email.toLowerCase() === normalizedEmail);
  if (!user) return null;
  return verifyPassword(password, user.passwordHash) ? sanitizeUser(user) : null;
}

export async function createUser(input: { name: string; email: string; password: string; role: UserRole; organization?: string; avatar?: string; className?: string; section?: string }) {
  const users = await readUsers();
  const normalizedEmail = input.email.trim().toLowerCase();

  if (users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
    throw new Error("A user with that email already exists.");
  }

  const user: StoredUserRecord = {
    id: `usr_${Date.now()}`,
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(input.password),
    role: input.role,
    organization: input.organization?.trim() || "codewright.space",
    avatar: input.avatar?.trim() || toAvatar(input.name),
    className: input.className?.trim() || undefined,
    section: input.section?.trim() || undefined,
    createdAt: new Date().toISOString(),
    active: true,
  };

  users.push(user);
  await writeUsers(users);
  return sanitizeUser(user);
}

export async function updateUser(input: { id: string; name: string; email: string; role: UserRole; organization?: string; avatar?: string; className?: string; section?: string }) {
  const users = await readUsers();
  const normalizedEmail = input.email.trim().toLowerCase();
  const index = users.findIndex((user) => user.id === input.id);

  if (index === -1) {
    throw new Error("User not found.");
  }

  if (users.some((user, userIndex) => userIndex !== index && user.email.toLowerCase() === normalizedEmail)) {
    throw new Error("Another user already uses that email.");
  }

  const existing = users[index];
  users[index] = {
    ...existing,
    name: input.name.trim(),
    email: normalizedEmail,
    role: input.role,
    organization: input.organization?.trim() || "codewright.space",
    avatar: input.avatar?.trim() || existing.avatar || toAvatar(input.name),
    className: input.className?.trim() || undefined,
    section: input.section?.trim() || undefined,
  };

  await writeUsers(users);
  return sanitizeUser(users[index]);
}

export async function deactivateUser(id: string) {
  const users = await readUsers();
  const index = users.findIndex((user) => user.id === id);

  if (index === -1) {
    throw new Error("User not found.");
  }

  if (users[index].id === PRIMARY_ADMIN_ID) {
    throw new Error("Primary admin cannot be dissolved.");
  }

  users[index] = {
    ...users[index],
    active: false,
  };

  await writeUsers(users);
}
