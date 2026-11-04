import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import reportMarkerIcon from "../../components/reportMarker";
import DashboardIcon from "../../components/DashboardIcon";
import { getMyReports } from "../../services/issues";

const damageTypeLabels = {
  pothole: "Pothole",
  crack: "Road damage",
  waterlogging: "Water logging",
  other: "Other",
  zebra_crossing: "Zebra crossing",
  traffic_sign: "Traffic sign",
  footpath: "Footpath",
  divider: "Divider",
};

const statusClasses = {
  Pending: "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  "In progress": "bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  Fixed: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";

  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? "Date unavailable"
    : parsedDate.toLocaleString();
};

const getReportType = (report) =>
  damageTypeLabels[report.otherType] ||
  damageTypeLabels[report.damageType] ||
  report.damageType;

function ReportMap({ location }) {
  if (!Number.isFinite(location?.lat) || !Number.isFinite(location?.lng)) {
    return (
      <p className="mt-4 rounded-xl bg-slate-50 px-4 py-7 text-center text-sm text-slate-500">
        Map location unavailable.
      </p>
    );
  }

  const position = [location.lat, location.lng];

  return (
    <MapContainer
      center={position}
      className="mt-3 h-40 w-full rounded-lg sm:h-44"
      scrollWheelZoom={false}
      zoom={16}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Marker icon={reportMarkerIcon} position={position} />
    </MapContainer>
  );
}

export default function MyReports() {
  const location = useLocation();
  const [reports, setReports] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    getMyReports()
      .then((items) => {
        if (isMounted) setReports(items);
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load your reports.",
          );
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-wide text-blue-700 dark:text-blue-300">Your activity</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            My Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View the reports you submitted and their latest status.
          </p>
        </div>
        <Link
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition hover:bg-blue-800"
          to="/report"
        >
          <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" d="M12 5v14m-7-7h14" />
          </svg>
          New report
        </Link>
      </header>

      {location.state?.notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800" role="status">
          {location.state.notice}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-200" role="alert">
          {error}
        </div>
      )}

      {isLoading ? (
        <p className="rounded-xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          Loading your reports...
        </p>
      ) : reports.length ? (
        <section aria-label="Your submitted reports" className="space-y-3">
          {reports.map((report) => (
            <article
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
              key={report._id}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                    <DashboardIcon className="size-5" name="pin" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="break-words text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {report.locationName || "Location not provided"}
                    </h2>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Damage type <span className="ml-1 font-medium text-slate-700 dark:text-slate-300">{getReportType(report)}</span>
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    statusClasses[report.status] || "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {report.status || "Status unavailable"}
                </span>
              </div>

              <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(230px,0.8fr)]">
                <div className="min-w-0 space-y-4">
                  <dl className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 px-3 py-3 dark:bg-slate-800/70">
                    <div>
                      <dt className="text-[10px] text-slate-500">Road type</dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">{report.roadType || "Local"}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-500">Priority score</dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">{report.priorityScore ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-500">Community reports</dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">{report.reportCount ?? 1}</dd>
                    </div>
                  </dl>

                  {report.description ? (
                    <div className="space-y-1">
                      <h3 className="text-[11px] font-semibold text-slate-500">Description</h3>
                      <p className="whitespace-pre-wrap text-xs leading-5 text-slate-700 dark:text-slate-300">
                        {report.description}
                      </p>
                    </div>
                  ) : null}

                  {report.status === "Invalid" && report.rejectionReason && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 dark:border-rose-900 dark:bg-rose-950/40">
                      <h3 className="text-[11px] font-semibold text-rose-800 dark:text-rose-200">
                        Rejection reason
                      </h3>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-rose-700 dark:text-rose-300">
                        {report.rejectionReason}
                      </p>
                    </div>
                  )}

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <div>
                      <dt className="text-[10px] text-slate-500">Submitted</dt>
                      <dd className="mt-1 text-[11px] text-slate-800 dark:text-slate-200">{formatDate(report.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-500">Last updated</dt>
                      <dd className="mt-1 text-[11px] text-slate-800 dark:text-slate-200">{formatDate(report.updatedAt)}</dd>
                    </div>
                  </dl>

                  <div>
                    <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <DashboardIcon className="size-3.5" name="file" />
                      Uploaded evidence
                    </h3>
                    {report.photo ? (
                      <a
                        className="flex min-w-0 items-center gap-3 rounded-lg border border-slate-200 p-2 transition hover:border-blue-300 dark:border-slate-700 dark:hover:border-blue-700"
                        href={report.photo}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <img
                          alt={`Photo of ${getReportType(report)} road damage`}
                          className="size-16 shrink-0 rounded-md object-cover"
                          src={report.photo}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[11px] font-semibold text-slate-800 dark:text-slate-200">Road damage photo</span>
                          <span className="mt-1 block text-[10px] text-slate-500">Image uploaded with this report</span>
                          <span className="mt-1 block text-[10px] font-medium text-blue-700 dark:text-blue-300">View attachment ↗</span>
                        </span>
                      </a>
                    ) : (
                      <p className="rounded-lg border border-dashed border-slate-200 px-3 py-3 text-[11px] text-slate-500 dark:border-slate-700">
                        No image was attached to this report.
                      </p>
                    )}
                    {report.completionPhoto && (
                      <a
                        className="mt-2 flex min-w-0 items-center gap-3 rounded-lg border border-emerald-200 p-2 transition hover:border-emerald-300 dark:border-emerald-900 dark:hover:border-emerald-700"
                        href={report.completionPhoto}
                        rel="noreferrer"
                        target="_blank"
                      >
                        <img
                          alt="Finished road"
                          className="size-16 shrink-0 rounded-md object-cover"
                          src={report.completionPhoto}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[11px] font-semibold text-slate-800 dark:text-slate-200">Finished road photo</span>
                          <span className="mt-1 block text-[10px] text-emerald-700 dark:text-emerald-300">Uploaded by the admin</span>
                          <span className="mt-1 block text-[10px] font-medium text-blue-700 dark:text-blue-300">View attachment ↗</span>
                        </span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="min-w-0">
                  <h3 className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <DashboardIcon className="size-3.5" name="pin" />
                    Reported location
                  </h3>
                  <ReportMap location={report.location} />
                  <div className="mt-2 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
                    <p className="text-[10px] text-slate-500">Coordinates</p>
                    <p className="mt-1 break-all text-[11px] text-slate-800 dark:text-slate-200">
                      {Number.isFinite(report.location?.lat) && Number.isFinite(report.location?.lng)
                        ? `${report.location.lat.toFixed(5)}, ${report.location.lng.toFixed(5)}`
                        : "Unavailable"}
                    </p>
                  </div>
                  <div className="mt-3">
                    <h3 className="text-[10px] font-semibold text-slate-500">Nearby features</h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {report.nearBusRoute && (
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          Bus route
                        </span>
                      )}
                      {report.nearSchoolOrHospital && (
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          School or hospital
                        </span>
                      )}
                      {!report.nearBusRoute && !report.nearSchoolOrHospital && (
                        <span className="text-[10px] text-slate-500">None selected</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40 sm:px-5">
                <p className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  <DashboardIcon className="size-3.5 text-blue-700 dark:text-blue-300" name="bell" />
                  Report updates
                </p>
                <p className="ml-[22px] mt-1 text-[10px] text-slate-500">
                  Your latest update is shown by the report status. Any rejection reason appears with the report details.
                </p>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-blue-50 text-blue-700">
            <DashboardIcon className="size-6" name="file" />
          </span>
          <h2 className="mt-4 text-base font-bold text-slate-900">No reports yet</h2>
          <p className="mt-2 text-sm text-slate-500">
            Reports you submit will appear here with their status and details.
          </p>
          <Link
            className="mt-5 inline-flex min-h-10 items-center rounded-xl bg-blue-700 px-4 text-sm font-bold text-white transition hover:bg-blue-800"
            to="/report"
          >
            Submit your first report
          </Link>
        </section>
      )}
    </div>
  );
}
