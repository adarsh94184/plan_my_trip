"use client";

import { useEffect, useState } from "react";
import { CloudSun } from "lucide-react";

const WEATHER_CODES = {
  0: "Clear sky",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Fog",
  48: "Fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy showers",
  95: "Thunderstorm",
};

export default function DestinationWeather({ lat, lon, date, placeName }) {
  const [weather, setWeather] = useState(null);
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    if (!lat || !lon || !date) return;

    const controller = new AbortController();

    async function load() {
      try {
        setStatus("loading");
        const params = new URLSearchParams({
          latitude: String(lat),
          longitude: String(lon),
          daily: "temperature_2m_max,temperature_2m_min,weather_code",
          timezone: "auto",
          start_date: date,
          end_date: date,
        });

        const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Weather request failed");
        const data = await res.json();
        const day = data?.daily;
        if (!day?.time?.length) throw new Error("No weather data");

        setWeather({
          max: day.temperature_2m_max?.[0],
          min: day.temperature_2m_min?.[0],
          code: day.weather_code?.[0],
        });
        setStatus("ready");
      } catch (err) {
        if (err.name === "AbortError") return;
        setStatus("error");
      }
    }

    load();
    return () => controller.abort();
  }, [lat, lon, date]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Weather at destination</p>
          <h3 className="mt-2 text-base font-medium text-foreground">{placeName}</h3>
        </div>
        <CloudSun className="h-5 w-5 text-muted-foreground" />
      </div>

      {status === "loading" ? (
        <p className="mt-4 text-sm text-muted-foreground">Loading forecast...</p>
      ) : status === "error" || !weather ? (
        <p className="mt-4 text-sm text-muted-foreground">Forecast unavailable.</p>
      ) : (
        <div className="mt-4">
          <p className="text-2xl font-medium tracking-tight text-foreground">
            {Math.round(weather.max)}°C <span className="text-base font-normal text-muted-foreground">/ {Math.round(weather.min)}°C</span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{WEATHER_CODES[weather.code] || "Forecast available"}</p>
        </div>
      )}
    </div>
  );
}
