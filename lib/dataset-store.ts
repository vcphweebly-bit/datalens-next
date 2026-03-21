import { promises as fs } from "node:fs";
import path from "node:path";
import type { StoredDataset } from "@/lib/datalens";

const DATASETS_PATH = path.join(process.cwd(), "data", "datasets.json");

export async function readDatasets() {
  const raw = await fs.readFile(DATASETS_PATH, "utf8");
  return JSON.parse(raw) as StoredDataset[];
}

async function writeDatasets(datasets: StoredDataset[]) {
  await fs.writeFile(DATASETS_PATH, `${JSON.stringify(datasets, null, 2)}\n`, "utf8");
}

export async function listDatasetsForUser(userId: string, role: string) {
  const datasets = await readDatasets();
  return role === "Admin" ? datasets : datasets.filter((dataset) => dataset.ownerId === userId);
}

export async function createDataset(dataset: StoredDataset) {
  const datasets = await readDatasets();
  datasets.unshift(dataset);
  await writeDatasets(datasets);
  return dataset;
}

export async function deleteDataset(datasetId: string, actor: { id: string; role: string }) {
  const datasets = await readDatasets();
  const target = datasets.find((dataset) => dataset.id === datasetId);
  if (!target) {
    throw new Error("Dataset not found.");
  }
  if (actor.role !== "Admin" && target.ownerId !== actor.id) {
    throw new Error("Forbidden.");
  }
  const next = datasets.filter((dataset) => dataset.id !== datasetId);
  await writeDatasets(next);
}

export async function datasetActivityByUser() {
  const datasets = await readDatasets();
  const grouped = new Map<string, { ownerId: string; ownerName: string; ownerEmail: string; ownerRole: string; ownerAvatar: string; uploads: number; totalStudents: number; latestUpload: string; datasets: StoredDataset[] }>();

  for (const dataset of datasets) {
    const current = grouped.get(dataset.ownerId) ?? {
      ownerId: dataset.ownerId,
      ownerName: dataset.ownerName,
      ownerEmail: dataset.ownerEmail,
      ownerRole: dataset.ownerRole,
      ownerAvatar: dataset.ownerAvatar,
      uploads: 0,
      totalStudents: 0,
      latestUpload: dataset.uploadedAt,
      datasets: [],
    };

    current.uploads += 1;
    current.totalStudents += dataset.students;
    current.latestUpload = dataset.uploadedAt;
    current.datasets.push(dataset);
    grouped.set(dataset.ownerId, current);
  }

  return Array.from(grouped.values());
}
