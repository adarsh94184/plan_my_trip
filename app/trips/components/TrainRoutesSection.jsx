"use client";

import { useState } from "react";
import StationSelector from "./StationSelector";
import { Button } from "@/app/components/ui/button";
import { Train, Clock } from "lucide-react";

export default function TrainRoutesSection({ defaultFrom, defaultTo }) {
  const [fromStation, setFromStation] = useState(null);
  const [toStation, setToStation] = useState(null);
  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    if (!fromStation || !toStation) {
      setError("Select both origin and destination stations.");
      return;
    }

    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const response = await fetch(
        `/api/railradar/trains/between?from=${encodeURIComponent(fromStation.code)}&to=${encodeURIComponent(toStation.code)}`
      );

      if (response.ok) {
        const data = await response.json();
        setTrains(data.trains || []);
      } else {
        const errorData = await response.json();
        setError(errorData.error || "Failed to fetch trains.");
        setTrains([]);
      }
    } catch (err) {
      console.error("Error searching trains:", err);
      setError("Could not connect to the server.");
      setTrains([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Select specific railway stations. Cities can have more than one station.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <StationSelector
          label="From station"
          placeholder="Search origin station"
          defaultCity={defaultFrom}
          onSelect={setFromStation}
        />
        <StationSelector
          label="To station"
          placeholder="Search destination station"
          defaultCity={defaultTo}
          onSelect={setToStation}
        />
      </div>

      <div>
        <Button onClick={handleSearch} disabled={!fromStation || !toStation || loading} className="h-10 px-4">
          {loading ? "Searching..." : "Search trains"}
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="text-sm text-foreground">{error}</p>
        </div>
      )}

      {searched && !loading && (
        <div className="space-y-4">
          {trains.length > 0 ? (
            <>
              <p className="text-sm text-muted-foreground">
                {trains.length} {trains.length === 1 ? "train" : "trains"} found
              </p>
              <div className="space-y-3">
                {trains.map((train) => (
                  <div key={train.train_number} className="rounded-xl border border-border bg-background p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <Train className="h-4 w-4 text-muted-foreground" />
                          <h4 className="font-medium text-foreground">{train.train_name}</h4>
                          <span className="rounded border border-border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                            {train.train_number}
                          </span>
                        </div>
                        {train.train_type && <p className="mt-1 text-xs text-muted-foreground">{train.train_type}</p>}
                      </div>
                      {train.duration && <p className="text-sm text-muted-foreground">{train.duration}</p>}
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                      <div>
                        <p className="mb-1 text-xs text-muted-foreground">Departure</p>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium text-foreground">{train.from_station_time}</span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{train.from_station_name}</p>
                      </div>

                      <div>
                        <p className="mb-1 text-xs text-muted-foreground">Arrival</p>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium text-foreground">{train.to_station_time}</span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{train.to_station_name}</p>
                      </div>

                      {train.running_days && (
                        <div>
                          <p className="mb-2 text-xs text-muted-foreground">Runs on</p>
                          <div className="flex flex-wrap items-center gap-1">
                            {train.running_days.split("").map((day, idx) => (
                              <span
                                key={idx}
                                className={`flex h-6 w-6 items-center justify-center rounded text-[11px] ${
                                  day === "1"
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {["S", "M", "T", "W", "T", "F", "S"][idx]}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-border bg-muted/30 px-4 py-10 text-center">
              <p className="text-sm text-muted-foreground">No trains found between these stations.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
