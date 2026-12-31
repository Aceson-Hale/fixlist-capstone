import DashboardSummary from "@/components/DashboardSummary";
import HealthStatus from "@/components/HealthStatus";
import RequireLogin from "@/components/RequireLogin";
import UpcomingJobs from "@/components/UpcomingJobs";

export default function DashboardPage() {
  return (
    <main>
      <h1>Dashboard</h1>
      <RequireLogin>
        <HealthStatus />
        <DashboardSummary />
        <UpcomingJobs />
      </RequireLogin>
    </main>
  );
}
