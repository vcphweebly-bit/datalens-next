import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createDataset, deleteDataset, listDatasetsForUser } from "@/lib/dataset-store";
import type { StoredDataset } from "@/lib/datalens";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const datasets = await listDatasetsForUser(user.id, user.role);
  return NextResponse.json({ datasets });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const body = await request.json().catch(() => null) as { dataset?: StoredDataset } | null;
  if (!body?.dataset) {
    return NextResponse.json({ error: "Dataset payload is required." }, { status: 400 });
  }

  const created = await createDataset(body.dataset);
  return NextResponse.json({ ok: true, dataset: created });
}

export async function DELETE(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const url = new URL(request.url);
  const datasetId = url.searchParams.get("id");
  if (!datasetId) {
    return NextResponse.json({ error: "Dataset id is required." }, { status: 400 });
  }

  try {
    await deleteDataset(datasetId, { id: user.id, role: user.role });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to delete dataset." }, { status: 400 });
  }
}
