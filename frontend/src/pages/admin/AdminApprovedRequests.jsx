import { useEffect, useRef, useState } from "react";
import {
  getActiveRequests,
  updateFacilityRequestStatus,
} from "../../services/requests";

const requestLabels = {
  zebra_crossing: "Zebra crossing",
  traffic_light: "Traffic light",
  divider: "Divider",
};

const statusLabels = {
  approved: "Approved",
  in_progress: "In progress",
};

export default function AdminApprovedRequests({ embedded = false }) {
  const [groups, setGroups] = useState([]);
  const [completionGroup, setCompletionGroup] = useState(null);
  const [completionNote, setCompletionNote] = useState("");
  const [completionImage, setCompletionImage] = useState(null);
  const completionImageInput = useRef(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  const loadGroups = async () => {
    setGroups(await getActiveRequests());
  };
  const completionTarget = groups.find(
    (group) => group.items[0]?._id === completionGroup,
  );

  useEffect(() => {
    let active = true;
    getActiveRequests()
      .then((items) => active && setGroups(items))
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load approved requests.");
        }
      })
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const completeGroup = async (event, group) => {
    event.preventDefault();
    const request = group.items.find((item) => ["approved", "in_progress"].includes(item.status));
    if (!request) return;

    if (completionImage && completionImage.size > 5 * 1024 * 1024) {
      setError("Choose an image no larger than 5 MB.");
      return;
    }

    setUpdating(request._id);
    setError("");
    setNotice("");
    try {
      await updateFacilityRequestStatus(
        request._id,
        "completed",
        completionNote,
        completionImage,
      );
      await loadGroups();
      setCompletionGroup(null);
      setCompletionNote("");
      setCompletionImage(null);
      setNotice("Request group completed.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to complete request.");
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="space-y-5">
      {!embedded && (
        <header>
          <p className="text-xs font-bold tracking-[0.16em] text-indigo-700">ADMIN WORKFLOW</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Approved requests</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Work starts when a request is approved. Record completed installations here.
          </p>
        </header>
      )}

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{error}</div>}
      {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{notice}</div>}

      {isLoading ? (
        <p className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Loading approved requests...</p>
      ) : groups.length ? (
        <section aria-label="Approved and in-progress facility request groups" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => {
            const groupId = group.items[0]?._id;
            const locationNames = [...new Set(group.items.map((item) => item.locationName).filter(Boolean))];

            return (
              <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" key={groupId}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-900">{requestLabels[group.requestType] || group.requestType}</h2>
                    <p className="mt-1 text-sm text-slate-600">{locationNames.join(", ") || "Location not provided"}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-800">
                    {group.count} request{group.count === 1 ? "" : "s"}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700" key={item._id}>
                      {statusLabels[item.status]}
                    </span>
                  ))}
                </div>
                {group.items.some((item) => item.description) && (
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-5 text-slate-600">
                    {group.items.map((item) => item.description).filter(Boolean).join("\n")}
                  </p>
                )}
                <p className="mt-3 text-xs text-slate-600">
                  <span className="font-semibold text-slate-800">Reported by:</span>{" "}
                  {[...new Set(
                    group.items
                      .map((item) => typeof item.reportedBy === "object" ? item.reportedBy?.name : "")
                      .filter(Boolean),
                  )].join(", ") || `${group.count} reporter${group.count === 1 ? "" : "s"}`}
                </p>
                <div className="mt-4 flex flex-wrap justify-end gap-2">
                  <button
                    className="min-h-9 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white disabled:opacity-60"
                    disabled={updating !== null}
                    onClick={() => {
                      setCompletionGroup(groupId);
                      setCompletionNote("");
                      setCompletionImage(null);
                      setError("");
                    }}
                    type="button"
                  >
                    Complete work
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <h2 className="text-base font-semibold text-slate-800">No approved requests to action</h2>
          <p className="mt-2 text-sm text-slate-500">Approved and in-progress groups will appear here.</p>
        </section>
      )}
      {completionTarget && (
        <div className="fixed inset-0 z-[1100] grid place-items-center bg-slate-950/50 p-4">
          <button
            aria-label="Close completion dialog"
            className="absolute inset-0 cursor-default"
            disabled={updating !== null}
            onClick={() => setCompletionGroup(null)}
            type="button"
          />
          <section
            aria-labelledby="complete-work-title"
            aria-modal="true"
            className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
            role="dialog"
          >
            <header className="mb-5">
              <h2 className="text-lg font-bold text-slate-900" id="complete-work-title">Complete work</h2>
              <p className="mt-1 text-sm text-slate-600">
                Add an optional completion note and photo for {requestLabels[completionTarget.requestType] || completionTarget.requestType}.
              </p>
            </header>
            {error && (
              <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
                {error}
              </div>
            )}
            <form className="space-y-4" onSubmit={(event) => completeGroup(event, completionTarget)}>
              <label className="block text-xs font-semibold text-slate-700">
                Completion note <span className="font-normal text-slate-500">(optional)</span>
                <textarea
                  className="mt-1 min-h-20 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-indigo-400"
                  maxLength={1000}
                  onChange={(event) => setCompletionNote(event.target.value)}
                  value={completionNote}
                />
              </label>
              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Completion image <span className="font-normal text-slate-500">(optional)</span>
                </p>
                <input
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  disabled={updating !== null}
                  onChange={(event) => {
                    setCompletionImage(event.target.files?.[0] ?? null);
                    event.target.value = "";
                  }}
                  ref={completionImageInput}
                  type="file"
                />
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <button
                    className="min-h-9 rounded-lg border border-indigo-200 bg-white px-3 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-50 disabled:opacity-60"
                    disabled={updating !== null}
                    onClick={() => completionImageInput.current?.click()}
                    type="button"
                  >
                    Upload image
                  </button>
                  <span className="text-xs text-slate-500">
                    {completionImage?.name || "No image selected"}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  JPG, PNG, or WebP; maximum 5 MB. The image uploads when you submit.
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 disabled:opacity-60"
                  disabled={updating !== null}
                  onClick={() => setCompletionGroup(null)}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="min-h-9 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white disabled:opacity-60"
                  disabled={updating !== null}
                  type="submit"
                >
                  {updating ? "Submitting..." : "Submit"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
