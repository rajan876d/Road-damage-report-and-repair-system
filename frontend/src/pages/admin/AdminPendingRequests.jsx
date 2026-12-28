import { useEffect, useState } from "react";
import { Circle, MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Clock3, Footprints, Flame, Lightbulb, MapPin, Route } from "lucide-react";
import "leaflet/dist/leaflet.css";
import reportMarkerIcon from "../../components/reportMarker";
import {
  getPendingRequests,
  getRequestHotspots,
  reviewFacilityRequest,
} from "../../services/requests";
import AdminApprovedRequests from "./AdminApprovedRequests";

const requestLabels = {
  zebra_crossing: "Zebra crossing",
  traffic_light: "Traffic light",
  divider: "Divider",
};

const requestIcons = {
  zebra_crossing: Footprints,
  traffic_light: Lightbulb,
  divider: Route,
};

export default function AdminPendingRequests({ embedded = false }) {
  const [activeTab, setActiveTab] = useState("pending");
  const [groups, setGroups] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [adminNotes, setAdminNotes] = useState({});
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [selectedRequestId, setSelectedRequestId] = useState(null);
  const [expandedDescriptions, setExpandedDescriptions] = useState({});
  const [showAdminNotes, setShowAdminNotes] = useState({});
  const [confirmRejectId, setConfirmRejectId] = useState(null);
  const [currentTime, setCurrentTime] = useState(null);

  useEffect(() => {
    let isMounted = true;
    Promise.all([getPendingRequests(), getRequestHotspots()])
      .then(([items, hotspotItems]) => {
        if (isMounted) {
          setGroups(items);
          setHotspots(hotspotItems);
          setCurrentTime(Date.now());
        }
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load requests.");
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
    if (!selectedRequestId) return;

    const selectedGroup = groups.find((group) =>
      group.items.some((item) => item._id === selectedRequestId),
    );
    const groupId = selectedGroup?.items?.[0]?._id;
    if (groupId) {
      document
        .getElementById(`facility-request-cluster-${groupId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [groups, selectedRequestId]);

  const orderedGroups = selectedRequestId
    ? [...groups].sort((groupA, groupB) => {
        const selectedA = groupA.items.some(
          (item) => item._id === selectedRequestId,
        );
        const selectedB = groupB.items.some(
          (item) => item._id === selectedRequestId,
        );
        return Number(selectedB) - Number(selectedA);
      })
    : groups;

  const reviewGroup = async (group, status) => {
    const requestId = group.items?.[0]?._id;
    if (!requestId) return;
    setUpdating(requestId);
    setError("");
    setNotice("");
    try {
      await reviewFacilityRequest(requestId, status, adminNotes[requestId] ?? "");
      setGroups((current) => current.filter((item) => item !== group));
      setConfirmRejectId(null);
      const hotspotItems = await getRequestHotspots();
      setHotspots(hotspotItems);
      setNotice(status === "approved" ? "Request group approved." : "Request group rejected.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to review request.");
    } finally {
      setUpdating(null);
    }
  };

  if (activeTab === "approved") {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-indigo-700">ADMIN WORKFLOW</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Facility requests</h1>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              className="min-h-9 rounded-lg px-4 text-xs font-bold text-slate-600"
              onClick={() => setActiveTab("pending")}
              type="button"
            >
              Pending
            </button>
            <button
              className="min-h-9 rounded-lg bg-indigo-700 px-4 text-xs font-bold text-white"
              type="button"
            >
              Approved
            </button>
          </div>
        </div>
        <AdminApprovedRequests embedded />
      </div>
    );
  }

  return (
    <div className="admin-review-theme space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-indigo-700">ADMIN REVIEW</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Facility requests</h1>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          <button
            className="min-h-9 rounded-lg bg-indigo-700 px-4 text-xs font-bold text-white"
            type="button"
          >
            Pending
          </button>
          <button
            className="min-h-9 rounded-lg px-4 text-xs font-bold text-slate-600"
            onClick={() => setActiveTab("approved")}
            type="button"
          >
            Approved
          </button>
        </div>
      </div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{error}</div>}
      {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{notice}</div>}

      <section className="grid gap-3 lg:grid-cols-[minmax(0,1.7fr)_minmax(220px,0.6fr)]" aria-label="Request hotspots">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          <MapContainer
            center={[27.7172, 85.324]}
            className="h-72 w-full rounded-xl"
            scrollWheelZoom
            zoom={12}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {groups.flatMap((group) =>
              group.items.map((item) => (
                <Marker
                  eventHandlers={{
                    click: () => setSelectedRequestId(item._id),
                  }}
                  icon={reportMarkerIcon}
                  key={item._id}
                  position={[item.location.lat, item.location.lng]}
                >
                  <Popup>
                    <div className="text-xs">
                      <p className="font-bold text-slate-900">
                        {requestLabels[item.requestType] || item.requestType}
                      </p>
                      <p className="mt-1 text-slate-700">
                        {item.locationName || "Location not provided"}
                      </p>
                      {item.description && (
                        <p className="mt-1 text-slate-600">{item.description}</p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              )),
            )}
            {hotspots.map((hotspot, index) => (
              <Circle
                center={[hotspot.center.lat, hotspot.center.lng]}
                fillColor="#ef4444"
                fillOpacity={0.22}
                key={`${hotspot.center.lat}-${hotspot.center.lng}-${index}`}
                pathOptions={{ color: "#dc2626", weight: 2 }}
                radius={hotspot.radius}
              >
                <Popup>
                  <div className="text-xs">
                    <p className="font-bold text-slate-900">{hotspot.total} pending requests</p>
                    <p className="mt-1 text-slate-700">
                      {hotspot.types.map((type) => requestLabels[type] || type).join(", ")}
                    </p>
                  </div>
                </Popup>
              </Circle>
            ))}
          </MapContainer>
          <p className="px-2 pt-2 text-[11px] text-slate-500">
            Click a pin to move its facility request to the top of the list.
          </p>
        </div>
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">Hotspots</h2>
          {hotspots.length ? (
            <div className="mt-3 space-y-2">
              {hotspots.map((hotspot, index) => (
                <article
                  className="rounded-lg border border-red-100 bg-red-50 px-3 py-2"
                  key={`${hotspot.center.lat}-${hotspot.center.lng}-${index}`}
                >
                  <p className="text-xs font-bold text-red-800">Hotspot {index + 1}</p>
                  <p className="mt-1 text-xs text-slate-700">
                    {hotspot.types.map((type) => requestLabels[type] || type).join(", ")}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-slate-500">
                    {hotspot.total} request{hotspot.total === 1 ? "" : "s"}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">No hotspots detected.</p>
          )}
        </aside>
      </section>

      {isLoading ? (
        <p className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Loading requests...</p>
      ) : groups.length ? (
        <section
          className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
          aria-label="Pending facility request clusters"
        >
          {orderedGroups.map((group) => {
            const requestId = group.items?.[0]?._id;
            const locationNames = [...new Set(group.items.map((item) => item.locationName).filter(Boolean))];
            const descriptions = group.items.map((item) => item.description).filter(Boolean);
            const oldestCreatedAt = group.items.reduce((oldest, item) => {
              const createdAt = new Date(item.createdAt).getTime();
              return Number.isFinite(createdAt) && createdAt < oldest ? createdAt : oldest;
            }, Infinity);
            const waitingDays = Number.isFinite(oldestCreatedAt) && currentTime !== null
              ? Math.max(0, Math.floor((currentTime - oldestCreatedAt) / 86400000))
              : 0;
            const requestIds = new Set(
              group.items.filter((item) => item._id != null).map((item) => String(item._id)),
            );
            const isHotspot = hotspots.some((hotspot) =>
              hotspot.items?.some(
                (item) => item._id != null && requestIds.has(String(item._id)),
              ),
            );
            const RequestIcon = requestIcons[group.requestType] || MapPin;
            const isDescriptionExpanded = Boolean(expandedDescriptions[requestId]);
            const isSelected = group.items.some(
              (item) => item._id === selectedRequestId,
            );
            return (
              <article
                className={`min-w-0 scroll-mt-24 rounded-xl border bg-white p-3 shadow-sm ${
                  isSelected
                    ? "border-indigo-500 ring-2 ring-indigo-200"
                    : "border-slate-200"
                }`}
                id={`facility-request-cluster-${requestId}`}
                key={`${group.requestType}-${group.center.lat}-${group.center.lng}`}
              >
                <header className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700">
                      <RequestIcon aria-hidden="true" className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-slate-900">{requestLabels[group.requestType] || group.requestType}</h2>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">{locationNames.join(", ") || "Location not provided"}</p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                    {group.count} request{group.count === 1 ? "" : "s"}
                  </span>
                </header>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                    <Clock3 aria-hidden="true" className="size-3.5" />
                    Waiting {waitingDays} days
                  </span>
                  {isHotspot && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-semibold text-rose-800">
                      <Flame aria-hidden="true" className="size-3.5" />
                      In hotspot
                    </span>
                  )}
                </div>
                {descriptions.length > 0 && (
                  <div className="mt-3 space-y-1">
                    <p className="whitespace-pre-wrap text-xs leading-5 text-slate-600">{descriptions[0]}</p>
                    {isDescriptionExpanded && descriptions.slice(1).map((description, index) => (
                      <p className="whitespace-pre-wrap text-xs leading-5 text-slate-600" key={`${index}-${description}`}>
                        {description}
                      </p>
                    ))}
                    {descriptions.length > 1 && (
                      <button
                        aria-expanded={isDescriptionExpanded}
                        className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                        onClick={() => setExpandedDescriptions((current) => ({
                          ...current,
                          [requestId]: !current[requestId],
                        }))}
                        type="button"
                      >
                        {isDescriptionExpanded ? "Show less" : `+${descriptions.length - 1} more`}
                      </button>
                    )}
                  </div>
                )}
                <p className="mt-3 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Reported by:</span>{" "}
                  {[...new Set(
                    group.items
                      .map((item) => typeof item.reportedBy === "object" ? item.reportedBy?.name : "")
                      .filter(Boolean),
                  )].join(", ") || `${group.count} reporter${group.count === 1 ? "" : "s"}`}
                </p>
                <div className="mt-3">
                  <button
                    aria-expanded={Boolean(showAdminNotes[requestId])}
                    className="text-xs font-semibold text-indigo-700 hover:text-indigo-900"
                    onClick={() => setShowAdminNotes((current) => ({
                      ...current,
                      [requestId]: !current[requestId],
                    }))}
                    type="button"
                  >
                    {showAdminNotes[requestId] ? "Hide note" : "Add note"}
                  </button>
                  {showAdminNotes[requestId] && (
                    <label className="mt-2 block text-[11px] font-semibold text-slate-700">
                      Admin note <span className="font-normal text-slate-500">(optional)</span>
                      <textarea
                        className="mt-1 min-h-12 w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal text-slate-800 outline-none"
                        maxLength={1000}
                        onChange={(event) => setAdminNotes((current) => ({ ...current, [requestId]: event.target.value }))}
                        value={adminNotes[requestId] ?? ""}
                      />
                    </label>
                  )}
                </div>
                {confirmRejectId === requestId ? (
                  <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3" role="group" aria-label="Confirm rejection">
                    <p className="text-xs font-semibold text-rose-900">
                      Reject all {group.count} requests in this group?
                    </p>
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        className="min-h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700"
                        onClick={() => setConfirmRejectId(null)}
                        type="button"
                      >
                        Cancel
                      </button>
                      <button
                        className="min-h-8 rounded-lg bg-rose-700 px-2.5 text-xs font-semibold text-white disabled:opacity-60"
                        disabled={updating === requestId}
                        onClick={() => reviewGroup(group, "rejected")}
                        type="button"
                      >
                        {updating === requestId ? "Updating..." : `Confirm reject all (${group.count})`}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      className="min-h-8 rounded-lg border border-rose-200 px-2.5 text-xs font-semibold text-rose-700 disabled:opacity-60"
                      disabled={updating === requestId}
                      onClick={() => setConfirmRejectId(requestId)}
                      type="button"
                    >
                      Reject all ({group.count})
                    </button>
                    <button
                      className="min-h-8 rounded-lg bg-emerald-700 px-2.5 text-xs font-semibold text-white disabled:opacity-60"
                      disabled={updating === requestId}
                      onClick={() => reviewGroup(group, "approved")}
                      type="button"
                    >
                      {updating === requestId ? "Updating..." : `Approve all (${group.count})`}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
          <h2 className="text-base font-semibold text-slate-800">No pending requests</h2>
        </section>
      )}
    </div>
  );
}
