"use client";

import { useState, useEffect, useRef } from "react";
import { Search, MapPin, X } from "lucide-react";
import { useDebounce } from "@/app/hooks/useDebounce";

export default function BusStandSelector({
  label,
  placeholder = "Search bus stands or cities",
  onSelect,
  defaultCity = "",
}) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const debouncedQuery = useDebounce(query, 300);
  const wrapperRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    async function fetchLocations() {
      if (!debouncedQuery || debouncedQuery.length < 2) {
        setSuggestions([]);
        return;
      }

      setLoading(true);
      try {
        const response = await fetch(
          `/api/bus?action=suggestions&q=${encodeURIComponent(debouncedQuery)}`
        );
        if (response.ok) {
          const data = await response.json();
          setSuggestions(data.suggestions || []);
        } else {
          setSuggestions([]);
        }
      } catch (error) {
        console.error("Error fetching bus locations:", error);
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }

    fetchLocations();
  }, [debouncedQuery]);

  useEffect(() => {
    if (defaultCity && !selectedLocation) {
      setQuery(defaultCity);
    }
  }, [defaultCity, selectedLocation]);

  const handleSelect = (location) => {
    setSelectedLocation(location);
    setQuery(location);
    setShowSuggestions(false);
    onSelect?.(location);
  };

  const handleClear = () => {
    setSelectedLocation(null);
    setQuery("");
    setSuggestions([]);
    onSelect?.(null);
  };

  return (
    <div className="space-y-2" ref={wrapperRef}>
      {label && <label className="block text-sm font-medium text-foreground">{label}</label>}

      <div className="relative">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
              if (selectedLocation) {
                setSelectedLocation(null);
                onSelect?.(null);
              }
            }}
            onFocus={() => setShowSuggestions(true)}
            placeholder={placeholder}
            className="h-11 w-full rounded-md border border-border bg-background py-2.5 pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              aria-label="Clear location"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {showSuggestions && (query.length >= 2 || suggestions.length > 0) && (
          <div className="absolute z-50 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-sm">
            {loading ? (
              <div className="p-4 text-center text-sm text-muted-foreground">Searching locations</div>
            ) : suggestions.length > 0 ? (
              <div>
                {suggestions.map((location, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => handleSelect(location)}
                    className="flex w-full items-center gap-3 rounded-md px-3 py-3 text-left transition-colors hover:bg-muted"
                  >
                    <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="text-sm text-foreground">{location}</span>
                  </button>
                ))}
              </div>
            ) : query.length >= 2 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">No locations found</div>
            ) : null}
          </div>
        )}
      </div>

      {selectedLocation && (
        <p className="text-xs text-muted-foreground">
          Selected: <span className="font-medium text-foreground">{selectedLocation}</span>
        </p>
      )}
    </div>
  );
}
