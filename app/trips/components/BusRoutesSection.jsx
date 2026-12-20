"use client";

import { useState } from "react";
import BusStandSelector from "./BusStandSelector";
import { Button } from "@/app/components/ui/button";
import { Bus, Clock, Calendar } from "lucide-react";
import { format, parseISO } from "date-fns";

export default function BusRoutesSection({ defaultFrom, defaultTo, defaultDate }) {
  const [fromLocation, setFromLocation] = useState(null);
  const [toLocation, setToLocation] = useState(null);
  const [searchDate, setSearchDate] = useState(defaultDate || format(new Date(), "yyyy-MM-dd"));
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    if (!fromLocation || !toLocation) {
      setError("Select both origin and destination.");
      return;
    }

    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const response = await fetch(
        `/api/bus?action=search&from=${encodeURIComponent(fromLocation)}&to=${encodeURIComponent(toLocation)}&date=${searchDate}`
      );

      if (response.ok) {
        const data = await response.json();
        setBuses(data.buses || []);
      } else {
        const errorData = await response.json();
        setError(errorData.error || "Failed to fetch buses.");
        setBuses([]);
      }
    } catch (err) {
      console.error("Error searching buses:", err);
      setError("Could not connect to the server.");
      setBuses([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Select bus stands or locations for better results.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BusStandSelector
          label="From location"
          placeholder="Search bus stand or city"
          defaultCity={defaultFrom}
          onSelect={setFromLocation}
        />
        <BusStandSelector
          label="To location"
          placeholder="Search bus stand or city"
          defaultCity={defaultTo}
          onSelect={setToLocation}
        />
      </div>

      <div className="max-w-sm">
        <label className="mb-2 block text-sm font-medium text-foreground">Journey date</label>
        <div className="relative">
          <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="date"
            value={searchDate}
            onChange={(e) => setSearchDate(e.target.value)}
            min={format(new Date(), "yyyy-MM-dd")}
            className="h-11 w-full rounded-md border border-border bg-background py-2.5 pl-9 pr-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      <div>
        <Button onClick={handleSearch} disabled={!fromLocation || !toLocation || loading} className="h-10 px-4">
          {loading ? "Searching..." : "Search buses"}
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="text-sm text-foreground">{error}</p>
        </div>
      )}

      {searched && !loading && (
        <div className="space-y-4">
          {buses.length > 0 ? (
            <>
              <p className="text-sm text-muted-foreground">
                {buses.length} {buses.length === 1 ? "bus" : "buses"} found
              </p>
              <div className="space-y-3">
                {buses.map((bus, index) => (
                  <div key={index} className="rounded-xl border border-border bg-background p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <Bus className="h-4 w-4 text-muted-foreground" />
                          <h4 className="font-medium text-foreground">{bus.operator}</h4>
                        </div>
                        {bus.busType && <p className="mt-1 text-xs text-muted-foreground">{bus.busType}</p>}
                      </div>
                      {bus.price && (
                        <div className="text-right">
                          <p className="text-base font-medium text-foreground">Rs {bus.price}</p>
                          <p className="text-xs text-muted-foreground">onwards</p>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <p className="mb-1 text-xs text-muted-foreground">Departure</p>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium text-foreground">{bus.departureTime}</span>
                        </div>
                      </div>
                      <div>
                        <p className="mb-1 text-xs text-muted-foreground">Arrival</p>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium text-foreground">{bus.arrivalTime}</span>
                        </div>
                      </div>
                      {bus.duration && (
                        <div>
                          <p className="mb-1 text-xs text-muted-foreground">Duration</p>
                          <p className="text-sm font-medium text-foreground">{bus.duration}</p>
                        </div>
                      )}
                    </div>

                    {(bus.rating || bus.seatsAvailable || (bus.amenities && bus.amenities.length > 0)) && (
                      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
                        {bus.rating && <span>Rating {bus.rating}</span>}
                        {bus.seatsAvailable && <span>{bus.seatsAvailable} seats available</span>}
                        {bus.amenities && bus.amenities.length > 0 && <span>{bus.amenities.join(" · ")}</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-border bg-muted/30 px-4 py-10 text-center">
              <p className="text-sm text-muted-foreground">
                No buses found for this route on {format(parseISO(searchDate), "MMM d, yyyy")}.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
