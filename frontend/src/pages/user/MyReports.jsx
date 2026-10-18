import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import reportMarkerIcon from "../../components/reportMarker";
import DashboardIcon from "../../components/DashboardIcon";
import { getMyReports } from "../../services/issues";

const damageTypeLabels = {
  waterlogging: "Water logging",
  zebra_crossing: "Zebra crossing",
  traffic_sign: "Traffic sign",
  footpath: "Footpath",
  divider: "Divider",
};

const statusClasses = {
  Pending: "bg-amber-50 text-amber-800",
  "In progress": "bg-blue-50 text-blue-800",
  Fixed: "bg-emerald-50 text-emerald-800",
};

const formatDate = (date) =>
  date ? new Date(date).toLocaleString() : "Date unavailable";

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
      className="mt-4 h-52 w-full rounded-xl"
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
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-blue-700">YOUR ACTIVITY</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Reports
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            View the reports you submitted and their latest status.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white transition hover:bg-blue-800"
          to="/report"
        >
          <DashboardIcon className="size-4" name="pin" />
          New report
        </Link>
      </header>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {error}
        </div>
      )}

      {isLoading ? (
        <p className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">
          Loading your reports...
        </p>
      ) : reports.length ? (
        <section aria-label="Your submitted reports" className="space-y-4">
          {reports.map((report) => (
            <article
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              key={report._id}
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                    <DashboardIcon className="size-5" name="pin" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="break-words text-base font-bold text-slate-900">
                      {report.locationName || "Location not provided"}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">{getReportType(report)}</p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    statusClasses[report.status] || "bg-slate-100 text-slate-700"
                  }`}
                >
                  {report.status}
                </span>
              </div>

              <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.85fr)]">
                <div className="space-y-5">
                  {report.description ? (
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                        Description
                      </h3>
                      <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                        {report.description}
                      </p>
                    </div>
                  ) : null}

                  {report.photo ? (
                    <img
                      alt={`Photo for ${getReportType(report)} report`}
                      className="max-h-64 w-full rounded-xl object-cover"
                      src={report.photo}
                    />
                  ) : null}

                  <dl className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">Submitted</dt>
                      <dd className="mt-1 text-sm text-slate-800">{formatDate(report.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">Last updated</dt>
                      <dd className="mt-1 text-sm text-slate-800">{formatDate(report.updatedAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">Road type</dt>
                      <dd className="mt-1 text-sm text-slate-800">{report.roadType || "Local"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">Community reports</dt>
                      <dd className="mt-1 text-sm text-slate-800">{report.reportCount ?? 1}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">Priority score</dt>
                      <dd className="mt-1 text-sm text-slate-800">{report.priorityScore ?? "—"}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-semibold text-slate-500">Coordinates</dt>
                      <dd className="mt-1 break-all text-sm text-slate-800">
                        {Number.isFinite(report.location?.lat) && Number.isFinite(report.location?.lng)
                          ? `${report.location.lat.toFixed(5)}, ${report.location.lng.toFixed(5)}`
                          : "Unavailable"}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-semibold text-slate-500">Nearby features</dt>
                      <dd className="mt-1 text-sm text-slate-800">
                        {[
                          report.nearBusRoute && "Bus route",
                          report.nearSchoolOrHospital && "School or hospital",
                        ].filter(Boolean).join(", ") || "None selected"}
                      </dd>
                    </div>
                  </dl>

                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
                    Your latest update is shown by the report status. Admin replies are not available yet.
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-slate-700">Reported location</h3>
                  <ReportMap location={report.location} />
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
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
