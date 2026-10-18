import DashboardIcon from "../../components/DashboardIcon";

const notifications = [
  { title: "Your report is being reviewed", detail: "Ring Road, Ward 4 · Pothole", time: "Today, 9:42 AM", icon: "clock", tone: "amber", unread: true },
  { title: "Repair work is underway", detail: "Lakeview Avenue, Ward 2 · Road crack", time: "Yesterday", icon: "pin", tone: "blue", unread: true },
  { title: "Road issue marked as resolved", detail: "Market Street, Ward 1 · Surface damage", time: "Oct 12, 2026", icon: "check", tone: "emerald", unread: false },
];

const iconTones = {
  amber: "bg-amber-50 text-amber-700",
  blue: "bg-blue-50 text-blue-700",
  emerald: "bg-emerald-50 text-emerald-700",
};

export default function Notifications() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-blue-700">STAY IN THE LOOP</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Notifications</h1>
          <p className="mt-2 text-sm text-slate-500">Updates about your reports and your neighborhood.</p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700">2 new updates</span>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-800">Recent activity</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {notifications.map((notification) => (
            <article className={`flex gap-4 px-5 py-5 sm:px-6 ${notification.unread ? "bg-blue-50/30" : ""}`} key={notification.title}>
              <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${iconTones[notification.tone]}`}>
                <DashboardIcon className="size-5" name={notification.icon} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{notification.title}</h3>
                  {notification.unread && <span className="size-2 rounded-full bg-blue-600" aria-label="Unread" />}
                </div>
                <p className="mt-1 text-sm text-slate-500">{notification.detail}</p>
                <p className="mt-2 text-xs text-slate-400">{notification.time}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <p className="text-center text-xs text-slate-400">Example notifications for preview purposes.</p>
    </div>
  );
}
