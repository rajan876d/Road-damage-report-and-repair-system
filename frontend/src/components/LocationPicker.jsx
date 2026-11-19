import { useEffect, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import reportMarkerIcon from "./reportMarker";
import existingReportPin from "../assets/existing-report-pin.svg";
import { Icon } from "leaflet";
import "leaflet/dist/leaflet.css";

const kathmandu = [27.7172, 85.324];
const kathmanduBounds = [[27.64, 85.25], [27.78, 85.42]];
const fieldClassName =
  "min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10";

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

export default function LocationPicker({ onChange, darkTheme = false, existingLocations = [] }) {
  const [location, setLocation] = useState(null);
  const [mapFocus, setMapFocus] = useState(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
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

  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="relative w-full min-w-0">
        <input
          aria-autocomplete="list"
          aria-expanded={isResultsOpen && results.length > 0}
          aria-label="Search for a location in Kathmandu"
          autoComplete="off"
          className={darkTheme
            ? "report-map-search min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950/40 px-3.5 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
            : fieldClassName}
          onChange={(event) => {
            const searchText = event.target.value;
            setQuery(searchText);
            setResults([]);
            setIsResultsOpen(true);
            setIsSearching(false);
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
            className={`report-map-results absolute left-0 right-0 z-[1000] mt-1 max-h-60 w-full min-w-0 max-w-full overflow-x-hidden overflow-y-auto rounded-xl border py-1 shadow-lg ${
              darkTheme ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"
            }`}
            role="listbox"
          >
            {results.map((place) => (
              <li key={place.place_id} role="option" aria-selected="false">
                <button
                  className={`report-map-result w-full whitespace-normal break-words px-3.5 py-2.5 text-left text-sm leading-5 transition focus:outline-none ${
                    darkTheme
                      ? "text-slate-200 hover:bg-slate-800 hover:text-blue-200 focus:bg-slate-800 focus:text-blue-200"
                      : "text-slate-700 hover:bg-blue-50 hover:text-blue-900 focus:bg-blue-50 focus:text-blue-900"
                  }`}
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
      {(isSearching || searchMessage) && (
        <p className={`text-xs ${darkTheme ? "text-slate-400" : "text-slate-500"}`} aria-live="polite">
          {isSearching ? "Searching Kathmandu..." : searchMessage}
        </p>
      )}
      <MapContainer
        center={kathmandu}
        className="h-64 w-full rounded-xl"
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
                <div className="min-w-36 text-xs">
                  <p className="font-bold text-slate-800">Already reported</p>
                  <p className="mt-1 text-slate-600">
                    {issue.locationName || "Reported road damage"}
                  </p>
                  <p className="mt-1 text-slate-500">
                    {issue.status} · {issue.reportCount ?? 1} report{(issue.reportCount ?? 1) === 1 ? "" : "s"}
                  </p>
                </div>
              </Popup>
            </Marker>
          ) : null
        ))}
        {location && (
          <Marker icon={reportMarkerIcon} position={[location.lat, location.lng]} />
        )}
      </MapContainer>
    </div>
  );
}
