import { useEffect, useState } from "react";
import { getCompletedIssues } from "../../services/issues";
import PhotoPreviewModal from "../../components/PhotoPreviewModal";

const DAMAGE_TYPE_LABELS = {
  pothole: "Pothole",
  crack: "Cracks",
  broken_edge: "Broken edge",
  waterlogging: "Water logging",
  zebra_crossing: "Zebra crossing",
  traffic_sign: "Traffic sign",
  footpath: "Footpath",
  divider: "Divider",
  other: "Other",
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? "Date unavailable"
    : parsedDate.toLocaleString();
};

const getDamageTypeLabel = (issue) =>
  DAMAGE_TYPE_LABELS[issue.otherType] ||
  DAMAGE_TYPE_LABELS[issue.damageType] ||
  issue.damageType ||
  "Road issue";

export default function AdminCompleted() {
  const [issues, setIssues] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState(null);

  useEffect(() => {
    let isMounted = true;

    getCompletedIssues()
      .then((completedIssues) => {
        if (isMounted) setIssues(completedIssues);
      })
      .catch((requestError) => {
        if (isMounted) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load completed work.",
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-indigo-700">
            ADMIN REVIEW
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Completed work
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Review road damage reports that have been marked as fixed.
          </p>
        </div>
        {!isLoading && (
          <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
            {issues.length} {issues.length === 1 ? "completed report" : "completed reports"}
          </span>
        )}
      </header>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
          {error}
        </div>
      )}

      {isLoading ? (
        <div aria-live="polite" className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center text-sm font-medium text-slate-500">
          Loading completed work...
        </div>
      ) : issues.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
          <h2 className="text-base font-semibold text-slate-800">No completed work yet</h2>
          <p className="mt-2 text-sm text-slate-500">
            Reports marked as done will appear here.
          </p>
        </div>
      ) : (
        <section
          aria-label="Completed road damage reports"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          {issues.map((issue) => (
            <article
              className="flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              key={issue._id}
            >
              <div className="flex flex-1 flex-col p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold capitalize text-slate-900">
                        {getDamageTypeLabel(issue)}
                      </h2>
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-900">
                        Fixed
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-slate-700">
                      {issue.locationName || "Location not provided"}
                    </p>
                  </div>
                  <p className="text-xs text-slate-500">
                    Completed {formatDate(issue.fixedAt)}
                  </p>
                </div>

                {issue.description && (
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                    {issue.description}
                  </p>
                )}
                {issue.repairNote && (
                  <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
                    <p className="text-[11px] font-semibold text-emerald-800">Repair note</p>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-emerald-900">
                      {issue.repairNote}
                    </p>
                  </div>
                )}
                {issue.feedbacks?.length > 0 && (
                  <section className="mt-4 border-t border-slate-100 pt-3">
                    <h3 className="text-xs font-semibold text-slate-700">User replies</h3>
                    <div className="mt-2 space-y-2">
                      {issue.feedbacks.map((feedback) => (
                        <article
                          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                          key={`${issue._id}-${feedback.user?._id ?? feedback.submittedAt}`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold text-slate-800">
                              {feedback.user?.name || "Reporter"}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {formatDate(feedback.submittedAt)}
                            </p>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-xs leading-5 text-slate-600">
                            {feedback.comment}
                          </p>
                        </article>
                      ))}
                    </div>
                  </section>
                )}

                <div className="mt-4 grid gap-3 border-t border-slate-100 pt-3 text-sm sm:grid-cols-4">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Reports</p>
                    <p className="mt-0.5 font-semibold text-slate-800">{issue.reportCount ?? 1}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Reported by</p>
                    <p className="mt-0.5 truncate font-semibold text-slate-800" title={
                      [...new Set((issue.reporters ?? []).map((reporter) => reporter?.name).filter(Boolean))].join(", ")
                    }>
                      {[...new Set((issue.reporters ?? []).map((reporter) => reporter?.name).filter(Boolean))].join(", ") || "Unknown reporter"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Road</p>
                    <p className="mt-0.5 font-semibold text-slate-800">{issue.roadType || "Local"}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Damage size</p>
                    <p className="mt-0.5 font-semibold capitalize text-slate-800">{issue.damageSeverity || "Medium"}</p>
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

                <div className="mt-auto flex gap-3 border-t border-slate-100 pt-3">
                  {issue.photo && (
                    <button
                      className="inline-flex min-h-9 items-center rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                      onClick={() =>
                        setPreviewPhoto({
                          src: issue.photo,
                          alt: "Original road damage report",
                          title: "Report photo",
                        })
                      }
                      type="button"
                    >
                      Report image
                    </button>
                  )}
                  {issue.completionPhoto && (
                    <button
                      className="inline-flex min-h-9 items-center rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                      onClick={() =>
                        setPreviewPhoto({
                          src: issue.completionPhoto,
                          alt: "Finished road after repair",
                          title: "Finished road photo",
                        })
                      }
                      type="button"
                    >
                      Finished image
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </section>
      )}
      <PhotoPreviewModal photo={previewPhoto} onClose={() => setPreviewPhoto(null)} />
    </div>
  );
}
