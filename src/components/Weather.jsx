import { useEffect, useMemo, useRef, useState } from "react";

const WEATHER_DESC = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Depositing rime fog",
  51: "Light drizzle",
  53: "Moderate drizzle",
  55: "Dense drizzle",
  56: "Light freezing drizzle",
  57: "Dense freezing drizzle",
  61: "Slight rain",
  63: "Moderate rain",
  65: "Heavy rain",
  66: "Light freezing rain",
  67: "Heavy freezing rain",
  71: "Slight snow fall",
  73: "Moderate snow fall",
  75: "Heavy snow fall",
  77: "Snow grains",
  80: "Slight rain showers",
  81: "Moderate rain showers",
  82: "Violent rain showers",
  85: "Slight snow showers",
  86: "Heavy snow showers",
  95: "Thunderstorm",
  96: "Thunderstorm with slight hail",
  99: "Thunderstorm with heavy hail",
};

function Spinner() {
  return (
    <div className="flex items-center gap-2 animate-pulse">
      <div className="h-4 w-4 rounded-full bg-gray-400" />
      <div className="h-4 w-4 rounded-full bg-gray-400 delay-150" />
      <div className="h-4 w-4 rounded-full bg-gray-400 delay-300" />
      <span className="text-sm text-gray-500">Loading…</span>
    </div>
  );
}

function SuggestionList({ options, onPick }) {
  if (!options?.length) return null;
  return (
    <div className="absolute z-10 mt-1 w-full rounded-2xl border border-gray-200 bg-white shadow-xl">
      {options.map((opt) => (
        <button
          key={`${opt.id}`}
          onClick={() => onPick(opt)}
          className="block w-full px-4 py-3 text-left hover:bg-gray-50"
        >
          <div className="text-sm font-medium">{opt.name}{opt.admin1 ? `, ${opt.admin1}` : ""}</div>
          <div className="text-xs text-gray-500">{opt.country} • {opt.latitude.toFixed(2)}, {opt.longitude.toFixed(2)}</div>
        </button>
      ))}
    </div>
  );
}

function UnitToggle({ unit, setUnit }) {
  return (
    <div className="inline-flex rounded-2xl border border-gray-200 p-1 bg-white shadow-sm">
      {["metric", "imperial"].map((u) => (
        <button
          key={u}
          onClick={() => setUnit(u)}
          className={`px-3 py-1.5 text-sm rounded-xl ${
            unit === u ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-100"
          }`}
          aria-pressed={unit === u}
        >
          {u === "metric" ? "°C, km/h" : "°F, mph"}
        </button>
      ))}
    </div>
  );
}

export default function Weather() {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState([]);
  const [picked, setPicked] = useState(null);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState("metric");
  const inputRef = useRef(null);

   const view = useMemo(() => {
    if (!weather) return null;
    const tC = weather.temperature_2m;
    const windKmh = weather.wind_speed_10m;
    const temp = unit === "metric" ? tC : tC * 9/5 + 32;
    const wind = unit === "metric" ? windKmh : windKmh / 1.60934;
    const speedUnit = unit === "metric" ? "km/h" : "mph";
    const tempUnit = unit === "metric" ? "°C" : "°F";
    return { ...weather, temp: Number(temp.toFixed(1)), wind: Number(wind.toFixed(1)), speedUnit, tempUnit };
  }, [weather, unit]);

  async function searchCities(name) {
    if (!name?.trim()) { setPlaces([]); return; }
    try {
      const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
      url.searchParams.set("name", name);
      url.searchParams.set("count", "5");
      url.searchParams.set("language", "en");
      url.searchParams.set("format", "json");
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed geocoding");
      const data = await res.json();
      setPlaces(data.results || []);
    } catch (e) {
      console.error(e);
      setPlaces([]);
    }
  }

  async function fetchWeather(lat, lon) {
    setLoading(true);
    setError("");
    setWeather(null);
    try {
      const url = new URL("https://api.open-meteo.com/v1/forecast");
      url.searchParams.set("latitude", lat);
      url.searchParams.set("longitude", lon);
      url.searchParams.set("current", "temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code");
      url.searchParams.set("timezone", "auto");

      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed weather fetch");
      const data = await res.json();
      const c = data.current || {};
      const parsed = {
        temperature_2m: c.temperature_2m,
        relative_humidity_2m: c.relative_humidity_2m,
        wind_speed_10m: c.wind_speed_10m,
        weather_code: c.weather_code,
        time: c.time,
      };
      setWeather(parsed);
    } catch (e) {
      console.error(e);
      setError("Could not load weather. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function onPickPlace(place) {
    setPicked(place);
    setQuery(`${place.name}${place.admin1 ? ", " + place.admin1 : ""}`);
    setPlaces([]);
    fetchWeather(place.latitude, place.longitude);
  }

  // Debounce search as user types
  useEffect(() => {
    const id = setTimeout(() => searchCities(query), 300);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    // Focus input initially
    inputRef.current?.focus();
  }, []);

   return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-slate-100 p-4 sm:p-8">
      <div className="mx-auto max-w-2xl">
        <header className="mb-6 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Weather Now</h1>
          <UnitToggle unit={unit} setUnit={setUnit} />
        </header>

        <section className="relative">
          <label className="block text-sm font-medium text-gray-700 mb-2">Search city</label>
          <div className="relative">
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Pune, London, New York"
              className="w-full rounded-2xl border border-gray-300 bg-white px-4 py-3 shadow-sm outline-none focus:border-gray-500"
            />
            <SuggestionList options={places} onPick={onPickPlace} />
          </div>
          <p className="mt-2 text-xs text-gray-500">Powered by Open‑Meteo (no API key needed).</p>
        </section>

        <section className="mt-6">
          <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
            {!picked && !loading && !error && (
              <p className="text-gray-500">Type a city to see current weather.</p>
            )}

            {loading && (
              <div className="flex items-center justify-between">
                <Spinner />
                <div className="text-sm text-gray-500">Fetching latest conditions…</div>
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
                {error}
              </div>
            )}

            {picked && view && !loading && !error && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <div className="text-lg font-semibold">{picked.name}{picked.admin1 ? `, ${picked.admin1}` : ""}</div>
                  <div className="text-sm text-gray-500">{picked.country} • {new Date(view.time).toLocaleString()}</div>
                  <div className="mt-4 flex items-baseline gap-3">
                    <div className="text-5xl font-bold">{view.temp}{view.tempUnit}</div>
                    <div className="text-gray-600">{WEATHER_DESC[view.weather_code] ?? "Unknown"}</div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-gray-50 p-4 align-center">
                    <div className="text-xs text-gray-500">Humidity</div>
                    <div className="text-xl font-semibold">{view.relative_humidity_2m}%</div>
                  </div>
                  <div className="rounded-2xl bg-gray-50 p-4 align-center">
                    <div className="text-xs text-gray-500">Wind</div>
                    <div className="text-xl font-semibold">{view.wind} {view.speedUnit}</div>
                  </div>
                  <div className="rounded-2xl bg-gray-50 p-4 align-center">
                    <div className="text-xs text-gray-500">Code</div>
                    <div className="text-xl font-semibold">{view.weather_code}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <footer className="mt-8 text-xs text-gray-500">
          Tips: Try short names (e.g., "Pune"), then pick the precise result. Toggle units anytime. Errors are shown if the network fails or the city isn’t found.
        </footer>
      </div>
    </main>
  );
}