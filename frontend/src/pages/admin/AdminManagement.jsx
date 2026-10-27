import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import reportMarkerIcon from "../../components/reportMarker";
import "leaflet/dist/leaflet.css";
import { getPriorityList, updateIssueStatus } from "../../services/issues";

const formatDate = (date) =>
  date ? new Date(date).toLocaleString() : "Date unavailable";

const getDaysSince = (date) => {
  const fixedAt = new Date(date);
  if (!date || !Number.isFinite(fixedAt.getTime())) return null;
  return Math.max(0, Math.floor((Date.now() - fixedAt.getTime()) / 86400000));
};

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
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [expandedMaps, setExpandedMaps] = useState(() => new Set());
  const [updatingIssue, setUpdatingIssue] = useState(null);
  const [rejectingIssue, setRejectingIssue] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");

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

  const filteredIssues =
    statusFilter === "All"
      ? issues
      : issues.filter((issue) => issue.status === statusFilter);
  const pendingCount = issues.filter((issue) => issue.status === "Pending").length;
  const topScore = Math.max(
    0,
    ...issues.map((issue) => issue.score ?? issue.priorityScore ?? 0),
  );

  const toggleMap = (issueId) => {
    setExpandedMaps((current) => {
      const next = new Set(current);
      if (next.has(issueId)) next.delete(issueId);
      else next.add(issueId);
      return next;
    });
  };

  const reviewIssue = async (issueId, status, reason = "") => {
    setError("");
    setNotice("");
    setUpdatingIssue(issueId);

    try {
      await updateIssueStatus(issueId, status, reason);
      if (status === "Invalid") {
        setIssues((current) => current.filter((issue) => issue._id !== issueId));
        setRejectingIssue(null);
        setRejectionReason("");
        setNotice("Report rejected as invalid.");
      } else {
        setNotice("Report accepted. Its status remains Pending until work begins.");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update report.");
    } finally {
      setUpdatingIssue(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-indigo-700">ADMIN REVIEW</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Review reports
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Active road damage, ranked by the score that helps guide repair decisions.
          </p>
        </div>
        <button
          className="min-h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800 disabled:cursor-wait disabled:opacity-60"
          disabled={isLoading}
          onClick={loadIssues}
          type="button"
        >
          {isLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {!isLoading && !error && (
        <section aria-label="Report overview" className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active reports</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{issues.length}</p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">Awaiting review</p>
            <p className="mt-2 text-3xl font-bold tracking-tight text-amber-950">{pendingCount}</p>
          </div>
          <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-800">Highest priority</p>
            <p className="mt-2 flex items-baseline gap-1 text-3xl font-bold tracking-tight text-indigo-950">
              {topScore}<span className="text-sm font-semibold text-indigo-700">/100</span>
            </p>
          </div>
        </section>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
          {notice}
        </div>
      )}

      {isLoading ? (
        <div aria-live="polite" className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center text-sm font-medium text-slate-500">
          Loading reports...
        </div>
      ) : issues.length > 0 ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-800">Priority queue</h2>
              <p className="mt-1 text-xs text-slate-500">Higher scores are listed first.</p>
            </div>
            <div aria-label="Filter reports by status" className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="group">
              {["All", "Pending", "In progress"].map((status) => (
                <button
                  aria-pressed={statusFilter === status}
                  className={`min-h-9 rounded-lg px-3 text-xs font-semibold transition ${statusFilter === status ? "bg-indigo-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  type="button"
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredIssues.length > 0 ? (
            <section aria-label="Active road damage reports" className="grid gap-3">
              {filteredIssues.map((issue, index) => {
                const score = issue.score ?? issue.priorityScore ?? 0;
                const scoreWidth = Math.max(0, Math.min(100, score));
                const mapExpanded = expandedMaps.has(issue._id);
                const previousFixDays = getDaysSince(issue.previousIssue?.fixedAt);

                return (
                  <article
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                    key={issue._id}
                  >
                    <div className="grid sm:grid-cols-[112px_minmax(0,1fr)]">
                      <div className="flex items-center gap-4 bg-gradient-to-br from-indigo-800 to-indigo-600 px-5 py-4 text-white sm:flex-col sm:justify-center sm:gap-1 sm:px-3 sm:py-6">
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-100">
                          Priority
                        </p>
                        <p className="text-3xl font-extrabold leading-none tracking-tight">
                          {score}<span className="ml-1 text-sm font-semibold text-indigo-200">/100</span>
                        </p>
                        <div aria-label={`Priority score ${score} out of 100`} className="h-1.5 flex-1 overflow-hidden rounded-full bg-indigo-950/40 sm:mt-2 sm:w-full sm:flex-none">
                          <div className="h-full rounded-full bg-white" style={{ width: `${scoreWidth}%` }} />
                        </div>
                        <span className="text-[10px] font-medium text-indigo-100">Rank #{index + 1}</span>
                      </div>

                      <div className="min-w-0 p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-bold capitalize text-slate-900">
                                {getDamageTypeLabel(issue)}
                              </h3>
                              <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${issue.status === "Pending" ? "bg-amber-100 text-amber-900" : "bg-sky-100 text-sky-900"}`}>
                                {issue.status}
                              </span>
                              {issue.reappeared && (
                                <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[11px] font-semibold text-violet-900">
                                  Reappeared · {issue.reappearCount ?? 0}
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 truncate text-sm font-medium text-slate-700">
                              {issue.locationName || "Location not provided"}
                            </p>
                          </div>
                          <p className="text-xs text-slate-500">Reported {formatDate(issue.createdAt)}</p>
                        </div>

                        {issue.reappeared && (
                          <p className="mt-3 rounded-xl border border-violet-100 bg-violet-50 px-3 py-2 text-xs text-violet-900">
                            Previous fix: {formatDate(issue.previousIssue?.fixedAt)}
                            {previousFixDays !== null &&
                              ` · ${previousFixDays} ${previousFixDays === 1 ? "day" : "days"} since fix`}
                          </p>
                        )}

                        {issue.description && (
                          <p className="mt-3 line-clamp-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                            {issue.description}
                          </p>
                        )}

                        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">Reports</p>
                            <p className="mt-0.5 font-semibold text-slate-800">{issue.reportCount ?? 1}</p>
                          </div>
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">Road</p>
                            <p className="mt-0.5 font-semibold text-slate-800">{issue.roadType || "Local"}</p>
                          </div>
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">Nearby</p>
                            <p className="mt-0.5 font-semibold text-slate-800">
                              {[
                                issue.nearBusRoute && "Bus route",
                                issue.nearSchoolOrHospital && "School / hospital",
                              ].filter(Boolean).join(", ") || "No nearby features"}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] font-medium text-slate-500">Coordinates</p>
                            <p className="mt-0.5 font-semibold text-slate-800">
                              {Number.isFinite(issue.location?.lat) && Number.isFinite(issue.location?.lng)
                                ? `${issue.location.lat.toFixed(4)}, ${issue.location.lng.toFixed(4)}`
                                : "Unavailable"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                          {issue.photo ? (
                            <a
                              className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                              href={issue.photo}
                              rel="noreferrer"
                              target="_blank"
                            >
                              <img
                                alt=""
                                className="size-9 rounded-lg object-cover ring-1 ring-slate-200"
                                src={issue.photo}
                              />
                              View report photo
                            </a>
                          ) : <span />}
                          <button
                            aria-expanded={mapExpanded}
                            className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800"
                            onClick={() => toggleMap(issue._id)}
                            type="button"
                          >
                            {mapExpanded ? "Hide map" : "View map"}
                          </button>
                        </div>

                        {issue.status === "Pending" && (
                          <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                            {rejectingIssue === issue._id ? (
                              <div className="w-full space-y-2">
                                <label className="block text-xs font-semibold text-slate-700" htmlFor={`rejection-reason-${issue._id}`}>
                                  Rejection reason <span className="font-normal text-slate-500">(optional)</span>
                                </label>
                                <textarea
                                  className="min-h-20 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-rose-300 focus:ring-2 focus:ring-rose-100"
                                  id={`rejection-reason-${issue._id}`}
                                  maxLength={500}
                                  onChange={(event) => setRejectionReason(event.target.value)}
                                  placeholder="Briefly explain why this report is being rejected"
                                  value={rejectionReason}
                                />
                                <div className="flex justify-end gap-2">
                                  <button
                                    className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                                    disabled={updatingIssue === issue._id}
                                    onClick={() => {
                                      setRejectingIssue(null);
                                      setRejectionReason("");
                                    }}
                                    type="button"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    className="min-h-9 rounded-lg bg-rose-700 px-3 text-xs font-semibold text-white transition hover:bg-rose-800 disabled:cursor-wait disabled:opacity-60"
                                    disabled={updatingIssue === issue._id}
                                    onClick={() => reviewIssue(issue._id, "Invalid", rejectionReason)}
                                    type="button"
                                  >
                                    {updatingIssue === issue._id ? "Rejecting..." : "Confirm reject"}
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                className="min-h-9 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60"
                                disabled={updatingIssue === issue._id}
                                onClick={() => {
                                  setRejectingIssue(issue._id);
                                  setRejectionReason("");
                                }}
                                type="button"
                              >
                                Reject
                              </button>
                            )}
                            <button
                              className="min-h-9 rounded-lg bg-indigo-700 px-3 text-xs font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
                              disabled={updatingIssue === issue._id}
                              onClick={() => reviewIssue(issue._id, "Pending")}
                              type="button"
                            >
                              {updatingIssue === issue._id ? "Updating..." : "Accept"}
                            </button>
                          </div>
                        )}

                        {mapExpanded && (
                          <div className="mt-3 border-t border-slate-100 pt-1">
                            <h4 className="mt-3 text-xs font-semibold text-slate-700">Pinned report location</h4>
                            <IssueLocationMap location={issue.location} />
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
              <h2 className="text-base font-semibold text-slate-800">No {statusFilter.toLowerCase()} reports</h2>
              <p className="mt-2 text-sm text-slate-500">Choose another filter to see more of the priority queue.</p>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <h2 className="text-base font-semibold text-slate-800">No active reports</h2>
          <p className="mt-2 text-sm text-slate-500">New road damage reports will appear here.</p>
        </div>
      )}
    </div>
  );
}
