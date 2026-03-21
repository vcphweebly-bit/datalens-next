import { redirect } from "next/navigation";
import { DataLensStudio } from "@/components/datalens-studio";
import { getSessionUser } from "@/lib/auth";

export default async function AppDashboardPage() {
  const user = await getSessionUser();

  if (!user) {
    redirect("/login?redirectTo=/app");
  }

  return <DataLensStudio currentUser={user} />;
}
