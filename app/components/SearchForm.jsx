"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import LocationSearch from "./LocationSearch";
import { Button } from "@/app/components/ui/button";
import { CalendarIcon, ArrowRight, Map as MapIcon, X } from "lucide-react";
import { format, addDays, parseISO } from "date-fns";
import { DayPicker } from "react-day-picker";
import "react-day-picker/style.css";
import dynamic from "next/dynamic";

const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <div className="flex h-full w-full items-center justify-center bg-muted text-sm text-muted-foreground">Loading map</div>,
});

export default function SearchForm({ onLocationChange }) {
  const router = useRouter();
  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [error, setError] = useState("");

  const today = new Date();
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDays(today, 3));
  const [activeCalendar, setActiveCalendar] = useState(null);

  useEffect(() => {
    try {
      const savedData = sessionStorage.getItem("tripSearch");
      if (savedData) {
        const parsed = JSON.parse(savedData);
        if (parsed.origin) {
          setOrigin(parsed.origin);
          onLocationChange?.("origin", parsed.origin);
        }
        if (parsed.destination) {
          setDestination(parsed.destination);
          onLocationChange?.("destination", parsed.destination);
        }
        if (parsed.startDate) setStartDate(parseISO(parsed.startDate));
        if (parsed.endDate) setEndDate(parseISO(parsed.endDate));
      }
    } catch (e) {
      console.error("Error loading saved search:", e);
    }
  }, []);

  const handleOriginSelect = (data) => {
    setOrigin(data);
    setError("");
    onLocationChange?.("origin", data);
  };

  const handleDestinationSelect = (data) => {
    setDestination(data);
    setError("");
    onLocationChange?.("destination", data);
  };

  const handleMapSelect = (type, data) => {
    if (type === "origin") handleOriginSelect(data);
    if (type === "destination") handleDestinationSelect(data);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!origin || !destination || !startDate || !endDate) {
      setError("Select an origin, destination, and travel dates.");
      return;
    }

    const tripData = {
      origin: { name: origin.name, lat: origin.lat, lon: origin.lon },
      destination: { name: destination.name, lat: destination.lat, lon: destination.lon },
      startDate: format(startDate, "yyyy-MM-dd"),
      endDate: format(endDate, "yyyy-MM-dd"),
      timestamp: Date.now(),
    };

    sessionStorage.setItem("tripSearch", JSON.stringify(tripData));
    router.push("/trips");
  };

  const handleStartDateSelect = (date) => {
    if (date) {
      setStartDate(date);
      if (endDate && date > endDate) {
        setEndDate(addDays(date, 1));
      }
      setActiveCalendar(null);
    }
  };

  const handleEndDateSelect = (date) => {
    if (date) {
      setEndDate(date);
      setActiveCalendar(null);
    }
  };

  const calendarClassNames = {
    month: "space-y-4",
    caption: "flex justify-center pt-1 relative items-center text-foreground",
    caption_label: "text-sm font-medium",
    nav: "space-x-1 flex items-center",
    nav_button: "h-8 w-8 bg-transparent p-0 text-muted-foreground hover:text-foreground inline-flex items-center justify-center rounded-md border border-border",
    nav_button_previous: "absolute left-1",
    nav_button_next: "absolute right-1",
    table: "w-full border-collapse space-y-1",
    head_row: "flex",
    head_cell: "text-muted-foreground rounded-md w-9 font-normal text-[0.8rem]",
    row: "flex w-full mt-2",
    cell: "h-9 w-9 text-center text-sm p-0 relative",
    day: "h-9 w-9 p-0 font-normal hover:bg-muted rounded-md transition-colors cursor-pointer",
    day_selected: "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
    day_today: "border border-border",
    day_outside: "text-muted-foreground opacity-50",
    day_disabled: "text-muted-foreground opacity-40 cursor-not-allowed",
  };

  return (
    <>
      {activeCalendar && <div className="fixed inset-0 z-[100]" onClick={() => setActiveCalendar(null)} />}

      {showMap && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm md:p-8">
          <div className="flex h-[80vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h3 className="text-base font-medium text-foreground">Select locations on map</h3>
                <p className="mt-1 text-sm text-muted-foreground">Click the map to set origin and destination.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowMap(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Close map"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="relative flex-1">
              <LeafletMap origin={origin} destination={destination} onLocationSelect={handleMapSelect} />
            </div>
            <div className="flex justify-end border-t border-border px-5 py-4">
              <Button type="button" onClick={() => setShowMap(false)} className="h-10 px-4">
                Done
              </Button>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="w-full rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">From</label>
              <button
                type="button"
                onClick={() => setShowMap(true)}
                className="inline-flex items-center gap-2 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
              >
                <MapIcon className="h-4 w-4" />
                Map
              </button>
            </div>
            <LocationSearch placeholder="Origin city" onSelect={handleOriginSelect} initialValue={origin?.name || ""} className="w-full" />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">To</label>
              <button
                type="button"
                onClick={() => setShowMap(true)}
                className="hidden items-center gap-2 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:inline-flex"
              >
                <MapIcon className="h-4 w-4" />
                Pick on map
              </button>
            </div>
            <LocationSearch placeholder="Destination city" onSelect={handleDestinationSelect} initialValue={destination?.name || ""} className="w-full" />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2 relative">
            <label className="text-sm font-medium text-foreground">Departure</label>
            <button
              type="button"
              onClick={() => setActiveCalendar(activeCalendar === "start" ? null : "start")}
              className="flex h-12 w-full items-center gap-3 rounded-md border border-border bg-background px-4 text-sm text-foreground transition-colors hover:bg-muted"
            >
              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
              <span>{format(startDate, "MMM d, yyyy")}</span>
            </button>

            {activeCalendar === "start" && (
              <div className="absolute bottom-full left-0 z-[200] mb-2 rounded-xl border border-border bg-card p-4 shadow-sm">
                <DayPicker
                  mode="single"
                  selected={startDate}
                  onSelect={handleStartDateSelect}
                  disabled={{ before: new Date() }}
                  defaultMonth={startDate}
                  className="!bg-transparent"
                  classNames={calendarClassNames}
                />
              </div>
            )}
          </div>

          <div className="space-y-2 relative">
            <label className="text-sm font-medium text-foreground">Return</label>
            <button
              type="button"
              onClick={() => setActiveCalendar(activeCalendar === "end" ? null : "end")}
              className="flex h-12 w-full items-center gap-3 rounded-md border border-border bg-background px-4 text-sm text-foreground transition-colors hover:bg-muted"
            >
              <CalendarIcon className="h-4 w-4 text-muted-foreground" />
              <span>{format(endDate, "MMM d, yyyy")}</span>
            </button>

            {activeCalendar === "end" && (
              <div className="absolute bottom-full right-0 z-[200] mb-2 rounded-xl border border-border bg-card p-4 shadow-sm">
                <DayPicker
                  mode="single"
                  selected={endDate}
                  onSelect={handleEndDateSelect}
                  disabled={{ before: startDate || new Date() }}
                  defaultMonth={endDate}
                  className="!bg-transparent"
                  classNames={calendarClassNames}
                />
              </div>
            )}
          </div>
        </div>

        {error ? <p className="mt-4 text-sm text-red-500">{error}</p> : null}

        <div className="mt-6">
          <Button type="submit" size="lg" className="h-12 w-full justify-center gap-2 text-sm font-medium">
            Search routes
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </>
  );
}
