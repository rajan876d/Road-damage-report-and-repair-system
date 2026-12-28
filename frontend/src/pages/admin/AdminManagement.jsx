import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  FileImage,
  MapPin,
  RefreshCw,
  Search,
  UsersRound,
  X,
} from "lucide-react";
import { divIcon } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import PhotoPreviewModal from "../../components/PhotoPreviewModal";
import "leaflet/dist/leaflet.css";
import { getPriorityList, updateIssueStatus, uploadRoadPhoto } from "../../services/issues";
import { getPriorityLabel } from "../../utils/priority";

const DAMAGE_TYPE_LABELS = {
  pothole: "Pothole",
  crack: "Cracks",
  broken_edge: "Broken edge",
  waterlogging: "Water logging",
  other: "Other",
  zebra_crossing: "Zebra crossing",
  traffic_sign: "Traffic sign",
};
const PRIORITY_COLORS = {
  Critical: "#dc2626",
  High: "#ea580c",
  Medium: "#d97706",
  Low: "#16a34a",
};
const PRIORITY_CARD_CLASSES = {
  Critical: "border-red-200 bg-red-50 dark:border-red-900/70 dark:bg-red-950/30",
  High: "border-orange-200 bg-orange-50 dark:border-orange-900/70 dark:bg-orange-950/30",
  Medium: "border-amber-200 bg-amber-50 dark:border-amber-900/70 dark:bg-amber-950/30",
  Low: "border-green-200 bg-green-50 dark:border-green-900/70 dark:bg-green-950/30",
};
const PRIORITY_LABEL_CLASSES = {
  Critical: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200",
  High: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200",
  Medium: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
  Low: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-200",
};
const PRIORITY_HEADING_CLASSES = {
  Critical: "text-red-700 dark:text-red-300",
  High: "text-orange-700 dark:text-orange-300",
  Medium: "text-amber-700 dark:text-amber-300",
  Low: "text-green-700 dark:text-green-300",
};
const NEUTRAL_CARD_CLASSES =
  "border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800";
const PRIORITY_LEVELS = ["Critical", "High", "Medium", "Low"];
const STATUS_TABS = [
  ["All", "All"],
  ["Pending", "Pending"],
  ["In progress", "In progress"],
];

const formatDate = (date) => {
  if (!date) return "Date unavailable";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? "Date unavailable"
    : parsedDate.toLocaleString();
};

const toIsoDate = (date) => {
  if (!date) return undefined;
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? undefined : parsedDate.toISOString();
};

const getRelativeTime = (date) => {
  const timestamp = new Date(date).getTime();
  if (!Number.isFinite(timestamp)) return "Date unavailable";
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (elapsedSeconds < 60) return "Just now";
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (elapsedMinutes < 60) return `${elapsedMinutes} minute${elapsedMinutes === 1 ? "" : "s"} ago`;
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours} hour${elapsedHours === 1 ? "" : "s"} ago`;
  const elapsedDays = Math.floor(elapsedHours / 24);
  if (elapsedDays < 30) return `${elapsedDays} day${elapsedDays === 1 ? "" : "s"} ago`;
  const elapsedMonths = Math.floor(elapsedDays / 30);
  if (elapsedMonths < 12) return `${elapsedMonths} month${elapsedMonths === 1 ? "" : "s"} ago`;
  const elapsedYears = Math.floor(elapsedMonths / 12);
  return `${elapsedYears} year${elapsedYears === 1 ? "" : "s"} ago`;
};

const getDaysSince = (date) => {
  const fixedAt = new Date(date);
  if (!date || !Number.isFinite(fixedAt.getTime())) return null;
  return Math.max(0, Math.floor((Date.now() - fixedAt.getTime()) / 86400000));
};

const getDamageTypeLabel = (issue) =>
  DAMAGE_TYPE_LABELS[issue.otherType] ||
  DAMAGE_TYPE_LABELS[issue.damageType] ||
  issue.damageType ||
  "Road damage";

const getPriorityColor = (score) =>
  PRIORITY_COLORS[getPriorityLabel(score)] || PRIORITY_COLORS.Low;

const compareByPriority = (a, b) => {
  const aScore = a.score ?? 0;
  const bScore = b.score ?? 0;
  const scoreDifference = bScore - aScore;
  if (scoreDifference) return scoreDifference;
  return (b.reportCount ?? 1) - (a.reportCount ?? 1);
};

const createPriorityIcon = (score, isHighlighted) => {
  const color = getPriorityColor(score);
  const highlightedStyles = isHighlighted
    ? "filter:drop-shadow(0 0 7px rgba(37,99,235,.9));transform:scale(1.16);"
    : "filter:drop-shadow(0 2px 3px rgba(15,23,42,.35));";

  return divIcon({
    className: "",
    html: `<span style="display:block;width:36px;height:46px;${highlightedStyles}"><svg aria-hidden="true" width="36" height="46" viewBox="0 0 36 46" xmlns="http://www.w3.org/2000/svg"><path d="M18 1C8.6 1 1 8.6 1 18c0 12.7 17 26 17 26s17-13.3 17-26C35 8.6 27.4 1 18 1Z" fill="${color}" stroke="#fff" stroke-width="2"/><circle cx="18" cy="18" r="7" fill="#fff"/><circle cx="18" cy="18" r="3" fill="${color}"/></svg></span>`,
    iconSize: [36, 46],
    iconAnchor: [18, 46],
    popupAnchor: [0, -42],
  });
};

function MapSelectionController({ reports, selectedIssueId, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedIssueId) return;
    const selectedIssue = reports.find((issue) => issue._id === selectedIssueId);
    if (!Number.isFinite(selectedIssue?.location?.lat) || !Number.isFinite(selectedIssue?.location?.lng)) {
      return;
    }

    map.flyTo(
      [selectedIssue.location.lat, selectedIssue.location.lng],
      Math.max(map.getZoom(), 15),
      { duration: 0.5 },
    );
    markerRefs.current[selectedIssueId]?.openPopup();
  }, [map, markerRefs, reports, selectedIssueId]);

  return null;
}

function ReviewMap({ reports, selectedIssueId, hoveredIssueId, onSelect, fullScreen = false }) {
  const markerRefs = useRef({});
  const mappableReports = useMemo(() => reports.filter(
    (issue) =>
      Number.isFinite(issue.location?.lat) &&
      Number.isFinite(issue.location?.lng),
  ), [reports]);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-900 ${
      fullScreen ? "h-full min-h-0" : "h-[65vh] min-h-[420px] lg:h-[calc(100vh-15rem)] lg:min-h-[520px]"
    }`}>
      <MapContainer
        center={[27.7172, 85.324]}
        className="h-full w-full"
        scrollWheelZoom
        zoom={12}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapSelectionController
          markerRefs={markerRefs}
          reports={mappableReports}
          selectedIssueId={selectedIssueId}
        />
        {mappableReports.map((issue) => {
          const score = issue.score ?? 0;
          return (
            <Marker
              eventHandlers={{
                click: () => onSelect(issue._id),
              }}
              icon={createPriorityIcon(score, hoveredIssueId === issue._id || selectedIssueId === issue._id)}
              key={issue._id}
              position={[issue.location.lat, issue.location.lng]}
              ref={(marker) => {
                if (marker) markerRefs.current[issue._id] = marker;
                else delete markerRefs.current[issue._id];
              }}
            >
              <Popup>
                <div className="min-w-48 space-y-1.5 text-sm">
                  <p className="font-bold text-slate-900">{getDamageTypeLabel(issue)}</p>
                  <p className="text-slate-700">{issue.locationName || "Location not provided"}</p>
                  <p className="text-slate-600">
                    {issue.status} · {issue.reportCount ?? 1} report{(issue.reportCount ?? 1) === 1 ? "" : "s"}
                  </p>
                  <p className="font-semibold" style={{ color: getPriorityColor(score) }}>
                    {getPriorityLabel(score)} priority
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      {mappableReports.length === 0 && (
        <p className="pointer-events-none absolute inset-x-4 top-4 rounded-xl bg-white/95 px-4 py-3 text-center text-sm font-medium text-slate-600 shadow-sm dark:bg-slate-900/95 dark:text-slate-300">
          No report locations are available in this view.
        </p>
      )}
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
        {Object.entries(PRIORITY_COLORS).map(([priority, color]) => (
          <span className="flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm dark:bg-slate-900/95 dark:text-slate-200" key={priority}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
            {priority}
          </span>
        ))}
      </div>
    </div>
  );
}

function SummaryCard({ label, count, icon: Icon, tone, active, onClick }) {
  const tones = {
    blue: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200",
    amber: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
    indigo: "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200",
    rose: "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200",
  };

  return (
    <button
      aria-pressed={active}
      className={`min-h-24 rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
        tones[tone]
      } ${active ? "ring-2 ring-blue-600 ring-offset-2 dark:ring-offset-slate-950" : ""}`}
      onClick={onClick}
      type="button"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="text-sm font-bold">{label}</span>
        <Icon aria-hidden="true" className="h-5 w-5" />
      </span>
      <span className="mt-2 block text-2xl font-extrabold tracking-tight">{count}</span>
    </button>
  );
}

function ActionDialog({
  title,
  description,
  children,
  error,
  confirmLabel,
  confirmDisabled,
  isSubmitting,
  onCancel,
  onConfirm,
  tone = "blue",
}) {
  const buttonColors = tone === "rose"
    ? "bg-rose-700 hover:bg-rose-800 focus-visible:ring-rose-500"
    : "bg-blue-700 hover:bg-blue-800 focus-visible:ring-blue-500";

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/55 p-4 backdrop-blur-sm">
      <button
        aria-label="Close dialog"
        className="absolute inset-0 cursor-default"
        disabled={isSubmitting}
        onClick={onCancel}
        type="button"
      />
      <section
        aria-labelledby="review-action-dialog-title"
        aria-modal="true"
        className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:p-6"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white" id="review-action-dialog-title">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>
          </div>
          <button
            aria-label="Close dialog"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800"
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-5 space-y-4">
          {error && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200" role="alert">{error}</p>}
          {children}
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
            disabled={isSubmitting}
            onClick={onCancel}
            type="button"
          >
            Cancel
          </button>
          <button
            className={`min-h-11 rounded-xl px-4 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-offset-slate-900 ${buttonColors}`}
            disabled={confirmDisabled || isSubmitting}
            onClick={onConfirm}
            type="button"
          >
            {isSubmitting ? "Saving…" : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

function ReportCard({
  issue,
  isSelected,
  isUpdating,
  isHovered,
  onSelect,
  onMouseEnter,
  onMouseLeave,
  onOpenReject,
  onOpenComplete,
  onStartWork,
  onPreviewPhoto,
  previousFixDays,
}) {
  const score = issue.score ?? 0;
  const priority = getPriorityLabel(score);
  const isNeutral = ["Fixed", "Invalid"].includes(issue.status);
  const cardColorClass = isNeutral
    ? NEUTRAL_CARD_CLASSES
    : PRIORITY_CARD_CLASSES[priority];
  const priorityLabelClass = PRIORITY_LABEL_CLASSES[priority];
  const nearby = [
    issue.nearBusRoute && "Bus route",
    issue.nearSchoolOrHospital && "School / hospital",
  ].filter(Boolean);
  const reporterNames = [...new Set(
    (issue.reporters ?? [])
      .map((reporter) => typeof reporter === "object" ? reporter.name : "")
      .filter(Boolean),
  )];

  return (
    <article
      className={`rounded-xl border border-l-8 shadow-sm transition hover:shadow-md ${cardColorClass} ${
        isSelected || isHovered ? "ring-2 ring-blue-500/60" : ""
      }`}
      id={`review-report-${issue._id}`}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{ borderLeftColor: isNeutral ? "#64748b" : getPriorityColor(score) }}
    >
      <button
        aria-expanded={isSelected}
        className="block w-full rounded-t-xl px-4 pb-3 pt-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
        onClick={onSelect}
        type="button"
      >
        <span className="flex flex-wrap items-start justify-between gap-2">
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold text-slate-900 dark:text-slate-100">{getDamageTypeLabel(issue)}</span>
              <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                issue.status === "Pending"
                  ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                  : issue.status === "In progress"
                    ? "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200"
                    : issue.status === "Fixed"
                      ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"
                      : "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200"
              }`}>
                {issue.status === "Fixed" ? "Done" : issue.status === "Invalid" ? "Rejected" : issue.status}
              </span>
              {issue.reappeared && (
                <span className="rounded-full bg-violet-100 px-2.5 py-1 text-sm font-semibold text-violet-900 dark:bg-violet-950 dark:text-violet-200">
                  Reappeared · {issue.reappearCount ?? 0}
                </span>
              )}
            </span>
            <span className="mt-1.5 block truncate text-sm font-medium text-slate-700 dark:text-slate-200">
              {issue.locationName || "Location not provided"}
            </span>
          </span>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-sm font-semibold ${priorityLabelClass}`}>
            {priority}
          </span>
        </span>
      </button>

      <div className="grid gap-3 px-4 pb-4 sm:grid-cols-[minmax(0,1fr)_144px]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {issue.reportCount ?? 1} report{(issue.reportCount ?? 1) === 1 ? "" : "s"}
            </span>
            <time
              className="text-sm text-slate-600 dark:text-slate-300"
              dateTime={toIsoDate(issue.createdAt)}
              title={formatDate(issue.createdAt)}
            >
              {getRelativeTime(issue.createdAt)}
            </time>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <p className="text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-800 dark:text-slate-100">Road:</span>{" "}
              {issue.roadType === "Main" ? "Main road" : issue.roadType || "Local"}
            </p>
            <p className="truncate text-slate-600 dark:text-slate-300" title={reporterNames.join(", ")}>
              <span className="font-semibold text-slate-800 dark:text-slate-100">Reported by:</span>{" "}
              {reporterNames.length
                ? reporterNames.join(", ")
                : `${issue.reportCount ?? 1} reporter${(issue.reportCount ?? 1) === 1 ? "" : "s"}`}
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              <span className="font-semibold text-slate-800 dark:text-slate-100">Size:</span>{" "}
              {issue.damageSeverity || "Medium"}
            </p>
            <p className="col-span-2 truncate text-slate-600 dark:text-slate-300" title={nearby.join(", ") || "No nearby features"}>
              <span className="font-semibold text-slate-800 dark:text-slate-100">Nearby:</span>{" "}
              {nearby.join(", ") || "No nearby features"}
            </p>
          </div>
          {issue.description && (
            <p className="line-clamp-2 whitespace-pre-wrap text-sm leading-5 text-slate-600 dark:text-slate-300">
              {issue.description}
            </p>
          )}
          {issue.reappeared && (
            <p className="rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-900 dark:bg-violet-950/50 dark:text-violet-200">
              Previous fix: {formatDate(issue.previousIssue?.fixedAt)}
              {previousFixDays !== null && ` · ${previousFixDays} ${previousFixDays === 1 ? "day" : "days"} since fix`}
            </p>
          )}
        </div>

        {issue.photo ? (
          <button
            aria-label="Preview report photo"
            className="block h-36 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 sm:h-full sm:min-h-36"
            onClick={onPreviewPhoto}
            type="button"
          >
            <img
              alt="Reported road damage"
              className="h-full w-full object-cover"
              decoding="async"
              loading="lazy"
              src={issue.photo}
            />
          </button>
        ) : (
          <div className="grid h-24 place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 sm:h-full sm:min-h-36">
            <span className="flex flex-col items-center gap-1.5">
              <FileImage aria-hidden="true" className="h-6 w-6" />
              No photo
            </span>
          </div>
        )}
      </div>

      {(issue.status === "Pending" || issue.status === "In progress") && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3 dark:border-slate-700">
          {issue.status === "Pending" ? (
            <>
              <button
                className="min-h-11 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-wait disabled:opacity-60"
                disabled={isUpdating}
                onClick={onStartWork}
                type="button"
              >
                {isUpdating ? "Updating…" : "Start work"}
              </button>
              <button
                className="min-h-11 rounded-lg border border-rose-200 px-4 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:cursor-wait disabled:opacity-60 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950/40"
                disabled={isUpdating}
                onClick={onOpenReject}
                type="button"
              >
                Reject
              </button>
            </>
          ) : (
            <button
              className="min-h-11 rounded-lg bg-emerald-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:cursor-wait disabled:opacity-60"
              disabled={isUpdating}
              onClick={onOpenComplete}
              type="button"
            >
              Mark done
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function LoadingSkeleton() {
  return (
    <div aria-label="Loading reports" className="animate-pulse space-y-4" role="status">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <div className="h-24 rounded-2xl bg-slate-200 dark:bg-slate-800" key={item} />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(360px,2fr)_minmax(0,3fr)]">
        <div className="space-y-3">
          {[1, 2, 3, 4].map((item) => (
            <div className="h-56 rounded-xl bg-slate-200 dark:bg-slate-800" key={item} />
          ))}
        </div>
      </div>
      <span className="sr-only">Loading reports…</span>
    </div>
  );
}

export default function AdminManagement() {
  const [issues, setIssues] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("All");
  const [summaryFilter, setSummaryFilter] = useState(null);
  const [selectedIssueId, setSelectedIssueId] = useState(null);
  const [hoveredIssueId, setHoveredIssueId] = useState(null);
  const [updatingIssue, setUpdatingIssue] = useState(null);
  const [rejectingIssue, setRejectingIssue] = useState(null);
  const [completingIssue, setCompletingIssue] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [completionPhotos, setCompletionPhotos] = useState({});
  const [repairNotes, setRepairNotes] = useState({});
  const [previewPhoto, setPreviewPhoto] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const listRef = useRef(null);
  const completionInputRef = useRef(null);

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

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(""), 3500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!rejectingIssue && !completingIssue && !showMap) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape" && updatingIssue === null) {
        setRejectingIssue(null);
        setCompletingIssue(null);
        setShowMap(false);
      }
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [rejectingIssue, completingIssue, showMap, updatingIssue]);

  useEffect(() => {
    if (!showMap) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [showMap]);

  const loadIssues = async () => {
    setError("");
    setIsLoading(true);

    try {
      setIssues(await getPriorityList());
      setSelectedIssueId(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load reports.");
    } finally {
      setIsLoading(false);
    }
  };

  const counts = useMemo(() => ({
    All: issues.length,
    Pending: issues.filter((issue) => issue.status === "Pending").length,
    "In progress": issues.filter((issue) => issue.status === "In progress").length,
  }), [issues]);
  const activeCount = counts.Pending + counts["In progress"];
  const criticalCount = issues.filter(
    (issue) =>
      ["Pending", "In progress"].includes(issue.status) &&
      getPriorityLabel(issue.score ?? 0) === "Critical",
  ).length;

  const filteredIssues = useMemo(() => {
    return issues
      .filter((issue) => statusFilter === "All" || issue.status === statusFilter)
      .filter((issue) => {
        if (summaryFilter === "Critical") {
          return ["Pending", "In progress"].includes(issue.status) &&
            getPriorityLabel(issue.score ?? 0) === "Critical";
        }
        if (summaryFilter === "Active") {
          return ["Pending", "In progress"].includes(issue.status);
        }
        return true;
      })
      .sort(compareByPriority);
  }, [issues, statusFilter, summaryFilter]);
  const priorityGroups = useMemo(
    () => PRIORITY_LEVELS
      .map((priority) => ({
        priority,
        issues: filteredIssues.filter(
          (issue) => getPriorityLabel(issue.score ?? 0) === priority,
        ),
      }))
      .filter((group) => group.issues.length > 0),
    [filteredIssues],
  );

  useEffect(() => {
    if (!selectedIssueId || showMap || !listRef.current) return;
    const selectedCard = document.getElementById(`review-report-${selectedIssueId}`);
    selectedCard?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedIssueId, showMap, filteredIssues]);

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
      const updatedIssue = await updateIssueStatus(
        issueId,
        status,
        reason,
        completionPhotoUrl,
        repairNotes[issueId] ?? "",
      );
      setIssues((current) =>
        current.map((issue) =>
          issue._id === issueId ? { ...issue, ...updatedIssue } : issue,
        ),
      );
      if (status === "Invalid") {
        setRejectingIssue(null);
        setRejectionReason("");
        setNotice("Report rejected.");
      } else if (status === "Fixed") {
        setCompletingIssue(null);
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
        setNotice("Report marked as in progress.");
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to update report.");
    } finally {
      setUpdatingIssue(null);
    }
  };

  const selectReport = (issueId) => {
    setSelectedIssueId(issueId);
  };

  const selectStatus = (status) => {
    setStatusFilter(status);
    setSummaryFilter(null);
    setSelectedIssueId(null);
  };

  const selectSummary = (summary) => {
    setSummaryFilter(
      summary === "Critical"
        ? "Critical"
        : summary === "Active reports"
          ? "Active"
          : null,
    );
    setStatusFilter(summary === "Awaiting review" ? "Pending" : summary === "In progress" ? "In progress" : "All");
    setSelectedIssueId(null);
  };

  const selectedSummary = summaryFilter === "Critical"
    ? "Critical"
    : summaryFilter === "Active"
      ? "Active reports"
      : statusFilter === "Pending"
      ? "Awaiting review"
      : statusFilter === "In progress"
        ? "In progress"
        : "";

  const handleReject = (issue) => {
    setRejectionReason("");
    setRejectingIssue(issue);
  };

  const handleMarkDone = (issue) => {
    setCompletingIssue(issue);
  };

  const handleCloseDialog = () => {
    if (updatingIssue !== null) return;
    setRejectingIssue(null);
    setCompletingIssue(null);
  };

  const closeRejectDialog = () => {
    if (updatingIssue !== null) return;
    setRejectingIssue(null);
    setRejectionReason("");
  };

  return (
    <div className="admin-review-theme space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-bold tracking-[0.14em] text-indigo-700 dark:text-indigo-300">ADMIN REVIEW</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Review reports
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
            Review active road damage and prioritize repair work.
          </p>
        </div>
        <button
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          disabled={isLoading}
          onClick={loadIssues}
          type="button"
        >
          <RefreshCw aria-hidden="true" className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          {isLoading ? "Refreshing…" : "Refresh"}
        </button>
      </header>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200" role="alert">
          {error}
        </div>
      )}

      {notice && (
        <div className="fixed right-4 top-20 z-[90] flex max-w-sm items-start gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm font-semibold text-emerald-800 shadow-xl dark:border-emerald-900 dark:bg-slate-900 dark:text-emerald-200" role="status">
          <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0" />
          <span>{notice}</span>
          <button
            aria-label="Dismiss notification"
            className="ml-auto grid h-7 w-7 shrink-0 place-items-center rounded-md hover:bg-emerald-50 dark:hover:bg-slate-800"
            onClick={() => setNotice("")}
            type="button"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      )}

      {isLoading ? (
        <LoadingSkeleton />
      ) : (
        <>
          <section aria-label="Report overview" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <SummaryCard
              active={selectedSummary === "Active reports"}
              count={activeCount}
              icon={UsersRound}
              label="Active reports"
              onClick={() => selectSummary("Active reports")}
              tone="blue"
            />
            <SummaryCard
              active={selectedSummary === "Awaiting review"}
              count={counts.Pending}
              icon={Clock3}
              label="Awaiting review"
              onClick={() => selectSummary("Awaiting review")}
              tone="amber"
            />
            <SummaryCard
              active={selectedSummary === "In progress"}
              count={counts["In progress"]}
              icon={MapPin}
              label="In progress"
              onClick={() => selectSummary("In progress")}
              tone="indigo"
            />
            <SummaryCard
              active={selectedSummary === "Critical"}
              count={criticalCount}
              icon={AlertTriangle}
              label="Critical"
              onClick={() => selectSummary("Critical")}
              tone="rose"
            />
          </section>

          <section aria-label="Review queue" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Priority queue</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Highest priority first
                </p>
              </div>
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-3 xl:flex-nowrap">
                <div aria-label="Filter reports by status" className="flex max-w-full gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900" role="group">
                  {STATUS_TABS.map(([value, label]) => {
                    const count = counts[value] ?? 0;
                    return (
                      <button
                        aria-pressed={statusFilter === value && (
                          summaryFilter === null ||
                          value === "All" && summaryFilter !== null
                        )}
                        className={`min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                          statusFilter === value && (
                            summaryFilter === null ||
                            value === "All" && summaryFilter !== null
                          )
                            ? "bg-blue-700 text-white"
                            : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        }`}
                        key={value}
                        onClick={() => selectStatus(value)}
                        type="button"
                      >
                        {label} <span className="ml-1 opacity-80">({count})</span>
                      </button>
                    );
                  })}
                </div>
                <button
                  className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  onClick={() => setShowMap(true)}
                  type="button"
                >
                  <MapPin aria-hidden="true" className="h-4 w-4" />
                  Map
                </button>
              </div>
            </div>

            {summaryFilter === "Critical" && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                Showing critical active reports. Choose a status tab to change this view.
              </p>
            )}

            <div className="min-w-0">
              <div
                aria-label="Filtered report list"
                className="min-w-0"
                ref={listRef}
              >
                {filteredIssues.length ? (
                  <div className="mt-6 space-y-6 lg:max-h-[calc(100vh-22rem)] lg:min-h-[32rem] lg:overflow-y-auto lg:pr-2">
                    {priorityGroups.map(({ priority, issues: priorityIssues }) => (
                      <section aria-label={`${priority} priority reports`} key={priority}>
                        <header className="mb-3 flex items-center justify-between gap-3">
                          <h3 className={`text-lg font-bold ${PRIORITY_HEADING_CLASSES[priority]}`}>
                            {priority}
                          </h3>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${PRIORITY_LABEL_CLASSES[priority]}`}>
                            {priorityIssues.length}
                          </span>
                        </header>
                        <div className="space-y-3">
                          {priorityIssues.map((issue) => (
                            <ReportCard
                              key={issue._id}
                              isHovered={hoveredIssueId === issue._id}
                              isSelected={selectedIssueId === issue._id}
                              isUpdating={updatingIssue === issue._id}
                              issue={issue}
                              onMouseEnter={() => setHoveredIssueId(issue._id)}
                              onMouseLeave={() => setHoveredIssueId(null)}
                              onOpenComplete={() => handleMarkDone(issue)}
                              onOpenReject={() => handleReject(issue)}
                              onPreviewPhoto={(event) => {
                                event?.stopPropagation?.();
                                setPreviewPhoto({
                                  src: issue.photo,
                                  alt: "Original road damage report",
                                  title: "Report photo",
                                });
                              }}
                              onSelect={() => selectReport(issue._id)}
                              onStartWork={() => reviewIssue(issue._id, "In progress")}
                              previousFixDays={getDaysSince(issue.previousIssue?.fixedAt)}
                            />
                          ))}
                        </div>
                      </section>
                    ))}
                  </div>
                ) : (
                  <div className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center dark:border-slate-700 dark:bg-slate-900">
                    <div>
                      <Search aria-hidden="true" className="mx-auto h-8 w-8 text-slate-400" />
                      <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">No reports in this view</h3>
                      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                        Try another status or refresh the queue.
                      </p>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </section>
        </>
      )}

      {showMap && (
        <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/60 p-3 sm:p-6">
          <button
            aria-label="Close map"
            className="absolute inset-0 cursor-default"
            onClick={() => setShowMap(false)}
            type="button"
          />
          <section
            aria-labelledby="review-map-title"
            aria-modal="true"
            className="relative z-10 flex h-full max-h-[900px] w-full max-w-7xl flex-col rounded-2xl bg-white p-3 shadow-2xl sm:p-5 dark:bg-slate-950"
            role="dialog"
          >
            <header className="mb-3 flex shrink-0 items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white" id="review-map-title">
                Report locations
              </h2>
              <button
                aria-label="Close map"
                autoFocus
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:text-slate-300 dark:hover:bg-slate-800"
                onClick={() => setShowMap(false)}
                type="button"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </header>
            <div className="min-h-0 flex-1">
              <ReviewMap
                fullScreen
                hoveredIssueId={hoveredIssueId}
                onSelect={(issueId) => {
                  setSelectedIssueId(issueId);
                  setShowMap(false);
                }}
                reports={filteredIssues}
                selectedIssueId={selectedIssueId}
              />
            </div>
          </section>
        </div>
      )}

      {rejectingIssue && (
        <ActionDialog
          confirmDisabled={!rejectionReason.trim()}
          confirmLabel="Confirm rejection"
          description="Provide a reason so the reporter understands why this report was rejected."
          error={error}
          isSubmitting={updatingIssue === rejectingIssue._id}
          onCancel={closeRejectDialog}
          onConfirm={() => reviewIssue(rejectingIssue._id, "Invalid", rejectionReason.trim())}
          title="Reject this report?"
          tone="rose"
        >
          <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100" htmlFor="rejection-reason">
            Rejection reason <span className="text-rose-700 dark:text-rose-300">*</span>
            <textarea
              autoFocus
              className="mt-2 min-h-28 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus-visible:border-rose-500 focus-visible:ring-2 focus-visible:ring-rose-500/20 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"
              id="rejection-reason"
              maxLength={500}
              onChange={(event) => setRejectionReason(event.target.value)}
              placeholder="Explain why this report cannot be accepted"
              required
              value={rejectionReason}
            />
          </label>
          <p className="text-sm text-slate-500 dark:text-slate-400">Up to 500 characters.</p>
        </ActionDialog>
      )}

      {completingIssue && (
        <ActionDialog
          confirmDisabled={!completionPhotos[completingIssue._id]}
          confirmLabel="Mark done"
          description="Attach a photo of the repaired road to complete this report."
          error={error}
          isSubmitting={updatingIssue === completingIssue._id}
          onCancel={handleCloseDialog}
          onConfirm={() => reviewIssue(completingIssue._id, "Fixed")}
          title="Mark report as done?"
          tone="blue"
        >
          <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100" htmlFor="repair-note">
            Repair note <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
            <textarea
              className="mt-2 min-h-24 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-normal text-slate-900 outline-none focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100"
              id="repair-note"
              maxLength={1000}
              onChange={(event) => setRepairNotes((current) => ({
                ...current,
                [completingIssue._id]: event.target.value,
              }))}
              placeholder="Describe the repair work completed"
              value={repairNotes[completingIssue._id] ?? ""}
            />
          </label>
          <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100" htmlFor="finished-road-photo">
            Finished-road photo <span className="text-rose-700 dark:text-rose-300">*</span>
            <input
              accept="image/jpeg,image/png,image/webp"
              className="mt-2 block min-h-11 w-full rounded-xl border border-slate-300 bg-white text-sm text-slate-700 file:mr-3 file:min-h-11 file:border-0 file:border-r file:border-slate-200 file:bg-slate-50 file:px-4 file:text-sm file:font-semibold file:text-blue-800 hover:file:bg-blue-50 dark:border-slate-600 dark:bg-slate-950 dark:text-slate-200 dark:file:border-slate-700 dark:file:bg-slate-800 dark:file:text-blue-200"
              id="finished-road-photo"
              onChange={(event) => setCompletionPhotos((current) => ({
                ...current,
                [completingIssue._id]: event.target.files?.[0] ?? null,
              }))}
              ref={completionInputRef}
              type="file"
            />
            {completionPhotos[completingIssue._id] && (
              <span className="mt-2 block truncate text-sm font-normal text-slate-600 dark:text-slate-300">
                Selected: {completionPhotos[completingIssue._id].name}
              </span>
            )}
          </label>
          {!completionPhotos[completingIssue._id] && (
            <p className="flex items-center gap-2 text-sm font-medium text-amber-800 dark:text-amber-200" role="status">
              <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
              Add a photo of the repaired road to finish.
            </p>
          )}
        </ActionDialog>
      )}

      <PhotoPreviewModal photo={previewPhoto} onClose={() => setPreviewPhoto(null)} />
    </div>
  );
}
