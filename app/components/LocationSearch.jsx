"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Input } from "@/app/components/ui/input";
import { MapPin, Loader2, X, LocateFixed } from "lucide-react";

function useDebounce(callback, delay) {
  const timeoutRef = useRef(null);

  return useCallback(
    (...args) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => callback(...args), delay);
    },
    [callback, delay]
  );
}

export default function LocationSearch({
  placeholder = "Search location",
  onSelect,
  initialValue = "",
  className = "",
}) {
  const [query, setQuery] = useState(initialValue);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState("");
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (initialValue) {
      setQuery(initialValue);
    }
  }, [initialValue]);

  const searchLocation = useCallback(async (searchQuery) => {
    if (!searchQuery.trim()) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/geocode?q=${encodeURIComponent(searchQuery)}&type=autocomplete&limit=5`
      );

      if (!response.ok) throw new Error("Search failed");

      const data = await response.json();
      setResults(data.features || []);
      setIsOpen(true);
    } catch (err) {
      console.error(err);
      setResults([]);
      setError("Could not load locations.");
    } finally {
      setLoading(false);
    }
  }, []);

  const debouncedSearch = useDebounce(searchLocation, 300);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    debouncedSearch(value);
  };

  const handleSelect = (feature) => {
    const formatted = feature.properties.formatted;
    setQuery(formatted);
    setIsOpen(false);
    setError("");
    if (onSelect) {
      onSelect({
        name: feature.properties.name || formatted,
        formatted: formatted,
        lat: feature.properties.lat,
        lon: feature.properties.lon,
        city: feature.properties.city,
        country: feature.properties.country,
      });
    }
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      return;
    }

    setGeoLoading(true);
    setError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          const response = await fetch(`/api/geocode?lat=${latitude}&lon=${longitude}&type=reverse`);

          if (!response.ok) throw new Error("Reverse geocoding failed");

          const data = await response.json();
          if (data.features && data.features.length > 0) {
            handleSelect(data.features[0]);
          } else {
            setError("Could not find an address for your location.");
          }
        } catch (err) {
          console.error("Location error:", err);
          setError("Could not get your current location.");
        } finally {
          setGeoLoading(false);
        }
      },
      (err) => {
        console.error("Geolocation error:", err);
        setGeoLoading(false);
        setError("Location access was not available.");
      }
    );
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setError("");
    if (onSelect) onSelect(null);
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className={`relative ${className}`} ref={wrapperRef}>
      <div className="flex items-center rounded-md border border-border bg-background transition-colors focus-within:border-primary/40">
        <div className="pl-3 text-muted-foreground">
          <MapPin className="h-4 w-4" />
        </div>

        <Input
          value={query}
          onChange={handleInputChange}
          placeholder={placeholder}
          className="h-12 border-none bg-transparent px-3 text-foreground placeholder:text-muted-foreground focus-visible:ring-0 focus-visible:ring-offset-0"
          onFocus={() => {
            if (results.length > 0) setIsOpen(true);
          }}
        />

        <div className="flex items-center gap-1 pr-2">
          {query ? (
            <button
              type="button"
              onClick={clearSearch}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              aria-label="Clear location"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
            </button>
          ) : loading ? (
            <div className="inline-flex h-8 w-8 items-center justify-center text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleCurrentLocation}
            disabled={geoLoading}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            aria-label="Use current location"
            title="Use current location"
          >
            {geoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {isOpen && results.length > 0 && (
        <ul className="absolute z-50 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-border bg-card p-1 shadow-sm">
          {results.map((feature, index) => (
            <li key={feature.properties.place_id || index}>
              <button
                type="button"
                onClick={() => handleSelect(feature)}
                className="flex w-full items-start gap-3 rounded-md px-3 py-3 text-left transition-colors hover:bg-muted"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {feature.properties.name || feature.properties.formatted.split(",")[0]}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{feature.properties.formatted}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {error ? <p className="mt-2 text-xs text-red-500">{error}</p> : null}
    </div>
  );
}
