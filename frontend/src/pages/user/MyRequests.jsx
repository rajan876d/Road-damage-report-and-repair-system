import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import DashboardIcon from "../../components/DashboardIcon";
import reportMarkerIcon from "../../components/reportMarker";
import { deleteMyRequest, getMyRequests } from "../../services/requests";

const requestLabels = {
  zebra_crossing: "Zebra crossing",
  traffic_light: "Traffic light",
  divider: "Divider",
};

const statusClasses = {
  pending: "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  approved: "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  in_progress: "bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200",
  completed: "bg-violet-50 text-violet-800 dark:bg-violet-950 dark:text-violet-200",
  rejected: "bg-rose-50 text-rose-800 dark:bg-rose-950 dark:text-rose-200",
};

const statusLabels = {
  pending: "Pending",
  approved: "Approved",
  in_progress: "In progress",
  completed: "Completed",
  rejected: "Rejected",
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";
  const value = new Date(date);
  return Number.isNaN(value.getTime()) ? "Date unavailable" : value.toLocaleString();
};

function RequestLocationMap({ location }) {
  if (!Number.isFinite(location?.lat) || !Number.isFinite(location?.lng)) {
    return (
      <p className="mt-2 rounded-lg bg-slate-50 px-3 py-6 text-center text-sm text-slate-500 dark:bg-slate-800">
        Map location unavailable.
      </p>
    );
  }

  const position = [location.lat, location.lng];

  return (
    <MapContainer
      center={position}
      className="mt-2 h-40 w-full rounded-lg"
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

export default function MyRequests() {
  const location = useLocation();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [deletingRequestId, setDeletingRequestId] = useState(null);
  const [selectedRequestTab, setSelectedRequestTab] = useState("Pending");

  useEffect(() => {
    if (!location.state?.notice) return undefined;

    const timeout = window.setTimeout(() => {
      navigate(location.pathname, { replace: true, state: null });
    }, 1500);

    return () => window.clearTimeout(timeout);
  }, [location.key, location.pathname, location.state, navigate]);

  useEffect(() => {
    let isMounted = true;
    getMyRequests()
      .then((items) => isMounted && setRequests(items))
      .catch((requestError) => {
        if (isMounted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load your requests.");
        }
      })
      .finally(() => isMounted && setIsLoading(false));
    return () => {
      isMounted = false;
    };
  }, []);

  const handleDeleteRequest = async (request) => {
    if (!window.confirm("Delete this pending request? This cannot be undone.")) {
      return;
    }

    setError("");
    setDeletingRequestId(request._id);
    try {
      await deleteMyRequest(request._id);
      setRequests((current) =>
        current.filter((item) => item._id !== request._id),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to delete your request.",
      );
    } finally {
      setDeletingRequestId(null);
    }
  };

  const pendingRequests = requests.filter(
    (request) => ["pending", "rejected"].includes(request.status),
  );
  const inProgressRequests = requests.filter((request) =>
    ["approved", "in_progress"].includes(request.status),
  );
  const fixedRequests = requests.filter(
    (request) => request.status === "completed",
  );
  const visibleRequestsByTab = {
    Pending: pendingRequests,
    "In progress": inProgressRequests,
    Fixed: fixedRequests,
  };
  const visibleRequests = visibleRequestsByTab[selectedRequestTab];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="resident-page-eyebrow text-xs font-bold uppercase tracking-[0.14em]">My activity</p>
          <h1 className="mt-1 text-[30px] font-bold leading-tight tracking-tight text-slate-900 dark:text-slate-100">
            My requests
          </h1>
        </div>
        <Link
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
          to="/report"
        >
          <DashboardIcon className="size-4" name="pin" />
          New request
        </Link>
      </header>

      {location.state?.notice && (
        <div
          className="success-toast fixed bottom-4 right-4 z-[1200] max-w-sm rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 shadow-lg"
          role="status"
        >
          {location.state.notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {error}
        </div>
      )}

      {isLoading ? (
        <p className="rounded-xl border border-slate-200 px-5 py-10 text-center text-sm text-slate-500">
          Loading your requests...
        </p>
      ) : requests.length ? (
        <section aria-label="Your facility requests" className="space-y-4">
          <div
            aria-label="Filter requests by status"
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-900"
            role="group"
          >
            {[
              { label: "Pending", count: pendingRequests.length },
              { label: "In progress", count: inProgressRequests.length },
              { label: "Fixed", count: fixedRequests.length },
            ].map(({ label, count }) => (
              <button
                aria-pressed={selectedRequestTab === label}
                className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition ${
                  selectedRequestTab === label
                    ? "bg-blue-700 text-white"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
                key={label}
                onClick={() => setSelectedRequestTab(label)}
                type="button"
              >
                {label}
                <span className="ml-2 text-xs opacity-80">{count}</span>
              </button>
            ))}
          </div>
          {visibleRequests.length ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {visibleRequests.map((request) => (
            <article
              className="resident-report-card min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900"
              key={request._id}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {requestLabels[request.requestType] || request.requestType}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {request.locationName}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {request.status === "pending" && (
                    <button
                      className="min-h-8 rounded-md border border-rose-200 px-3 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                      disabled={deletingRequestId !== null}
                      onClick={() => handleDeleteRequest(request)}
                      type="button"
                    >
                      {deletingRequestId === request._id
                        ? "Deleting..."
                        : "Delete request"}
                    </button>
                  )}
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClasses[request.status] || "bg-slate-100 text-slate-600"}`}>
                    {statusLabels[request.status] || request.status}
                  </span>
                </div>
              </div>
              <section aria-label="Requested location" className="mt-3 min-w-0">
                <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Requested location
                </h3>
                <RequestLocationMap location={request.location} />
              </section>
              {request.description && (
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-300">
                  {request.description}
                </p>
              )}
              {request.adminNote && (
                <div className="mt-3 rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-700">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Admin note</p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{request.adminNote}</p>
                </div>
              )}
              {request.status === "completed" && (
                <div className="mt-3 space-y-3 rounded-lg border border-violet-200 bg-violet-50/60 p-3 dark:border-violet-900 dark:bg-violet-950/30">
                  {request.completionNote && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-700 dark:text-violet-300">Completion note</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{request.completionNote}</p>
                    </div>
                  )}
                  {request.completionImage && (
                    <img
                      alt={`Completed ${requestLabels[request.requestType] || "facility"} at ${request.locationName}`}
                      className="max-h-72 w-full rounded-lg object-cover"
                      loading="lazy"
                      src={request.completionImage}
                    />
                  )}
                  {request.completedAt && (
                    <p className="text-[11px] text-slate-500">Completed {formatDate(request.completedAt)}</p>
                  )}
                </div>
              )}
              <p className="mt-3 text-[11px] text-slate-500">Submitted {formatDate(request.createdAt)}</p>
            </article>
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              No {selectedRequestTab.toLowerCase()} requests.
            </p>
          )}
        </section>
      ) : (
        <section className="rounded-xl border border-dashed border-slate-300 px-5 py-12 text-center dark:border-slate-700">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">No requests yet</h2>
          <Link className="mt-4 inline-flex min-h-10 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white" to="/report">
            Submit a request
          </Link>
        </section>
      )}
    </div>
  );
}
