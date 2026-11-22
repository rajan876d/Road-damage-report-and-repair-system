import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import LocationPicker from "../../components/LocationPicker";
import {
  createRoadReport,
  getReportedLocations,
  uploadRoadPhoto,
} from "../../services/issues";
import { createFacilityRequest } from "../../services/requests";

const fieldClassName =
  "report-field mt-2 min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950/40 px-3.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-60";
const labelClassName = "block text-sm font-medium text-slate-300";
const damageTypes = [
  { value: "pothole", label: "Pothole", icon: "pothole" },
  { value: "crack", label: "Road damage", icon: "damage" },
  { value: "waterlogging", label: "Water logging", icon: "water" },
  { value: "other", label: "Other", icon: "other" },
];
const damageSeverities = [
  { value: "small", label: "Small" },
  { value: "medium", label: "Medium" },
  { value: "large", label: "Large" },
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
    other: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12h8M12 8v8" />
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
  const [submissionMode, setSubmissionMode] = useState("damage");
  const [locationName, setLocationName] = useState("");
  const [locationNameStatus, setLocationNameStatus] = useState("");
  const [roadType, setRoadType] = useState("Local");
  const [nearBusRoute, setNearBusRoute] = useState(false);
  const [nearSchoolOrHospital, setNearSchoolOrHospital] = useState(false);
  const [damageType, setDamageType] = useState("");
  const [damageSeverity, setDamageSeverity] = useState("medium");
  const [requestType, setRequestType] = useState("zebra_crossing");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [location, setLocation] = useState(null);
  const [existingLocations, setExistingLocations] = useState([]);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isLocationNameEdited = useRef(false);
  const photoPreviewRef = useRef("");
  const photoInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    getReportedLocations()
      .then((locations) => {
        if (isMounted) setExistingLocations(locations);
      })
      .catch(() => {
        if (isMounted) setExistingLocations([]);
      });

    return () => {
      isMounted = false;
    };
  }, []);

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

    if (submissionMode === "damage" && !damageType) {
      setError("Please select a damage type.");
      return;
    }

    if (!locationName.trim()) {
      setError("Please enter a nearby location or landmark.");
      return;
    }

    if (!location) {
      setError("Please select a location on the map.");
      return;
    }

    if (photo && photo.size > 5 * 1024 * 1024) {
      setError("Choose an image smaller than 5 MB.");
      return;
    }

    setIsSubmitting(true);

    try {
      if (submissionMode === "request") {
        const result = await createFacilityRequest({
          requestType,
          description: description.trim(),
          locationName: locationName.trim(),
          location: { lat: Number(location.lat), lng: Number(location.lng) },
        });
        navigate("/my-requests", {
          state: { notice: result.message || "Your facility request has been submitted." },
        });
        return;
      }

      const uploadedPhoto = photo ? await uploadRoadPhoto(photo) : null;
      const result = await createRoadReport({
        locationName: locationName.trim(),
        roadType,
        nearBusRoute,
        nearSchoolOrHospital,
        damageType,
        damageSeverity,
        description: description.trim(),
        ...(uploadedPhoto ? { photo: uploadedPhoto.photo } : {}),
        location: { lat: Number(location.lat), lng: Number(location.lng) },
      });
      navigate("/my-reports", {
        state: { notice: result.message || "Your road report has been submitted." },
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to submit your report.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 text-slate-100">
      <header>
        <p className="text-xs font-bold tracking-[0.16em] text-blue-300">COMMUNITY PORTAL / REPORT ROAD</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          {submissionMode === "damage" ? "Report road damage" : "Request a new facility"}
        </h1>
      </header>

      <div className="report-mode-switch inline-flex rounded-xl border p-1" role="group" aria-label="Submission type">
        {[
          ["damage", "Report damage"],
          ["request", "Request new facility"],
        ].map(([mode, label]) => (
          <button
            aria-pressed={submissionMode === mode}
            className={`report-mode-button min-h-10 rounded-lg px-4 text-sm font-semibold transition ${
              submissionMode === mode
                ? "bg-blue-600 text-white"
                : ""
            }`}
            key={mode}
            onClick={() => {
              setSubmissionMode(mode);
              setError("");
              setLocationName("");
              setLocationNameStatus("");
              setLocation(null);
            }}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="report-card flex gap-3 rounded-lg border border-[#24334b] bg-[#121e31] px-4 py-3 text-xs leading-5 text-slate-300">
        <svg aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="9" />
          <path strokeLinecap="round" d="M12 11v5m0-8h.01" />
        </svg>
        <p>Fields marked * are required. Add a precise map location so the road issue can be found.</p>
      </div>
      {error && (
        <div className="report-error rounded-lg border border-rose-900 bg-rose-950/60 px-4 py-3 text-sm text-rose-200" role="alert">
          {error}
        </div>
      )}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="grid items-start gap-4 xl:grid-cols-[1.15fr_0.95fr]">
          <div className="space-y-4">
            {submissionMode === "request" ? (
              <section className="report-card space-y-4 rounded-xl border border-[#24334b] bg-[#121e31] p-4 sm:p-5">
                <fieldset className="space-y-2">
                  <legend className={`${labelClassName} text-xs`}>Request type *</legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {[
                      ["zebra_crossing", "Zebra crossing"],
                      ["traffic_light", "Traffic light"],
                      ["divider", "Divider"],
                    ].map(([value, label]) => (
                      <button
                        aria-pressed={requestType === value}
                        className={`min-h-12 rounded-lg border px-3 text-xs font-semibold transition ${
                          requestType === value
                            ? "border-blue-500 bg-blue-500/15 text-blue-200"
                            : "border-slate-700 text-slate-300 hover:border-slate-600"
                        }`}
                        key={value}
                        onClick={() => setRequestType(value)}
                        type="button"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className={labelClassName}>
                  Location name *
                  <input
                    className={fieldClassName}
                    maxLength={160}
                    onChange={(event) => {
                      isLocationNameEdited.current = true;
                      setLocationName(event.target.value);
                      setLocationNameStatus("Using your edited location name.");
                    }}
                    required
                    value={locationName}
                  />
                </label>
                <label className={labelClassName}>
                  Description <span className="font-normal text-slate-500">(optional)</span>
                  <textarea
                    className={`${fieldClassName} min-h-24 resize-y py-3`}
                    maxLength={1000}
                    onChange={(event) => setDescription(event.target.value)}
                    value={description}
                  />
                </label>
              </section>
            ) : (
            <>
            <section className="report-card space-y-4 rounded-xl border border-[#24334b] bg-[#121e31] p-4 sm:p-5">
              <div>
                <h2 className="text-base font-semibold text-slate-100">1. Describe the issue</h2>
              </div>
              <fieldset aria-required="true" className="space-y-2">
                <legend className={`${labelClassName} text-xs`}>Damage type *</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                  {damageTypes.map((type) => (
                    <button
                      aria-pressed={damageType === type.value}
                      className="report-choice flex min-h-[72px] min-w-0 items-center justify-center gap-2 rounded-lg border px-2 py-3 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                      key={type.value}
                      onClick={() => {
                        setDamageType(type.value);
                        setError("");
                      }}
                      type="button"
                    >
                      <ReportTypeIcon name={type.icon} />
                      <span className="text-xs font-semibold">{type.label}</span>
                      {damageType === type.value && <span aria-hidden="true" className="text-blue-300">✓</span>}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset className="space-y-2">
                <legend className={`${labelClassName} text-xs`}>Damage size *</legend>
                <div className="grid grid-cols-3 gap-2">
                  {damageSeverities.map((severity) => (
                    <button
                      aria-pressed={damageSeverity === severity.value}
                      className="report-choice min-h-10 rounded-lg border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                      key={severity.value}
                      onClick={() => setDamageSeverity(severity.value)}
                      type="button"
                    >
                      {severity.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className={labelClassName}>
                Description <span className="font-normal text-slate-500">(optional)</span>
                <textarea
                  className={`${fieldClassName} min-h-24 resize-y py-3`}
                  maxLength={1000}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe the damage or nearby landmarks"
                  value={description}
                />
              </label>
            </section>

            <section className="report-card space-y-4 rounded-xl border border-[#24334b] bg-[#121e31] p-4 sm:p-5">
              <div>
                <h2 className="text-base font-semibold text-slate-100">2. Add road details</h2>
              </div>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px]">
                <label className={labelClassName}>
                  Nearby location or landmark *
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
                  Road type *
                  <select className={fieldClassName} onChange={(event) => setRoadType(event.target.value)} value={roadType}>
                    <option value="Local">Local</option>
                    <option value="Main">Main</option>
                  </select>
                </label>
              </div>
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold text-slate-300">Nearby features (optional)</legend>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                  <input
                    checked={nearBusRoute}
                    className="report-check size-4 rounded border-slate-600 bg-slate-950 text-blue-500 focus:ring-blue-500"
                    onChange={(event) => setNearBusRoute(event.target.checked)}
                    type="checkbox"
                  />
                  Near a bus route
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
                  <input
                    checked={nearSchoolOrHospital}
                    className="report-check size-4 rounded border-slate-600 bg-slate-950 text-blue-500 focus:ring-blue-500"
                    onChange={(event) => setNearSchoolOrHospital(event.target.checked)}
                    type="checkbox"
                  />
                  Near a school or hospital
                </label>
              </fieldset>
              <div className="space-y-2">
                <label className={labelClassName} htmlFor="damage-photo">
                  Photo of damage <span className="font-normal text-slate-500">(optional, up to 5 MB)</span>
                </label>
                <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-4 py-5 text-center">
                  <label
                    className={`inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg bg-blue-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 hover:shadow-md ${isSubmitting ? "cursor-not-allowed opacity-50" : ""}`}
                    htmlFor="damage-photo"
                  >
                    {photo ? "Choose another file" : "Choose file"}
                  </label>
                  <input
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={isSubmitting}
                    id="damage-photo"
                    ref={photoInputRef}
                    onChange={(event) => {
                      const selectedPhoto = event.target.files?.[0] || null;
                      if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
                      photoPreviewRef.current = selectedPhoto ? URL.createObjectURL(selectedPhoto) : "";
                      setPhotoPreview(photoPreviewRef.current);
                      setPhoto(selectedPhoto);
                      setError("");
                    }}
                    type="file"
                  />
                  <span className="max-w-full truncate text-xs text-slate-600">
                    {photo ? photo.name : "JPG, PNG or WebP up to 5 MB"}
                  </span>
                </div>
                {photoPreview && (
                  <div className="report-preview flex items-start gap-3 rounded-lg border border-slate-700 p-2">
                    <img alt="Preview of the selected road damage" className="max-h-24 min-w-0 flex-1 rounded-md object-cover" src={photoPreview} />
                    <button
                      className="shrink-0 px-2 py-1 text-xs font-semibold text-rose-300 hover:text-rose-200 disabled:opacity-60"
                      disabled={isSubmitting}
                      onClick={() => {
                        if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
                        photoPreviewRef.current = "";
                        setPhotoPreview("");
                        setPhoto(null);
                        if (photoInputRef.current) photoInputRef.current.value = "";
                      }}
                      type="button"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>
            </section>
            </>
            )}
          </div>

          <section aria-labelledby="location-picker-title" className="report-card space-y-4 rounded-xl border border-[#24334b] bg-[#121e31] p-4 sm:p-5">
            <div>
              <h2 className="text-base font-semibold text-slate-100" id="location-picker-title">3. Pin the location</h2>
              {existingLocations.length > 0 && (
                <p className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                  <span className="existing-report-marker-key" aria-hidden="true"></span>
                  Red pins show locations that have already been reported.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300">Location on map *</p>
              <LocationPicker
                darkTheme
                existingLocations={existingLocations}
                onChange={(coordinates) => {
                  setLocation(coordinates);
                  isLocationNameEdited.current = false;
                  setLocationName(`Location near ${coordinates.lat.toFixed(5)}, ${coordinates.lng.toFixed(5)}`);
                  setLocationNameStatus("Looking up the selected area's name...");
                  setError("");
                }}
              />
              {locationNameStatus && (
                <p className="text-xs text-slate-400" aria-live="polite">{locationNameStatus}</p>
              )}
            </div>
            <div className="report-status flex items-start gap-3 rounded-lg border border-slate-700 bg-slate-950/30 px-3 py-3">
              <svg aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-blue-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              <div aria-live="polite">
                <p className="text-xs font-semibold text-slate-200">
                  {location ? "Location selected" : "No location selected"}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {location
                    ? `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`
                    : "Place a pin on the map to add coordinates to your report."}
                </p>
              </div>
            </div>
          </section>
        </div>

        <section className="report-card flex flex-col gap-4 rounded-xl border border-[#24334b] bg-[#121e31] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              {submissionMode === "damage" ? "Ready to send your report?" : "Ready to submit your request?"}
            </h2>
          </div>
          <div className="flex items-center gap-2 sm:shrink-0">
            <button
              className="report-cancel min-h-10 rounded-lg border border-slate-700 px-4 text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
              onClick={() => navigate(submissionMode === "damage" ? "/my-reports" : "/my-requests")}
              type="button"
            >
              Cancel
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={isSubmitting || !locationName.trim() || !location}
              type="submit"
            >
              {isSubmitting
                ? submissionMode === "damage" && photo
                  ? "Uploading photo and submitting..."
                  : "Submitting..."
                : submissionMode === "damage"
                  ? "Submit report"
                  : "Submit request"}
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
