import { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ImagePlus,
  MapPin,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import LocationPicker from "../../components/LocationPicker";
import {
  createRoadReport,
  getReportedLocations,
  uploadRoadPhoto,
} from "../../services/issues";
import { createFacilityRequest } from "../../services/requests";

const fieldClassName =
  "mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-500/10 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500";
const labelClassName = "block text-sm font-semibold text-slate-700 dark:text-slate-200";
const damageTypes = [
  { value: "pothole", label: "Pothole", icon: "pothole" },
  { value: "crack", label: "Cracks", icon: "damage" },
  { value: "broken_edge", label: "Broken edge", icon: "edge" },
  { value: "waterlogging", label: "Water logging", icon: "water" },
  { value: "other", label: "Other", icon: "other" },
];
const damageSeverities = [
  { value: "small", label: "Small", helper: "Smaller than a shoe" },
  { value: "medium", label: "Medium", helper: "About the size of a tyre" },
  { value: "large", label: "Large", helper: "Blocks a lane" },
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
        <path d="m10.3 3.8-7.6 13.2a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 3.8a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4m0 3h.01" />
      </>
    ),
    edge: (
      <>
        <path d="M4 20V4h6v9h10v7H4Z" />
        <path d="m10 4 3 3-3 3" />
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
      className="h-7 w-7"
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

function ProgressIndicator({ steps }) {
  const currentStep = steps.findIndex((step) => !step.complete);

  return (
    <ol aria-label="Report progress" className="grid grid-cols-3">
      {steps.map((step, index) => {
        const isCurrent = currentStep === index || currentStep === -1 && index === steps.length - 1;
        return (
          <li
            aria-current={isCurrent ? "step" : undefined}
            className={`flex min-w-0 items-center gap-2 border-b-2 pb-3 ${
              step.complete
                ? "border-blue-600 text-blue-800 dark:text-blue-200"
                : isCurrent
                  ? "border-blue-300 text-slate-900 dark:text-slate-100"
                  : "border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400"
            } ${index < steps.length - 1 ? "mr-3 sm:mr-5" : ""}`}
            key={step.label}
          >
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
              step.complete
                ? "bg-blue-700 text-white"
                : isCurrent
                  ? "border-2 border-blue-600 bg-white text-blue-700 dark:bg-slate-900 dark:text-blue-300"
                  : "border border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
            }`}>
              {step.complete ? <Check aria-hidden="true" className="h-4 w-4" /> : index + 1}
            </span>
            <span className="min-w-0 truncate text-sm font-semibold">{step.label}</span>
          </li>
        );
      })}
    </ol>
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
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [confirmedIssueId, setConfirmedIssueId] = useState("");
  const [success, setSuccess] = useState(null);
  const [locationPickerKey, setLocationPickerKey] = useState(0);
  const isLocationNameEdited = useRef(false);
  const photoPreviewRef = useRef("");
  const photoInputRef = useRef(null);
  const cameraInputRef = useRef(null);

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
      .catch((requestError) => {
        if (isMounted) {
          setError(
            requestError instanceof Error
              ? `Existing reports could not be loaded: ${requestError.message}`
              : "Existing reports could not be loaded.",
          );
        }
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
          "accept-language": "en",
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
          setLocationNameStatus("Address suggested from the map. You can edit it.");
        } else {
          setLocationNameStatus("No nearby address was found. Enter a landmark manually.");
        }
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setLocationNameStatus(
            requestError instanceof Error
              ? `${requestError.message} You can enter a landmark manually.`
              : "The selected area's name could not be looked up. You can enter a landmark manually.",
          );
        }
      }
    }, 500);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [location]);

  const updatePhoto = (file) => {
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Choose an image no larger than 5 MB.");
      return;
    }

    if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
    photoPreviewRef.current = URL.createObjectURL(file);
    setPhotoPreview(photoPreviewRef.current);
    setPhoto(file);
    setError("");
  };

  const removePhoto = () => {
    if (photoPreviewRef.current) URL.revokeObjectURL(photoPreviewRef.current);
    photoPreviewRef.current = "";
    setPhotoPreview("");
    setPhoto(null);
    if (photoInputRef.current) photoInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  const handleLocationChange = (coordinates) => {
    setLocation(coordinates);
    setConfirmedIssueId("");
    isLocationNameEdited.current = false;
    setLocationNameStatus("Looking up the selected address...");
    setError("");
  };

  const handleConfirmExisting = (issue) => {
    if (!issue.locationName || !issue.damageType) {
      setError("This report cannot be confirmed because its details are incomplete.");
      return;
    }

    setLocation(issue.location);
    setLocationName(issue.locationName);
    isLocationNameEdited.current = true;
    setLocationNameStatus("Using the location name from the existing report.");
    setDamageType(issue.damageType);
    setDamageSeverity(issue.damageSeverity || "medium");
    setConfirmedIssueId(issue._id);
    setError("");
  };

  const resetForAnotherReport = () => {
    removePhoto();
    setSubmissionMode("damage");
    setLocationName("");
    setLocationNameStatus("");
    setRoadType("Local");
    setNearBusRoute(false);
    setNearSchoolOrHospital(false);
    setDamageType("");
    setDamageSeverity("medium");
    setRequestType("zebra_crossing");
    setDescription("");
    setLocation(null);
    setConfirmedIssueId("");
    setError("");
    setSuccess(null);
    isLocationNameEdited.current = false;
    setLocationPickerKey((key) => key + 1);
  };

  const handleTabChange = (mode) => {
    setSubmissionMode(mode);
    setError("");
    setLocationName("");
    setLocationNameStatus("");
    setLocation(null);
    setConfirmedIssueId("");
    isLocationNameEdited.current = false;
    setLocationPickerKey((key) => key + 1);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (submissionMode === "damage" && !damageType) {
      setError("Choose a damage type to continue.");
      return;
    }
    if (!location) {
      setError("Pin a location on the map to continue.");
      return;
    }
    if (!locationName.trim()) {
      setError("Add a nearby landmark or location name.");
      return;
    }
    if (submissionMode === "damage" && !roadType) {
      setError("Choose a road type to continue.");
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
        setSuccess({
          title: "Facility request submitted",
          message: result.message || "Your facility request has been submitted.",
          reference: result.request?._id,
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
      setSuccess({
        title: result.merged ? "Thanks for confirming this report" : "Report submitted successfully",
        message: result.merged
          ? "Your confirmation was added to the existing road report."
          : "Thank you for helping improve road safety in your community.",
        reference: result.issue?._id,
      });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to submit your report.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepLabels = submissionMode === "damage"
    ? ["Pin the location", "Describe the issue", "Add details & photo"]
    : ["Pin the location", "Choose a facility", "Add details"];
  const progressSteps = [
    { label: stepLabels[0], complete: Boolean(location && locationName.trim()) },
    { label: stepLabels[1], complete: submissionMode === "damage" ? Boolean(damageType) : Boolean(requestType) },
    { label: stepLabels[2], complete: submissionMode === "damage" ? Boolean(roadType) : Boolean(description.trim()) },
  ];
  const submitDisabledReason = isSubmitting
    ? "Submitting…"
    : !location
      ? "Pin a location to submit"
      : !locationName.trim()
        ? "Add a nearby landmark"
        : submissionMode === "damage" && !damageType
          ? "Choose a damage type"
          : "";

  if (success) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:px-10" role="status">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200">
          <CheckCircle2 aria-hidden="true" className="h-9 w-9" />
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{success.title}</h1>
        <p className="mt-3 text-base leading-7 text-slate-600 dark:text-slate-300">{success.message}</p>
        <div className="mx-auto mt-6 max-w-md rounded-xl bg-slate-50 px-4 py-4 dark:bg-slate-800">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Reference number</p>
          <p className="mt-1 break-all font-mono text-base font-bold text-slate-900 dark:text-white">
            {success.reference || "Not provided"}
          </p>
        </div>
        <button
          className="mt-8 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          onClick={resetForAnotherReport}
          type="button"
        >
          <MapPin aria-hidden="true" className="h-5 w-5" />
          Report another
        </button>
      </section>
    );
  }

  return (
    <div className="report-form-page mx-auto max-w-[1440px] pb-32 text-slate-900 dark:text-slate-100">
      <header className="mb-6">
        <p className="text-sm font-bold tracking-[0.12em] text-blue-700 dark:text-blue-300">
          COMMUNITY PORTAL / REPORT ROAD
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
          {submissionMode === "damage" ? "Report road damage" : "Request a new facility"}
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-7 text-slate-600 dark:text-slate-300">
          {submissionMode === "damage"
            ? "Pin the location, describe the issue, and share details to help your community."
            : "Tell us where a new road facility would make your community safer."}
        </p>
      </header>

      <div className="mb-6 inline-flex min-h-12 flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-900" role="tablist" aria-label="Submission type">
        {[
          ["damage", "Report damage"],
          ["request", "Request new facility"],
        ].map(([mode, label]) => (
          <button
            aria-selected={submissionMode === mode}
            className={`min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              submissionMode === mode
                ? "bg-blue-700 text-white shadow-sm"
                : "text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            }`}
            key={mode}
            onClick={() => handleTabChange(mode)}
            role="tab"
            type="button"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mb-7">
        <ProgressIndicator steps={progressSteps} />
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)] xl:gap-10">
          <section aria-labelledby="location-step-title" className="min-w-0 xl:sticky xl:top-20">
            <div className="mb-4 border-b border-slate-200 pb-4 dark:border-slate-700">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-blue-700 dark:text-blue-300">Step 1</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white" id="location-step-title">Pin the location</h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Search or click the map to place a pin. Drag it to fine-tune the position.
              </p>
            </div>
            <LocationPicker
              key={locationPickerKey}
              existingLocations={existingLocations}
              isDamageReport={submissionMode === "damage"}
              onChange={handleLocationChange}
              onConfirmExisting={handleConfirmExisting}
            />
            {location && (
              <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-900">
                <p className="flex items-start gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <MapPin aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-300" />
                  <span>{locationName || "Looking up the address…"}</span>
                </p>
                <p className="mt-1 pl-7 font-mono text-sm text-slate-600 dark:text-slate-300" aria-live="polite">
                  {location.lat.toFixed(6)}, {location.lng.toFixed(6)}
                </p>
                {locationNameStatus && (
                  <p className="mt-1 pl-7 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">{locationNameStatus}</p>
                )}
              </div>
            )}
            <label className={`${labelClassName} mt-4`} htmlFor="nearby-landmark">
              Nearby landmark <span className="text-rose-700 dark:text-rose-300">*</span>
              <input
                className={fieldClassName}
                id="nearby-landmark"
                maxLength={160}
                onChange={(event) => {
                  isLocationNameEdited.current = true;
                  setLocationName(event.target.value);
                  setLocationNameStatus("Using your edited location name.");
                  if (confirmedIssueId) setConfirmedIssueId("");
                }}
                placeholder="Suggested from the selected address"
                value={locationName}
              />
            </label>
            {confirmedIssueId && (
              <p className="mt-3 rounded-xl bg-blue-50 px-4 py-3 text-sm font-medium leading-6 text-blue-900 dark:bg-blue-950/60 dark:text-blue-100" role="status">
                This will be added to the existing report when you submit.
              </p>
            )}
          </section>

          <div className="min-w-0">
            <section aria-labelledby="issue-step-title" className="border-b border-slate-200 pb-7 dark:border-slate-700">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-blue-700 dark:text-blue-300">Step 2</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white" id="issue-step-title">
                {submissionMode === "damage" ? "Describe the issue" : "Choose a facility"}
              </h2>
              {submissionMode === "damage" ? (
                <div className="mt-5 space-y-6">
                  <fieldset>
                    <legend className={`${labelClassName} mb-3`}>
                      Damage type <span className="text-rose-700 dark:text-rose-300">*</span>
                    </legend>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {damageTypes.map((type) => {
                        const selected = damageType === type.value ||
                          (type.value === "other" && Boolean(damageType) && !damageTypes.some((item) => item.value === damageType));
                        return (
                          <button
                            aria-pressed={selected}
                            className={`relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border p-3 text-center text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
                              selected
                                ? "border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-600 dark:bg-blue-950/50 dark:text-blue-100"
                                : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:bg-slate-800"
                            }`}
                            key={type.value}
                            onClick={() => {
                              setDamageType(type.value);
                              setConfirmedIssueId("");
                              setError("");
                            }}
                            type="button"
                          >
                            <ReportTypeIcon name={type.icon} />
                            <span>{type.label}</span>
                            {selected && <Check aria-hidden="true" className="absolute right-2 top-2 h-4 w-4 text-blue-700 dark:text-blue-300" />}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend className={`${labelClassName} mb-3`}>
                      Damage size <span className="text-rose-700 dark:text-rose-300">*</span>
                    </legend>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {damageSeverities.map((severity) => (
                        <button
                          aria-pressed={damageSeverity === severity.value}
                          className={`flex min-h-20 flex-col items-start justify-center rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950 ${
                            damageSeverity === severity.value
                              ? "border-blue-600 bg-blue-50 dark:bg-blue-950/50"
                              : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-blue-700 dark:hover:bg-slate-800"
                          }`}
                          key={severity.value}
                          onClick={() => setDamageSeverity(severity.value)}
                          type="button"
                        >
                          <span className="text-sm font-bold text-slate-900 dark:text-white">{severity.label}</span>
                          <span className="mt-1 text-sm text-slate-600 dark:text-slate-300">{severity.helper}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <label className={labelClassName} htmlFor="issue-description">
                    Description <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
                    <textarea
                      className={`${fieldClassName} min-h-28 resize-y py-3`}
                      id="issue-description"
                      maxLength={1000}
                      onChange={(event) => setDescription(event.target.value)}
                      placeholder="What should the repair team know about this issue?"
                      value={description}
                    />
                  </label>
                </div>
              ) : (
                <fieldset className="mt-5">
                  <legend className={`${labelClassName} mb-3`}>Request type</legend>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {[
                      ["zebra_crossing", "Zebra crossing"],
                      ["traffic_light", "Traffic light"],
                      ["divider", "Divider"],
                    ].map(([value, label]) => (
                      <button
                        aria-pressed={requestType === value}
                        className={`min-h-16 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                          requestType === value
                            ? "border-blue-600 bg-blue-50 text-blue-900 dark:bg-blue-950/50 dark:text-blue-100"
                            : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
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
              )}
            </section>

            <section aria-labelledby="details-step-title" className="pt-7">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-blue-700 dark:text-blue-300">Step 3</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white" id="details-step-title">
                {submissionMode === "damage" ? "Add details & photo" : "Add request details"}
              </h2>
              {submissionMode === "damage" ? (
                <div className="mt-5 space-y-6">
                  <label className={labelClassName} htmlFor="road-type">
                    Road type <span className="text-rose-700 dark:text-rose-300">*</span>
                    <select
                      className={fieldClassName}
                      id="road-type"
                      onChange={(event) => setRoadType(event.target.value)}
                      value={roadType}
                    >
                      <option value="Local">Local</option>
                      <option value="Main">Main road</option>
                      <option value="Highway">Highway</option>
                    </select>
                  </label>

                  <fieldset>
                    <legend className={`${labelClassName} mb-3`}>Nearby features <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span></legend>
                    <div className="flex flex-wrap gap-2">
                      {[
                        ["bus", "Near a bus route", nearBusRoute, setNearBusRoute],
                        ["school", "Near a school or hospital", nearSchoolOrHospital, setNearSchoolOrHospital],
                      ].map(([key, label, active, setActive]) => (
                        <button
                          aria-pressed={active}
                          className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                            active
                              ? "border-blue-600 bg-blue-50 text-blue-900 dark:bg-blue-950/50 dark:text-blue-100"
                              : "border-slate-300 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                          }`}
                          key={key}
                          onClick={() => setActive((value) => !value)}
                          type="button"
                        >
                          {active && <Check aria-hidden="true" className="mr-1 inline h-4 w-4" />}
                          {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div>
                    <p className={`${labelClassName} mb-3`}>Photo <span className="font-normal text-slate-500 dark:text-slate-400">(optional, JPG/PNG/WebP up to 5 MB)</span></p>
                    <div
                      className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors sm:p-7 ${
                        isDraggingPhoto
                          ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40"
                          : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900"
                      }`}
                      onDragLeave={() => setIsDraggingPhoto(false)}
                      onDragOver={(event) => {
                        event.preventDefault();
                        setIsDraggingPhoto(true);
                      }}
                      onDrop={(event) => {
                        event.preventDefault();
                        setIsDraggingPhoto(false);
                        updatePhoto(event.dataTransfer.files?.[0]);
                      }}
                    >
                      <ImagePlus aria-hidden="true" className="mx-auto h-8 w-8 text-blue-700 dark:text-blue-300" />
                      <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        Drop a photo here, or choose an image
                      </p>
                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        <button
                          className="min-h-11 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                          onClick={() => photoInputRef.current?.click()}
                          type="button"
                        >
                          Choose image
                        </button>
                        <button
                          className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800 sm:hidden"
                          onClick={() => cameraInputRef.current?.click()}
                          type="button"
                        >
                          Take photo
                        </button>
                      </div>
                      <input
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={isSubmitting}
                        onChange={(event) => {
                          updatePhoto(event.target.files?.[0]);
                          event.target.value = "";
                        }}
                        ref={photoInputRef}
                        type="file"
                      />
                      <input
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        className="sr-only"
                        disabled={isSubmitting}
                        onChange={(event) => {
                          updatePhoto(event.target.files?.[0]);
                          event.target.value = "";
                        }}
                        ref={cameraInputRef}
                        type="file"
                      />
                    </div>
                    {photo && (
                      <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                        <img
                          alt="Preview of the selected road damage"
                          className="h-20 w-24 rounded-lg object-cover"
                          src={photoPreview}
                        />
                        <p className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700 dark:text-slate-200">{photo.name}</p>
                        <button
                          aria-label="Remove selected photo"
                          className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-950 dark:hover:text-rose-200"
                          disabled={isSubmitting}
                          onClick={removePhoto}
                          type="button"
                        >
                          <X aria-hidden="true" className="h-5 w-5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <label className={`${labelClassName} mt-5`} htmlFor="request-description">
                  Description <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
                  <textarea
                    className={`${fieldClassName} min-h-28 resize-y py-3`}
                    id="request-description"
                    maxLength={1000}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Explain why this facility is needed here."
                    value={description}
                  />
                </label>
              )}
            </section>
          </div>
        </div>

        <div className="sticky bottom-0 z-20 mt-8 -mx-4 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.06)] backdrop-blur dark:border-slate-700 dark:bg-slate-950/95 sm:-mx-7 sm:px-7 lg:-mx-9 lg:px-9">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <MapPin aria-hidden="true" className="h-5 w-5 shrink-0 text-blue-700 dark:text-blue-300" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300" aria-live="polite">
                {submitDisabledReason || "Your report is ready to submit."}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                onClick={() => navigate(submissionMode === "damage" ? "/my-reports" : "/my-requests")}
                type="button"
              >
                Cancel
              </button>
              <button
                className="min-h-11 rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-400 dark:focus-visible:ring-offset-slate-950"
                disabled={Boolean(submitDisabledReason)}
                type="submit"
              >
                {isSubmitting
                  ? photo && submissionMode === "damage" ? "Uploading & submitting…" : "Submitting…"
                  : submissionMode === "damage" ? "Submit report" : "Submit request"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
