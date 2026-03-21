import { redirect } from "next/navigation";
import { BarChart3, ShieldCheck, UserPlus, Users, Activity, Sparkles } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { listUsers } from "@/lib/user-store";
import { datasetActivityByUser, readDatasets } from "@/lib/dataset-store";
import { AdminUserCreator } from "@/components/admin-user-creator";
import { AuthLogoutButton } from "@/components/auth-logout-button";
import { AdminUserEditor } from "@/components/admin-user-editor";
import { AdminDatasetInsight } from "@/components/admin-dataset-insight";

export default async function AdminPage() {
  const user = await getSessionUser();

  if (!user) redirect("/login?redirectTo=/admin");
  if (user.role !== "Admin") redirect("/app");

  const users = await listUsers();
  const activity = await datasetActivityByUser();
  const datasets = await readDatasets();
  const activeUserIds = new Set(users.map((item) => item.id));
  const visibleDatasets = datasets.filter((dataset) => activeUserIds.has(dataset.ownerId));
  const hiddenDatasets = datasets.filter((dataset) => !activeUserIds.has(dataset.ownerId));
  const visibleActivity = activity.filter((item) => activeUserIds.has(item.ownerId));
  const roleCounts = {
    Admin: users.filter((item) => item.role === "Admin").length,
    Teacher: users.filter((item) => item.role === "Teacher").length,
    Analyst: users.filter((item) => item.role === "Analyst").length,
  };
  const totalStudentsProcessed = visibleDatasets.reduce((sum, item) => sum + item.students, 0);
  const orphanedDatasetCount = hiddenDatasets.length;

  return (
    <main className="relative min-h-screen overflow-hidden px-4 py-6 sm:px-6 lg:px-8">
      <AuthLogoutButton />
      <div className="orbit left-[-8rem] top-24 h-80 w-80" />
      <div className="orbit reverse right-[-8rem] top-[32rem] h-72 w-72" />

      <div className="mx-auto max-w-[1500px] space-y-6">
        <section className="surface rounded-[36px] p-6 lg:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="text-xs uppercase tracking-[0.35em] text-cyan-200/70">Admin control</div>
              <h1 className="panel-title mt-3 text-4xl font-bold text-white lg:text-5xl">User management and access overview</h1>
              <p className="mt-3 max-w-3xl text-white/62">
                Manage live users, review role distribution, inspect active uploads, and directly clean up hidden datasets left behind by removed accounts.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/70">
              <Sparkles className="h-4 w-4 text-cyan-200" />
              Signed in as {user.name}
            </div>
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total users", value: String(users.length), sub: "Active accounts", icon: Users },
            { label: "Admins", value: String(roleCounts.Admin), sub: "Control access", icon: ShieldCheck },
            { label: "Teachers", value: String(roleCounts.Teacher), sub: "Operational users", icon: UserPlus },
            { label: "Analysts", value: String(roleCounts.Analyst), sub: "Reporting access", icon: BarChart3 },
          ].map(({ label, value, sub, icon: Icon }) => (
            <div key={label} className="surface metric-glow rounded-[28px] p-5">
              <Icon className="h-5 w-5 text-cyan-200" />
              <div className="mt-4 text-xs uppercase tracking-[0.24em] text-white/45">{label}</div>
              <div className="mt-3 text-4xl font-semibold text-white">{value}</div>
              <div className="mt-2 text-sm text-white/52">{sub}</div>
            </div>
          ))}
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[0.88fr_1.12fr]">
          <div className="space-y-6">
            <AdminUserCreator />

            <section className="surface rounded-[30px] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs uppercase tracking-[0.3em] text-cyan-200/70">Directory status</div>
                  <h2 className="panel-title mt-2 text-2xl font-semibold text-white">Current user footprint</h2>
                </div>
                <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/68">
                  {users.length} active users
                </div>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
                  <div className="text-xs uppercase tracking-[0.22em] text-white/40">Users with uploads</div>
                  <div className="mt-3 text-3xl font-semibold text-white">{visibleActivity.length}</div>
                </div>
                <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
                  <div className="text-xs uppercase tracking-[0.22em] text-white/40">Visible datasets</div>
                  <div className="mt-3 text-3xl font-semibold text-white">{visibleDatasets.length}</div>
                </div>
                <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-5">
                  <div className="text-xs uppercase tracking-[0.22em] text-white/40">Hidden datasets</div>
                  <div className="mt-3 text-3xl font-semibold text-white">{hiddenDatasets.length}</div>
                </div>
              </div>

              {orphanedDatasetCount > 0 ? (
                <div className="mt-4 rounded-[22px] border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm text-amber-100">
                  Admin can now review and delete all {orphanedDatasetCount} hidden dataset{orphanedDatasetCount === 1 ? "" : "s"} from the insight section below.
                </div>
              ) : null}
            </section>
          </div>

          <section className="surface rounded-[34px] p-6 lg:p-8">
            <div className="mb-5 flex items-end justify-between gap-4">
              <div>
                <div className="text-xs uppercase tracking-[0.35em] text-white/50">Current users</div>
                <h2 className="panel-title mt-2 text-3xl font-semibold text-white">Editable user directory</h2>
              </div>
              <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/68">{users.length} active users</div>
            </div>

            {users.length ? (
              <div className="grid gap-4 2xl:grid-cols-2">
                {users.map((item) => <AdminUserEditor key={item.id} user={item} />)}
              </div>
            ) : (
              <div className="rounded-[24px] border border-white/8 bg-white/[0.03] p-8 text-center text-white/58">
                No active users remain. Create a user to repopulate the admin directory.
              </div>
            )}
          </section>
        </div>

        <section className="surface rounded-[34px] p-6 lg:p-8">
          <div className="mb-6 flex items-center gap-3">
            <Activity className="h-5 w-5 text-cyan-200" />
            <div>
              <div className="text-xs uppercase tracking-[0.35em] text-white/50">Live admin insight</div>
              <h2 className="panel-title mt-2 text-3xl font-semibold text-white">Dataset selector + visual insights</h2>
              <p className="mt-2 text-sm text-white/56">
                Insights now separate active uploads by user, while hidden datasets remain accessible to admin for review and deletion.
              </p>
            </div>
          </div>

          <div className="mb-5 grid gap-4 md:grid-cols-3">
            {[
              { label: "Users with uploads", value: String(visibleActivity.length) },
              { label: "Total uploaded datasets", value: String(visibleDatasets.length) },
              { label: "Total students processed", value: String(totalStudentsProcessed) },
            ].map((item) => (
              <div key={item.label} className="rounded-[22px] border border-white/8 bg-white/[0.03] p-5">
                <div className="text-xs uppercase tracking-[0.22em] text-white/40">{item.label}</div>
                <div className="mt-3 text-3xl font-semibold text-white">{item.value}</div>
              </div>
            ))}
          </div>

          <AdminDatasetInsight
            datasets={visibleDatasets}
            hiddenDatasets={hiddenDatasets}
            activity={visibleActivity}
            users={users}
            activeUserCount={users.length}
            hiddenDatasetCount={orphanedDatasetCount}
          />
        </section>
      </div>
    </main>
  );
}
