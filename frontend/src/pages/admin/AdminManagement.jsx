import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import reportMarkerIcon from "../../components/reportMarker";
import "leaflet/dist/leaflet.css";
import { getPriorityList } from "../../services/issues";

const formatDate = (date) =>
  date ? new Date(date).toLocaleString() : "Date unavailable";

const DAMAGE_TYPE_LABELS = {
  waterlogging: "Water logging",
  zebra_crossing: "Zebra crossing",
  traffic_sign: "Traffic sign",
};

const getDamageTypeLabel = (issue) =>
  DAMAGE_TYPE_LABELS[issue.otherType] ||
  DAMAGE_TYPE_LABELS[issue.damageType] ||
  issue.damageType;

function IssueLocationMap({ location }) {
  if (!Number.isFinite(location?.lat) || !Number.isFinite(location?.lng)) {
    return (
      <p className="mt-4 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        Map location unavailable.
      </p>
    );
  }

  const position = [location.lat, location.lng];

  return (
    <MapContainer
      center={position}
      className="mt-4 h-56 w-full rounded-xl"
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

export default function AdminManagement() {
  const [issues, setIssues] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    getPriorityList()
      .then((items) => {
        if (isMounted) setIssues(items);
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load reports.");
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const loadIssues = async () => {
    setError("");
    setIsLoading(true);

    try {
      setIssues(await getPriorityList());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load reports.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-indigo-700">ADMIN REVIEW</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Reported road damage
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Review active reports ranked by priority.
          </p>
        </div>
        <button
          className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          disabled={isLoading}
          onClick={loadIssues}
          type="button"
        >
          {isLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {error}
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading reports...</p>
      ) : issues.length > 0 ? (
        <section aria-label="Active road damage reports" className="grid gap-4">
          {issues.map((issue) => (
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" key={issue._id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold capitalize text-slate-900">
                      {getDamageTypeLabel(issue)}
                    </h2>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800">
                      Priority {issue.priorityScore}
                    </span>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                      {issue.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-700">
                    {issue.locationName || "Location not provided"}
                  </p>
                </div>
                <p className="text-xs text-slate-500">Reported {formatDate(issue.createdAt)}</p>
              </div>

              {issue.description && (
                <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">{issue.description}</p>
              )}

              {issue.photo && (
                <img
                  alt={`Reported ${getDamageTypeLabel(issue)}`}
                  className="mt-4 max-h-64 rounded-xl object-cover"
                  src={issue.photo}
                />
              )}

              <div>
                <h3 className="mt-5 text-sm font-semibold text-slate-700">Pinned report location</h3>
                <IssueLocationMap location={issue.location} />
              </div>

              <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Coordinates</dt>
                  <dd className="mt-1 text-slate-700">
                    {issue.location
                      ? `${issue.location.lat.toFixed(5)}, ${issue.location.lng.toFixed(5)}`
                      : "Unavailable"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Road type</dt>
                  <dd className="mt-1 text-slate-700">{issue.roadType || "Local"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Reports</dt>
                  <dd className="mt-1 text-slate-700">{issue.reportCount}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Nearby features</dt>
                  <dd className="mt-1 text-slate-700">
                    {[
                      issue.nearBusRoute && "Bus route",
                      issue.nearSchoolOrHospital && "School or hospital",
                    ].filter(Boolean).join(", ") || "None selected"}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </section>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <h2 className="text-base font-semibold text-slate-800">No active reports</h2>
          <p className="mt-2 text-sm text-slate-500">New road damage reports will appear here.</p>
        </div>
      )}
    </div>
  );
}
