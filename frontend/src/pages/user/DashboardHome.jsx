import { useOutletContext } from "react-router-dom";
import { Link, useLocation } from "react-router-dom";
import DashboardIcon from "../../components/DashboardIcon";

const summaryCards = [
  { label: "Reports submitted", value: "12", change: "+2 this month", icon: "pin", color: "blue" },
  { label: "Under review", value: "04", change: "Being assessed", icon: "clock", color: "amber" },
  { label: "Resolved issues", value: "08", change: "Thank you for helping", icon: "check", color: "emerald" },
];

const recentReports = [
  { location: "Ring Road, Ward 4", type: "Pothole", date: "Today, 9:42 AM", status: "Under review", tone: "amber" },
  { location: "Lakeview Avenue, Ward 2", type: "Road crack", date: "Yesterday", status: "In progress", tone: "blue" },
  { location: "Market Street, Ward 1", type: "Surface damage", date: "Oct 12, 2026", status: "Resolved", tone: "emerald" },
];

const badgeClasses = {
  amber: "bg-amber-50 text-amber-700 ring-amber-600/20",
  blue: "bg-blue-50 text-blue-700 ring-blue-600/20",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
};

export default function DashboardHome() {
  const { user } = useOutletContext();
  const location = useLocation();
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || "there";

  return (
    <div className="space-y-7">
      {location.state?.notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800" role="status">
          {location.state.notice}
        </div>
      )}
      <section className="relative isolate overflow-hidden rounded-3xl bg-blue-800 px-6 py-8 text-white shadow-lg shadow-blue-950/10 sm:px-9 sm:py-10">
        <div className="absolute -right-12 -top-24 -z-10 size-72 rounded-full border border-white/10 bg-white/5" />
        <div className="absolute -right-2 -top-14 -z-10 size-52 rounded-full border border-white/10" />
        <p className="text-xs font-bold tracking-[0.18em] text-blue-200">YOUR COMMUNITY, YOUR VOICE</p>
        <h1 className="mt-3 max-w-xl text-3xl font-bold tracking-tight sm:text-4xl">
          Good morning, {firstName}
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100 sm:text-base">
          Thank you for helping make your neighborhood safer. Report a road issue and keep track of the repairs that matter.
        </p>
        <Link className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-black px-4 text-sm font-bold text-blue-900 shadow-sm transition hover:bg-blue-50 dark:hover:bg-blue-950 dark:hover:text-blue-100" to="/report">
          Report road damage <DashboardIcon className="size-4" name="arrow" />
        </Link>
      </section>

      <section aria-label="Report summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {summaryCards.map((card) => (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.02]" key={card.label}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">{card.value}</p>
              </div>
              <span className={`grid size-11 place-items-center rounded-xl ${card.color === "blue" ? "bg-blue-50 text-blue-700" : card.color === "amber" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                <DashboardIcon className="size-5" name={card.icon} />
              </span>
            </div>
            <p className="mt-4 text-xs font-medium text-slate-400">{card.change}</p>
          </article>
        ))}
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.02]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Recent reports</h2>
            <p className="mt-1 text-sm text-slate-500">A quick look at community road updates.</p>
          </div>
          <Link className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900 dark:hover:text-blue-300" to="/report">
            New report <DashboardIcon className="size-4" name="arrow" />
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {recentReports.map((report) => (
            <article className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6" key={report.location}>
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600">
                  <DashboardIcon className="size-5" name="pin" />
                </span>
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-semibold text-slate-800">{report.location}</h3>
                  <p className="mt-1 text-xs text-slate-500">{report.type} <span className="px-1 text-slate-300">·</span> {report.date}</p>
                </div>
              </div>
              <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${badgeClasses[report.tone]}`}>{report.status}</span>
            </article>
          ))}
        </div>
      </section>
      <p className="text-center text-xs text-slate-400">Sample dashboard data for preview purposes.</p>
    </div>
  );
}
