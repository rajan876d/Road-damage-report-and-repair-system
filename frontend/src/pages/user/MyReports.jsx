import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import reportMarkerIcon from "../../components/reportMarker";
import DashboardIcon from "../../components/DashboardIcon";
import PhotoPreviewModal from "../../components/PhotoPreviewModal";
import {
  deleteMyReport,
  getMyReports,
  submitIssueFeedback,
} from "../../services/issues";
import {
  getPriorityBadgeClasses,
  getPriorityLabel,
} from "../../utils/priority";

const damageTypeLabels = {
  pothole: "Pothole",
  crack: "Cracks",
  broken_edge: "Broken edge",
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
      className="relative z-0 mt-3 h-40 w-full rounded-lg sm:h-44"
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
  const [feedbackDrafts, setFeedbackDrafts] = useState({});
  const [feedbackErrors, setFeedbackErrors] = useState({});
  const [submittingFeedback, setSubmittingFeedback] = useState(null);
  const [deletingReportId, setDeletingReportId] = useState(null);
  const [editingFeedback, setEditingFeedback] = useState({});
  const [selectedReportTab, setSelectedReportTab] = useState("Pending");
  const [previewPhoto, setPreviewPhoto] = useState(null);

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

  const submitFeedback = async (event, report) => {
    event.preventDefault();
    const draft = feedbackDrafts[report._id] ?? { comment: "" };
    setFeedbackErrors((current) => ({ ...current, [report._id]: "" }));
    setSubmittingFeedback(report._id);

    try {
      const { feedback } = await submitIssueFeedback(
        report._id,
        draft.comment,
      );
      setReports((current) =>
        current.map((item) =>
          item._id === report._id ? { ...item, myFeedback: feedback } : item,
        ),
      );
      setEditingFeedback((current) => ({ ...current, [report._id]: false }));
    } catch (requestError) {
      setFeedbackErrors((current) => ({
        ...current,
        [report._id]:
          requestError instanceof Error
            ? requestError.message
            : "Unable to submit your review.",
      }));
    } finally {
      setSubmittingFeedback(null);
    }
  };

  const handleDeleteReport = async (report) => {
    if (
      !window.confirm(
        "Delete your pending report? Your contribution will be removed, but other people's reports for the same issue will remain.",
      )
    ) {
      return;
    }

    setError("");
    setDeletingReportId(report._id);
    try {
      await deleteMyReport(report._id);
      setReports((current) =>
        current.filter((item) => item._id !== report._id),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to delete your report.",
      );
    } finally {
      setDeletingReportId(null);
    }
  };

  const pendingReports = reports.filter((report) =>
    ["Pending", "In progress"].includes(report.status),
  );
  const fixedReports = reports.filter((report) => report.status === "Fixed");
  const otherReports = reports.filter(
    (report) => !["Pending", "In progress", "Fixed"].includes(report.status),
  );
  const reportGroups = selectedReportTab === "Pending"
    ? [
        { title: "Pending and in progress", reports: pendingReports },
        { title: "Other reports", reports: otherReports },
      ]
    : [{ title: "Fixed reports", reports: fixedReports }];

  return (
    <div className="resident-reports-theme mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="resident-page-eyebrow text-xs font-bold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-300">Your activity</p>
          <h1 className="mt-1 text-[30px] font-bold leading-tight tracking-tight text-slate-900 dark:text-slate-100">
            My Reports
          </h1>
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
        <section aria-label="Your submitted reports" className="space-y-6">
          <div
            aria-label="Filter reports by status"
            className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-700 dark:bg-slate-900"
            role="group"
          >
            {[
              { label: "Pending", count: pendingReports.length },
              { label: "Fixed", count: fixedReports.length },
            ].map(({ label, count }) => (
              <button
                aria-pressed={selectedReportTab === label}
                className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition ${
                  selectedReportTab === label
                    ? "bg-blue-700 text-white"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
                key={label}
                onClick={() => setSelectedReportTab(label)}
                type="button"
              >
                {label}
                <span className="ml-2 text-xs opacity-80">{count}</span>
              </button>
            ))}
          </div>
          {reportGroups.every((group) => group.reports.length === 0) ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              No {selectedReportTab.toLowerCase()} reports.
            </p>
          ) : reportGroups.map((group) => group.reports.length > 0 && (
            <div className="space-y-3" key={group.title}>
              <header className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {group.title}
                </h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {group.reports.length}
                </span>
              </header>
              <div className="space-y-3">
                {group.reports.map((report) => (
            <article
              className="resident-report-card overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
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
                <div className="flex items-center gap-2">
                  {report.status === "Pending" && (
                    <button
                      className="min-h-8 rounded-md border border-rose-200 px-3 text-[11px] font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-60 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                      disabled={deletingReportId !== null}
                      onClick={() => handleDeleteReport(report)}
                      type="button"
                    >
                      {deletingReportId === report._id
                        ? "Deleting..."
                        : "Delete report"}
                    </button>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                      statusClasses[report.status] || "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    {report.status || "Status unavailable"}
                  </span>
                </div>
              </div>

              <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(230px,0.8fr)]">
                <div className="min-w-0 space-y-4">
                  <dl className="grid grid-cols-2 gap-2 rounded-lg bg-slate-50 px-3 py-3 dark:bg-slate-800/70 sm:grid-cols-4">
                    <div>
                      <dt className="text-[10px] text-slate-500">Road type</dt>
                      <dd className="mt-1 text-sm font-medium text-slate-800 dark:text-slate-200">{report.roadType || "Local"}</dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-500">Damage size</dt>
                      <dd className="mt-1 text-sm font-medium capitalize text-slate-800 dark:text-slate-200">
                        {report.damageSeverity || "Medium"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] text-slate-500">Priority</dt>
                      <dd className="mt-1">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${getPriorityBadgeClasses(report.score ?? 0)}`}>
                          {getPriorityLabel(report.score ?? 0)}
                        </span>
                      </dd>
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

                  {report.status === "Fixed" && report.repairNote && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 dark:border-emerald-900 dark:bg-emerald-950/40">
                      <h3 className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                        Repair note from admin
                      </h3>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-emerald-800 dark:text-emerald-200">
                        {report.repairNote}
                      </p>
                    </div>
                  )}

                  {report.status === "Fixed" && (
                    <section
                      className="rounded-lg border border-slate-200 p-3 dark:border-slate-700"
                      id={`reply-${report._id}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                          Reply about the completed repair
                        </h3>
                        {report.myFeedback && !editingFeedback[report._id] && (
                          <button
                            className="inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 px-3 text-[11px] font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                            onClick={() => {
                              setFeedbackDrafts((current) => ({
                                ...current,
                                [report._id]: {
                                  comment: report.myFeedback.comment,
                                },
                              }));
                              setFeedbackErrors((current) => ({
                                ...current,
                                [report._id]: "",
                              }));
                              setEditingFeedback((current) => ({
                                ...current,
                                [report._id]: true,
                              }));
                            }}
                            type="button"
                          >
                            <svg aria-hidden="true" className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-5.5M16 4l4 4M15 5l4 4-8 8H7v-4l8-8Z" />
                            </svg>
                            Edit reply
                          </button>
                        )}
                      </div>
                      {report.myFeedback ? (
                        <div className="mt-2">
                          {editingFeedback[report._id] ? (
                            <form
                              className="space-y-3"
                              onSubmit={(event) => submitFeedback(event, report)}
                            >
                              <label className="block text-[10px] font-medium text-slate-500">
                                Reply
                                <textarea
                                  className="mt-1 min-h-20 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                  maxLength={1000}
                                  onChange={(event) =>
                                    setFeedbackDrafts((current) => ({
                                      ...current,
                                      [report._id]: {
                                        ...current[report._id],
                                        comment: event.target.value,
                                      },
                                    }))
                                  }
                                  required
                                  value={
                                    feedbackDrafts[report._id]?.comment ??
                                    report.myFeedback.comment
                                  }
                                />
                              </label>
                              {feedbackErrors[report._id] && (
                                <p className="text-xs text-rose-700 dark:text-rose-300" role="alert">
                                  {feedbackErrors[report._id]}
                                </p>
                              )}
                              <div className="flex gap-2">
                                <button
                                  className="min-h-9 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60"
                                  disabled={submittingFeedback === report._id}
                                  type="submit"
                                >
                                  {submittingFeedback === report._id
                                    ? "Saving..."
                                    : "Save changes"}
                                </button>
                                <button
                                  className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                                  disabled={submittingFeedback === report._id}
                                  onClick={() =>
                                    setEditingFeedback((current) => ({
                                      ...current,
                                      [report._id]: false,
                                    }))
                                  }
                                  type="button"
                                >
                                  Cancel
                                </button>
                              </div>
                            </form>
                          ) : (
                            <>
                              <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-700 dark:text-slate-300">
                                {report.myFeedback.comment}
                              </p>
                              <p className="mt-1 text-[10px] text-slate-500">
                                {report.myFeedback.updatedAt
                                  ? `Updated ${formatDate(report.myFeedback.updatedAt)}`
                                  : `Submitted ${formatDate(report.myFeedback.submittedAt)}`}
                              </p>
                            </>
                          )}
                        </div>
                      ) : (
                        <form
                          className="mt-2 space-y-3"
                          onSubmit={(event) => submitFeedback(event, report)}
                        >
                          <label className="block text-[10px] font-medium text-slate-500">
                            Reply
                            <textarea
                              className="mt-1 min-h-20 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              maxLength={1000}
                              onChange={(event) =>
                                setFeedbackDrafts((current) => ({
                                  ...current,
                                  [report._id]: {
                                    ...current[report._id],
                                    comment: event.target.value,
                                  },
                                }))
                              }
                              required
                              value={feedbackDrafts[report._id]?.comment ?? ""}
                            />
                          </label>
                          {feedbackErrors[report._id] && (
                            <p className="text-xs text-rose-700 dark:text-rose-300" role="alert">
                              {feedbackErrors[report._id]}
                            </p>
                          )}
                          <button
                            className="min-h-9 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60"
                            disabled={submittingFeedback === report._id}
                            type="submit"
                          >
                            {submittingFeedback === report._id
                              ? "Submitting..."
                              : "Submit reply"}
                          </button>
                        </form>
                      )}
                    </section>
                  )}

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

              <section className="resident-evidence-section border-t border-slate-100 px-4 py-4 sm:px-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 text-[12px] font-semibold text-slate-600 dark:text-slate-300">
                    <DashboardIcon className="size-4" name="file" />
                    Uploaded Evidence &amp; Verification
                  </h3>
                  <p className="hidden text-[10px] text-slate-500 sm:block">
                    2 high-resolution verification images
                  </p>
                </div>
                {report.photo || report.completionPhoto ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[
                      {
                        label: "Before repair",
                        date: report.createdAt,
                        photo: report.photo,
                        border: "border-slate-200 dark:border-slate-700",
                        accent: "text-rose-500",
                        alt: `Before repair: ${getReportType(report)} road damage`,
                      },
                      {
                        label: "After repair",
                        date: report.fixedAt,
                        photo: report.completionPhoto,
                        border: "border-emerald-200 dark:border-emerald-900",
                        accent: "text-emerald-500",
                        alt: "After repair: finished road",
                      },
                    ].map(({ label, date, photo, border, accent, alt }) => (
                      <div className={`resident-evidence-card min-w-0 rounded-lg border ${border} p-2`} key={label}>
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className={`text-[11px] font-semibold ${accent}`}>• {label}</p>
                          {date && (
                            <p className="text-[10px] text-slate-500">
                              {new Date(date).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                        {photo ? (
                          <button
                            aria-label={`Open ${label.toLowerCase()} image preview`}
                            className="block w-full text-left"
                            onClick={() =>
                              setPreviewPhoto({ title: label, alt, src: photo })
                            }
                            type="button"
                          >
                            <img
                              alt={alt}
                              className="h-44 w-full rounded-md object-cover"
                              src={photo}
                            />
                            <span className="mt-2 block text-[11px] font-medium text-blue-700 dark:text-blue-300">
                              View full image
                            </span>
                          </button>
                        ) : (
                          <p className="grid h-44 place-items-center rounded-md bg-slate-50 text-center text-[11px] text-slate-500 dark:bg-slate-800">
                            {label === "Before repair"
                              ? "No original image was attached."
                              : "Repair photo not available yet."}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed border-slate-200 px-3 py-3 text-[11px] text-slate-500 dark:border-slate-700">
                    No images are available for this report.
                  </p>
                )}
              </section>

            </article>
                ))}
              </div>
            </div>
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
      <PhotoPreviewModal
        onClose={() => setPreviewPhoto(null)}
        photo={previewPhoto}
      />
    </div>
  );
}
