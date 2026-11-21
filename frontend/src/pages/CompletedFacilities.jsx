import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { getCompletedFacilityRequests } from "../services/requests";

const requestLabels = {
  zebra_crossing: "Zebra crossing",
  traffic_light: "Traffic light",
  divider: "Divider",
};

const formatDate = (date) => {
  if (!date) return "Date unavailable";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? "Date unavailable" : parsedDate.toLocaleDateString();
};

export default function CompletedFacilities() {
  const { user } = useOutletContext() || {};
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getCompletedFacilityRequests()
      .then((items) => active && setRequests(items))
      .catch((requestError) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Unable to load completed facilities.");
        }
      })
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-7">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Community improvements</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Completed facilities</h1>
            <p className="mt-2 text-sm text-slate-600">Facility requests completed in your community.</p>
          </div>
          <Link
            className="text-sm font-semibold text-blue-700 hover:text-blue-900"
            to={user ? "/report" : "/login"}
          >
            {user ? "Back to reports" : "Sign in"}
          </Link>
        </header>

        {error && <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{error}</div>}
        {isLoading ? (
          <p className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">Loading completed facilities...</p>
        ) : requests.length ? (
          <section aria-label="Completed facilities" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {requests.map((request) => (
              <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm" key={request._id}>
                {request.completionImage ? (
                  <img
                    alt={`${requestLabels[request.requestType] || "Facility"} completed at ${request.locationName}`}
                    className="h-52 w-full bg-slate-100 object-cover"
                    loading="lazy"
                    src={request.completionImage}
                  />
                ) : (
                  <div className="grid h-40 place-items-center bg-slate-100 text-sm text-slate-500">No completion image</div>
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-bold text-slate-900">{requestLabels[request.requestType] || request.requestType}</h2>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">Completed</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{request.locationName}</p>
                  <p className="mt-2 text-xs text-slate-500">Completed {formatDate(request.completedAt)}</p>
                  {request.completionNote && (
                    <p className="mt-3 whitespace-pre-wrap border-t border-slate-100 pt-3 text-sm leading-5 text-slate-600">{request.completionNote}</p>
                  )}
                </div>
              </article>
            ))}
          </section>
        ) : (
          <section className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
            <h2 className="font-semibold text-slate-800">No completed facilities yet</h2>
            <p className="mt-2 text-sm text-slate-500">Completed facility requests will be listed here.</p>
          </section>
        )}
      </div>
    </main>
  );
}
