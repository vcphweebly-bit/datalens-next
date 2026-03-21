import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { ADMIN_SECRET_CODE, createUser, deactivateUser, listUsers, updateUser } from "@/lib/user-store";
import type { UserRole } from "@/lib/auth-config";

export async function GET() {
  const user = await getSessionUser();
  if (user?.role !== "Admin") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const users = await listUsers();
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const actor = await getSessionUser();
  if (actor?.role !== "Admin") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await request.json().catch(() => null) as {
    name?: string;
    email?: string;
    password?: string;
    role?: UserRole;
    organization?: string;
    avatar?: string;
    className?: string;
    section?: string;
    secretCode?: string;
  } | null;

  if (!body?.name || !body?.email || !body?.password || !body?.role || !body?.secretCode) {
    return NextResponse.json({ error: "Name, email, password, role, and secret code are required." }, { status: 400 });
  }

  if (body.secretCode.trim() !== ADMIN_SECRET_CODE) {
    return NextResponse.json({ error: "Secret code is invalid." }, { status: 401 });
  }

  try {
    const user = await createUser({
      name: body.name,
      email: body.email,
      password: body.password,
      role: body.role,
      organization: body.organization,
      avatar: body.avatar,
      className: body.className,
      section: body.section,
    });

    return NextResponse.json({ ok: true, user });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to create user." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const actor = await getSessionUser();
  if (actor?.role !== "Admin") {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await request.json().catch(() => null) as {
    id?: string;
    name?: string;
    email?: string;
    role?: UserRole;
    organization?: string;
    avatar?: string;
    className?: string;
    section?: string;
    action?: string;
  } | null;

  if (!body?.id) {
    return NextResponse.json({ error: "Id is required." }, { status: 400 });
  }

  try {
    if (body.action === "deactivate") {
      await deactivateUser(body.id);
      return NextResponse.json({ ok: true });
    }

    if (!body?.name || !body?.email || !body?.role) {
      return NextResponse.json({ error: "Id, name, email, and role are required." }, { status: 400 });
    }

    const user = await updateUser({
      id: body.id,
      name: body.name,
      email: body.email,
      role: body.role,
      organization: body.organization,
      avatar: body.avatar,
      className: body.className,
      section: body.section,
    });

    return NextResponse.json({ ok: true, user });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to update user." }, { status: 400 });
  }
}
