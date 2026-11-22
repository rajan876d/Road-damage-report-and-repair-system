import { useEffect, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import reportMarkerIcon from "../../components/reportMarker";
import PhotoPreviewModal from "../../components/PhotoPreviewModal";
import "leaflet/dist/leaflet.css";
import { getPriorityList, updateIssueStatus, uploadRoadPhoto } from "../../services/issues";
import {
  getPriorityBadgeClasses,
  getPriorityLabel,
} from "../../utils/priority";

const formatDate = (date) =>
  date ? new Date(date).toLocaleString() : "Date unavailable";

const getDaysSince = (date) => {
  const fixedAt = new Date(date);
  if (!date || !Number.isFinite(fixedAt.getTime())) return null;
  return Math.max(0, Math.floor((Date.now() - fixedAt.getTime()) / 86400000));
};

const DAMAGE_TYPE_LABELS = {
  pothole: "Pothole",
  crack: "Cracks",
  broken_edge: "Broken edge",
  waterlogging: "Water logging",
  other: "Other",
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

function ReportLocationsMap({ reports }) {
  const mappedReports = reports.filter(
    (issue) =>
      Number.isFinite(issue.location?.lat) &&
      Number.isFinite(issue.location?.lng),
  );

  if (!mappedReports.length) {
    return (
      <p className="rounded-xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
        No report locations are available in this view.
      </p>
    );
  }

  return (
    <MapContainer
      center={[27.7172, 85.324]}
      className="h-72 w-full rounded-xl"
      scrollWheelZoom={false}
      zoom={12}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {mappedReports.map((issue) => (
        <Marker
          icon={reportMarkerIcon}
          key={issue._id}
          position={[issue.location.lat, issue.location.lng]}
        >
          <Popup>
            <div className="text-xs">
              <p className="font-bold text-slate-900">{getDamageTypeLabel(issue)}</p>
              <p className="mt-1 text-slate-700">
                {issue.locationName || "Location not provided"}
              </p>
              <p className="mt-1 text-slate-600">
                {issue.status} · {issue.reportCount ?? 1} report{(issue.reportCount ?? 1) === 1 ? "" : "s"}
              </p>
            </div>
          </Popup>
        </Marker>
      ))}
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
  const [completionPhotos, setCompletionPhotos] = useState({});
  const [repairNotes, setRepairNotes] = useState({});
  const [previewPhoto, setPreviewPhoto] = useState(null);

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
    ...issues.map((issue) => issue.score ?? 0),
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
      let completionPhotoUrl = "";
      if (status === "Fixed" && !completionPhotos[issueId]) {
        setError("Upload a finished road photo before marking this report done.");
        return;
      }
      if (status === "Fixed") {
        const upload = await uploadRoadPhoto(completionPhotos[issueId]);
        completionPhotoUrl = upload.photo;
      }
      await updateIssueStatus(
        issueId,
        status,
        reason,
        completionPhotoUrl,
        repairNotes[issueId] ?? "",
      );
      if (status === "Invalid") {
        setIssues((current) => current.filter((issue) => issue._id !== issueId));
        setRejectingIssue(null);
        setRejectionReason("");
        setNotice("Report rejected as invalid.");
      } else if (status === "Fixed") {
        setIssues((current) => current.filter((issue) => issue._id !== issueId));
        setCompletionPhotos((current) => {
          const next = { ...current };
          delete next[issueId];
          return next;
        });
        setRepairNotes((current) => {
          const next = { ...current };
          delete next[issueId];
          return next;
        });
        setNotice("Report marked as done.");
      } else {
        setIssues((current) =>
          current.map((issue) =>
            issue._id === issueId ? { ...issue, status } : issue,
          ),
        );
        setNotice(
          status === "In progress"
            ? "Report marked as in progress."
            : "Report accepted. Its status remains pending until work begins.",
        );
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update report.");
    } finally {
      setUpdatingIssue(null);
    }
  };

  return (
    <div className="admin-review-theme space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-indigo-700">ADMIN REVIEW</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Review reports
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Active road damage, ordered by priority to guide repair decisions.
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
        <section aria-label="Report overview" className="grid grid-cols-3 gap-3">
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
            <p className="mt-2 text-3xl font-bold tracking-tight text-indigo-950">
              {getPriorityLabel(topScore)}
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
              <p className="mt-1 text-xs text-slate-500">Highest-priority reports are listed first.</p>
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
            <>
              <section aria-label="Report locations" className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-800">Report locations</h2>
                  <p className="text-xs text-slate-500">
                    Showing {filteredIssues.length} report{filteredIssues.length === 1 ? "" : "s"} in this view
                  </p>
                </div>
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                  <ReportLocationsMap reports={filteredIssues} />
                </div>
              </section>
              <section aria-label="Active road damage reports" className="grid gap-3">
              {filteredIssues.map((issue) => {
                const score = issue.score ?? 0;
                const mapExpanded = expandedMaps.has(issue._id);
                const previousFixDays = getDaysSince(issue.previousIssue?.fixedAt);

                return (
                  <article
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                    key={issue._id}
                  >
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
                          <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-slate-500">
                            <span
                              aria-label={`Priority: ${getPriorityLabel(score)}`}
                              className={`rounded-full px-2 py-1 font-medium ${getPriorityBadgeClasses(score)}`}
                            >
                              Priority: {getPriorityLabel(score)}
                            </span>
                            <span>Reported {formatDate(issue.createdAt)}</span>
                          </div>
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

                        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_minmax(150px,1fr)] gap-3 border-t border-slate-100 pt-3">
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                              <p className="text-[11px] font-medium text-slate-500">Reports</p>
                              <p className="mt-0.5 font-semibold text-slate-800">{issue.reportCount ?? 1}</p>
                            </div>
                            <div>
                              <p className="text-[11px] font-medium text-slate-500">Road type</p>
                              <p className="mt-0.5 font-semibold text-slate-800">{issue.roadType || "Local"}</p>
                            </div>
                            <div>
                              <p className="text-[11px] font-medium text-slate-500">Damage size</p>
                              <p className="mt-0.5 font-semibold capitalize text-slate-800">{issue.damageSeverity || "Medium"}</p>
                            </div>
                            <div className="col-span-2">
                              <p className="text-[11px] font-medium text-slate-500">Nearby</p>
                              <p className="mt-0.5 font-semibold text-slate-800">
                                {[
                                  issue.nearBusRoute && "Bus route",
                                  issue.nearSchoolOrHospital && "School / hospital",
                                ].filter(Boolean).join(", ") || "No nearby features"}
                              </p>
                            </div>
                          </div>
                          <div className="min-w-0">
                            {issue.photo ? (
                              <button
                                aria-label="Preview report photo"
                                className="block w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-900"
                                onClick={() =>
                                  setPreviewPhoto({
                                    src: issue.photo,
                                    alt: "Original road damage report",
                                    title: "Report photo",
                                  })
                                }
                                type="button"
                              >
                                <img
                                  alt="Reported road damage"
                                  className="h-36 w-full object-cover"
                                  src={issue.photo}
                                />
                              </button>
                            ) : (
                              <div className="grid h-36 place-items-center rounded-xl border border-dashed border-slate-700 bg-slate-900 px-3 text-center text-xs text-slate-500">
                                No report image
                              </div>
                            )}
                            <p className="mt-1 truncate text-[10px] text-slate-400">
                              {Number.isFinite(issue.location?.lat) && Number.isFinite(issue.location?.lng)
                                ? `${issue.location.lat.toFixed(4)}, ${issue.location.lng.toFixed(4)}`
                                : "Coordinates unavailable"}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
                          <button
                            aria-expanded={mapExpanded}
                            className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800"
                            onClick={() => toggleMap(issue._id)}
                            type="button"
                          >
                            {mapExpanded ? "Hide map" : "View map"}
                          </button>
                        </div>

                        {(issue.status === "Pending" || issue.status === "In progress") && (
                          <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                            {issue.status === "Pending" && rejectingIssue === issue._id ? (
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
                            ) : issue.status === "Pending" ? (
                              <>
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
                              <button
                                className="min-h-9 rounded-lg bg-indigo-700 px-3 text-xs font-semibold text-white transition hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60"
                                disabled={updatingIssue === issue._id}
                                onClick={() => reviewIssue(issue._id, "In progress")}
                                type="button"
                              >
                                {updatingIssue === issue._id ? "Updating..." : "Start work"}
                              </button>
                              </>
                            ) : (
                              <div className="grid w-full gap-3">
                                <label className="text-xs font-semibold text-slate-700">
                                  Repair note
                                  <span className="ml-1 font-normal text-slate-500">(optional)</span>
                                  <textarea
                                    className="mt-1 min-h-16 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal text-slate-700 outline-none transition focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100"
                                    maxLength={1000}
                                    onChange={(event) =>
                                      setRepairNotes((current) => ({
                                        ...current,
                                        [issue._id]: event.target.value,
                                      }))
                                    }
                                    placeholder="Describe the repair work completed"
                                    value={repairNotes[issue._id] ?? ""}
                                  />
                                </label>
                                <div className="flex w-full flex-wrap items-end justify-end gap-3">
                                <label className="min-w-60 flex-1 text-xs font-semibold text-slate-700">
                                  Finished road photo
                                  <span className="ml-1 font-normal text-slate-500">(required)</span>
                                  <input
                                    accept="image/jpeg,image/png,image/webp"
                                    className="mt-1 block w-full cursor-pointer rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50 file:mr-3 file:cursor-pointer file:border-0 file:border-r file:border-slate-200 file:bg-slate-50 file:px-3 file:py-1.5 file:font-semibold file:text-indigo-700 file:transition file:duration-150 hover:file:bg-indigo-100"
                                    onChange={(event) =>
                                      setCompletionPhotos((current) => ({
                                        ...current,
                                        [issue._id]: event.target.files?.[0] ?? null,
                                      }))
                                    }
                                    type="file"
                                  />
                                  {completionPhotos[issue._id] && (
                                    <span className="mt-1 block font-normal text-slate-500">
                                      Selected: {completionPhotos[issue._id].name}
                                    </span>
                                  )}
                                </label>
                                <button
                                  className="min-h-9 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
                                  disabled={updatingIssue === issue._id || !completionPhotos[issue._id]}
                                  onClick={() => reviewIssue(issue._id, "Fixed")}
                                  type="button"
                                >
                                  {updatingIssue === issue._id ? "Updating..." : "Mark done"}
                                </button>
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {mapExpanded && (
                          <div className="mt-3 border-t border-slate-100 pt-1">
                            <h4 className="mt-3 text-xs font-semibold text-slate-700">Pinned report location</h4>
                            <IssueLocationMap location={issue.location} />
                          </div>
                        )}
                    </div>
                  </article>
                );
              })}
              </section>
            </>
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
      <PhotoPreviewModal photo={previewPhoto} onClose={() => setPreviewPhoto(null)} />
    </div>
  );
}
