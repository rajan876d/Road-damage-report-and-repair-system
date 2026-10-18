import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import LocationPicker from "../../components/LocationPicker";
import { createRoadReport } from "../../services/issues";

const fieldClassName =
  "mt-2 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:bg-slate-50";
const labelClassName = "block text-sm font-semibold text-slate-700";
const damageTypes = [
  { value: "pothole", label: "Pothole", icon: "pothole" },
  { value: "crack", label: "Road damage", icon: "damage" },
  { value: "waterlogging", label: "Water logging", icon: "water" },
];
function ReportTypeIcon({ name }) {
  const icons = {
    pothole: (
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    damage: (
      <>
        <path d="M10.3 3.8 2.7 17a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4m0 3h.01" />
      </>
    ),
    water: (
      <>
        <path d="M12 3C9 7 6 10.3 6 14a6 6 0 0 0 12 0c0-3.7-3-7-6-11Z" />
        <path d="M4 8c-.7 1-1 1.8-1 2.8M20 8c.7 1 1 1.8 1 2.8" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      className="size-8"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      {icons[name]}
    </svg>
  );
}

export default function Report() {
  const navigate = useNavigate();
  const [locationName, setLocationName] = useState("");
  const [locationNameStatus, setLocationNameStatus] = useState("");
  const [roadType, setRoadType] = useState("Local");
  const [nearBusRoute, setNearBusRoute] = useState(false);
  const [nearSchoolOrHospital, setNearSchoolOrHospital] = useState(false);
  const [damageType, setDamageType] = useState("pothole");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isLocationNameEdited = useRef(false);

  useEffect(() => {
    if (!location) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          format: "jsonv2",
          lat: String(location.lat),
          lon: String(location.lng),
          zoom: "18",
          addressdetails: "1",
        });
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?${params}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("The selected area's name could not be looked up.");
        }

        const result = await response.json();
        const address = result.address || {};
        const primaryName =
          address.road ||
          address.pedestrian ||
          address.neighbourhood ||
          result.name;
        const locality =
          address.suburb ||
          address.city ||
          address.town ||
          address.village;
        const generatedName = [primaryName, locality]
          .filter((part, index, parts) => part && parts.indexOf(part) === index)
          .join(", ");

        if (isLocationNameEdited.current) {
          setLocationNameStatus("Your edited location name was kept.");
        } else if (generatedName) {
          setLocationName(generatedName);
          setLocationNameStatus("Name suggested from the selected map area. You can edit it.");
        } else {
          setLocationNameStatus("No area name was found. You can enter one manually.");
        }
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setLocationNameStatus(
            requestError instanceof Error
              ? `${requestError.message} You can enter a name manually.`
              : "The selected area's name could not be looked up. You can enter one manually.",
          );
        }
      }
    }, 1000);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [location]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!locationName.trim()) {
      setError("Please enter a nearby location or landmark.");
      return;
    }

    if (!location) {
      setError("Please select a location on the map.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await createRoadReport({
        locationName: locationName.trim(),
        roadType,
        nearBusRoute,
        nearSchoolOrHospital,
        damageType,
        description: description.trim(),
        location: { lat: Number(location.lat), lng: Number(location.lng) },
      });
      navigate("/dashboard", {
        state: { notice: result.message || "Your road report has been submitted." },
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to submit your report.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-blue-700">HELP YOUR COMMUNITY</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Report road damage</h1>
        <p className="mt-2 text-sm text-slate-500">Tell us where the damage is and what you noticed.</p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:p-7">
        {error && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="min-w-0 space-y-5">
          <label className={labelClassName}>
            Nearby location or landmark
            <input
              className={fieldClassName}
              maxLength={160}
              onChange={(event) => {
                isLocationNameEdited.current = true;
                setLocationName(event.target.value);
                setLocationNameStatus("Using your edited location name.");
              }}
              placeholder="e.g. beside Patan Hospital"
              required
              value={locationName}
            />
          </label>
          <label className={labelClassName}>
            Road type
            <select className={fieldClassName} onChange={(event) => setRoadType(event.target.value)} value={roadType}>
              <option value="Local">Local</option>
              <option value="Main">Main</option>
            </select>
          </label>
          <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
            <legend className="px-1 text-sm font-semibold text-slate-700">Nearby features</legend>
            <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-600">
              <input
                checked={nearBusRoute}
                className="size-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                onChange={(event) => setNearBusRoute(event.target.checked)}
                type="checkbox"
              />
              Near a bus route
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-sm text-slate-600">
              <input
                checked={nearSchoolOrHospital}
                className="size-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                onChange={(event) => setNearSchoolOrHospital(event.target.checked)}
                type="checkbox"
              />
              Near a school or hospital
            </label>
          </fieldset>
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-slate-800">Type</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {damageTypes.map((type) => (
                <button
                  aria-pressed={damageType === type.value}
                  className={`flex min-h-28 min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border-2 px-3 py-4 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                    damageType === type.value
                      ? "border-blue-700 bg-blue-50 text-blue-800"
                      : "border-slate-300 bg-white text-slate-500 hover:border-blue-400 hover:bg-blue-50/50 hover:text-blue-800"
                  }`}
                  key={type.value}
                  onClick={() => {
                    setDamageType(type.value);
                  }}
                  type="button"
                >
                  <ReportTypeIcon name={type.icon} />
                  <span className="text-sm font-semibold">{type.label}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <label className={labelClassName}>
            Description <span className="font-normal text-slate-400">(optional)</span>
            <textarea
              className={`${fieldClassName} min-h-28 resize-y py-3`}
              maxLength={1000}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the damage or nearby landmarks"
              value={description}
            />
          </label>
          <section aria-labelledby="location-picker-title" className="space-y-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-700" id="location-picker-title">
                Location on map
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Click the map to mark where the road damage is located.
              </p>
            </div>
            <LocationPicker
              onChange={(coordinates) => {
                setLocation(coordinates);
                isLocationNameEdited.current = false;
                setLocationName(`Location near ${coordinates.lat.toFixed(5)}, ${coordinates.lng.toFixed(5)}`);
                setLocationNameStatus("Looking up the selected area's name...");
                setError("");
              }}
            />
            {locationNameStatus && (
              <p className="text-xs text-slate-500" aria-live="polite">{locationNameStatus}</p>
            )}
            {location ? (
              <p className="text-xs text-slate-500" aria-live="polite">
                Selected coordinates: {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
              </p>
            ) : (
              <p className="text-xs text-slate-500">No location selected.</p>
            )}
          </section>
          <button
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60"
            disabled={
              isSubmitting ||
              !locationName.trim() ||
              !location
            }
            type="submit"
          >
            {isSubmitting ? "Submitting report..." : "Submit report"}
          </button>
          </div>
        </form>
      </section>
    </div>
  );
}
