"use client";

import { useState, useEffect } from "react";
import { MapPin, Info, X } from "lucide-react";

export default function TripMap({ origin, destination, onDestinationLoad }) {
  const [originData, setOriginData] = useState(null);
  const [destinationData, setDestinationData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPlace, setSelectedPlace] = useState(null);

  useEffect(() => {
    const fetchLocations = async () => {
      setLoading(true);
      try {
        const [originRes, destRes] = await Promise.all([
          fetch(`/api/geocode?q=${encodeURIComponent(origin)}&limit=1`),
          fetch(`/api/geocode?q=${encodeURIComponent(destination)}&limit=1`),
        ]);

        const originGeo = await originRes.json();
        const destGeo = await destRes.json();

        if (originGeo.features?.[0]) {
          setOriginData(originGeo.features[0]);
        }
        if (destGeo.features?.[0]) {
          const destData = destGeo.features[0];
          setDestinationData(destData);
          if (onDestinationLoad) {
            onDestinationLoad({
              lat: destData.properties.lat,
              lon: destData.properties.lon,
            });
          }
        }
      } catch (error) {
        console.error("Failed to geocode locations:", error);
      } finally {
        setLoading(false);
      }
    };

    if (origin && destination) {
      fetchLocations();
    }
  }, [origin, destination, onDestinationLoad]);

  const fetchPlaceDetails = async (placeId, placeName) => {
    try {
      const response = await fetch(`/api/placedetails?id=${encodeURIComponent(placeId)}&features=details,geometry`);
      const data = await response.json();
      setSelectedPlace({ ...data, name: placeName });
    } catch (error) {
      console.error("Failed to fetch place details:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-10">
        <div className="h-6 w-6 rounded-full border-2 border-border border-t-primary animate-spin" />
      </div>
    );
  }

  return (
    <section>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {originData && (
          <LocationCard
            title="Starting point"
            location={originData}
            onDetailsClick={() => fetchPlaceDetails(originData.properties.place_id, origin)}
          />
        )}

        {destinationData && (
          <LocationCard
            title="Destination"
            location={destinationData}
            onDetailsClick={() => fetchPlaceDetails(destinationData.properties.place_id, destination)}
          />
        )}
      </div>

      {selectedPlace && <PlaceDetailsCard place={selectedPlace} onClose={() => setSelectedPlace(null)} />}
    </section>
  );
}

function LocationCard({ title, location, onDetailsClick }) {
  const { properties } = location;

  return (
    <div className="rounded-xl border border-border bg-background p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
          <MapPin className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{properties.formatted || properties.name}</p>
        </div>
      </div>

      <div className="mt-4 space-y-1 text-sm text-muted-foreground">
        {properties.city && (
          <p>
            {properties.city}
            {properties.state ? `, ${properties.state}` : ""}
          </p>
        )}
        {properties.country && <p>{properties.country}</p>}
        <p className="pt-2 text-xs tabular-nums">
          {properties.lat?.toFixed(4)}, {properties.lon?.toFixed(4)}
        </p>
      </div>

      <button
        onClick={onDetailsClick}
        className="mt-4 inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted"
      >
        <Info className="h-4 w-4" />
        View details
      </button>
    </div>
  );
}

function PlaceDetailsCard({ place, onClose }) {
  const details = place.features?.[0]?.properties || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4">
      <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Place details</p>
            <h3 className="mt-1 text-2xl font-medium tracking-tight text-foreground">{place.name}</h3>
          </div>
          <button
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 space-y-4">
          {details.formatted && (
            <div>
              <p className="text-xs text-muted-foreground">Address</p>
              <p className="mt-1 text-sm text-foreground">{details.formatted}</p>
            </div>
          )}

          {details.categories && details.categories.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground">Categories</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {details.categories.slice(0, 6).map((cat, idx) => (
                  <span key={idx} className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">
                    {cat.split(".").pop().replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            </div>
          )}

          {details.datasource?.raw && (
            <div className="space-y-2 text-sm">
              {details.datasource.raw.phone && (
                <p className="text-muted-foreground">
                  <span className="text-foreground">Phone:</span> {details.datasource.raw.phone}
                </p>
              )}
              {details.datasource.raw.website && (
                <p className="text-muted-foreground">
                  <span className="text-foreground">Website:</span>{" "}
                  <a href={details.datasource.raw.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    {details.datasource.raw.website}
                  </a>
                </p>
              )}
              {details.datasource.raw.opening_hours && (
                <p className="text-muted-foreground">
                  <span className="text-foreground">Hours:</span> {details.datasource.raw.opening_hours}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
