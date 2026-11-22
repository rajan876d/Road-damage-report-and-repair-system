import { useEffect, useRef, useState } from "react";
import {
  LocateFixed,
  Search,
} from "lucide-react";
import { Icon } from "leaflet";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import reportMarkerIcon from "./reportMarker";
import existingReportPin from "../assets/existing-report-pin.svg";
import "leaflet/dist/leaflet.css";

const kathmandu = [27.7172, 85.324];
const kathmanduBounds = [[27.64, 85.25], [27.78, 85.42]];
const fieldClassName =
  "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:ring-4 focus-visible:ring-blue-500/10 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500";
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

const existingReportIcon = new Icon({
  iconUrl: existingReportPin,
  iconSize: [40, 52],
  iconAnchor: [20, 52],
});

function MapClickHandler({ onChange }) {
  useMapEvents({
    click(event) {
      onChange({
        lat: event.latlng.lat,
        lng: event.latlng.lng,
      });
    },
  });

  return null;
}

function FlyToLocation({ location }) {
  const map = useMap();

  useEffect(() => {
    if (location) {
      map.flyTo([location.lat, location.lng], 16);
    }
  }, [location, map]);

  return null;
}

const getReportedAge = (createdAt) => {
  const timestamp = new Date(createdAt).getTime();
  if (!Number.isFinite(timestamp)) return "Reported date unavailable";
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86400000));
  return days === 0 ? "Reported today" : `Reported ${days} days ago`;
};

const getDamageLabel = (issue) =>
  damageTypeLabels[issue.otherType] ||
  damageTypeLabels[issue.damageType] ||
  issue.damageType ||
  "Road damage";

export default function LocationPicker({
  onChange,
  onConfirmExisting,
  existingLocations = [],
  isDamageReport = true,
}) {
  const [location, setLocation] = useState(null);
  const [mapFocus, setMapFocus] = useState(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [isResultsOpen, setIsResultsOpen] = useState(false);
  const skipNextSearch = useRef(false);

  const handleMapClick = (coordinates) => {
    setLocation(coordinates);
    onChange(coordinates);
  };

  useEffect(() => {
    if (skipNextSearch.current) {
      skipNextSearch.current = false;
      return undefined;
    }

    const searchText = query.trim();
    if (searchText.length < 3) {
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      setSearchMessage("");

      try {
        const params = new URLSearchParams({
          format: "jsonv2",
          q: searchText,
          limit: "8",
          viewbox: "85.25,27.78,85.42,27.64",
          bounded: "1",
          addressdetails: "1",
          "accept-language": "en",
        });
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?${params}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Location search is currently unavailable.");
        }

        const places = await response.json();
        const kathmanduPlaces = places.filter((place) => {
          const lat = Number(place.lat);
          const lng = Number(place.lon);
          return lat >= 27.64 && lat <= 27.78 && lng >= 85.25 && lng <= 85.42;
        });
        setResults(kathmanduPlaces);
        setSearchMessage(
          kathmanduPlaces.length ? "" : "No matching locations found in Kathmandu.",
        );
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setResults([]);
          setSearchMessage(
            requestError instanceof Error
              ? requestError.message
              : "Location search is currently unavailable.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsSearching(false);
      }
    }, 500);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleResultSelect = (place) => {
    const coordinates = { lat: Number(place.lat), lng: Number(place.lon) };
    setLocation(coordinates);
    setMapFocus(coordinates);
    skipNextSearch.current = true;
    setQuery(place.name || place.display_name);
    setResults([]);
    setIsResultsOpen(false);
    setSearchMessage("");
    onChange(coordinates);
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      setSearchMessage("Your browser does not support current location.");
      return;
    }

    setIsLocating(true);
    setSearchMessage("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setIsLocating(false);
        if (
          coords.latitude < 27.64 ||
          coords.latitude > 27.78 ||
          coords.longitude < 85.25 ||
          coords.longitude > 85.42
        ) {
          setSearchMessage("Your current location is outside the supported Kathmandu area.");
          return;
        }

        const coordinates = { lat: coords.latitude, lng: coords.longitude };
        setLocation(coordinates);
        setMapFocus(coordinates);
        onChange(coordinates);
      },
      (error) => {
        setIsLocating(false);
        setSearchMessage(
          error.code === error.PERMISSION_DENIED
            ? "Location access was denied. Search for a place or pin the map instead."
            : error.code === error.TIMEOUT
              ? "Finding your location timed out. Search for a place or pin the map instead."
              : "Your current location is unavailable. Search for a place or pin the map instead.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const handleExistingConfirmation = (issue) => {
    if (!Number.isFinite(issue.location?.lat) || !Number.isFinite(issue.location?.lng)) {
      setSearchMessage("This report does not have a usable map location.");
      return;
    }
    const coordinates = { lat: issue.location.lat, lng: issue.location.lng };
    setLocation(coordinates);
    setMapFocus(coordinates);
    onChange(coordinates);
    onConfirmExisting(issue);
  };

  return (
    <div className="w-full min-w-0">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            aria-autocomplete="list"
            aria-expanded={isResultsOpen && results.length > 0}
            aria-label="Search an area, street, or landmark"
            autoComplete="off"
            className={`${fieldClassName} pl-10`}
            onChange={(event) => {
              const searchText = event.target.value;
              setQuery(searchText);
              setResults([]);
              setIsSearching(false);
              setIsResultsOpen(true);
              setSearchMessage(
                searchText.trim().length > 0 && searchText.trim().length < 3
                  ? "Enter at least 3 characters to search."
                  : "",
              );
            }}
            onFocus={() => setIsResultsOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setIsResultsOpen(false);
            }}
            placeholder="Search an area, street, or landmark"
            role="combobox"
            value={query}
          />
          {isResultsOpen && results.length > 0 && (
            <ul
              className="absolute left-0 right-0 z-[1000] mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
              role="listbox"
            >
              {results.map((place) => (
                <li key={place.place_id} role="option" aria-selected="false">
                  <button
                    className="min-h-11 w-full whitespace-normal break-words px-3.5 py-2.5 text-left text-sm leading-5 text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-900 focus-visible:bg-blue-50 focus-visible:outline-none dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-blue-200 dark:focus-visible:bg-slate-800"
                    onClick={() => handleResultSelect(place)}
                    type="button"
                  >
                    {place.display_name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <button
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-800 transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-wait disabled:opacity-60 dark:border-blue-900 dark:bg-blue-950/50 dark:text-blue-200 dark:hover:bg-blue-950"
          disabled={isLocating}
          onClick={handleCurrentLocation}
          type="button"
        >
          <LocateFixed aria-hidden="true" className="h-5 w-5" />
          {isLocating ? "Finding location…" : "Use my current location"}
        </button>
      </div>

      {(isSearching || searchMessage) && (
        <p className="mb-3 text-sm text-slate-600 dark:text-slate-300" aria-live="polite">
          {isSearching ? "Searching Kathmandu…" : searchMessage}
        </p>
      )}

      {existingLocations.length > 0 && (
        <p className="mb-3 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <span aria-hidden="true" className="existing-report-marker-key" />
          Red pins are existing reports.
        </p>
      )}

      <MapContainer
        center={kathmandu}
        className="relative z-0 h-[60vh] min-h-[380px] max-h-[560px] w-full rounded-2xl"
        maxBounds={kathmanduBounds}
        maxBoundsViscosity={1.0}
        minZoom={12}
        scrollWheelZoom
        zoom={13}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FlyToLocation location={mapFocus} />
        <MapClickHandler onChange={handleMapClick} />
        {existingLocations.map((issue) => (
          Number.isFinite(issue.location?.lat) &&
          Number.isFinite(issue.location?.lng) ? (
            <Marker
              icon={existingReportIcon}
              key={issue._id}
              position={[issue.location.lat, issue.location.lng]}
            >
              <Popup>
                <div className="min-w-52 space-y-2 text-sm">
                  <p className="font-bold text-slate-900">{getDamageLabel(issue)}</p>
                  <p className="text-slate-700">
                    Size: <span className="font-semibold capitalize">{issue.damageSeverity || "medium"}</span>
                  </p>
                  <p className="text-slate-600">{getReportedAge(issue.createdAt)}</p>
                  {isDamageReport && (
                    <button
                      className="min-h-11 w-full rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      onClick={(event) => {
                        event.preventDefault();
                        handleExistingConfirmation(issue);
                      }}
                      type="button"
                    >
                      Same issue? Confirm it
                    </button>
                  )}
                </div>
              </Popup>
            </Marker>
          ) : null
        ))}
        {location && (
          <Marker
            draggable
            eventHandlers={{
              dragend(event) {
                const markerLocation = event.target.getLatLng();
                handleMapClick({ lat: markerLocation.lat, lng: markerLocation.lng });
              },
            }}
            icon={reportMarkerIcon}
            position={[location.lat, location.lng]}
          />
        )}
      </MapContainer>
    </div>
  );
}
