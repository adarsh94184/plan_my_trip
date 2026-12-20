"use client";

import { useState, useEffect } from "react";
import { MapPin, ExternalLink, Coffee, Hotel, Utensils, Camera, Ticket } from "lucide-react";

const CATEGORY_ICONS = {
  "accommodation.hotel": Hotel,
  "catering.restaurant": Utensils,
  "catering.cafe": Coffee,
  tourism: Camera,
  entertainment: Ticket,
};

export default function NearbyPlaces({ destination, lat, lon, radius = 5000 }) {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("tourism");
  const [reloadKey, setReloadKey] = useState(0);

  const categories = [
    { id: "tourism", label: "Attractions", icon: Camera },
    { id: "catering.restaurant", label: "Restaurants", icon: Utensils },
    { id: "catering.cafe", label: "Cafes", icon: Coffee },
    { id: "accommodation.hotel", label: "Hotels", icon: Hotel },
    { id: "entertainment", label: "Entertainment", icon: Ticket },
  ];

  useEffect(() => {
    const fetchPlaces = async () => {
      if (!lat || !lon) return;

      setLoading(true);
      setError("");
      try {
        const filter = `circle:${lon},${lat},${radius}`;
        const response = await fetch(
          `/api/places?categories=${selectedCategory}&filter=${encodeURIComponent(filter)}&limit=10`
        );
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || "Failed to load places");
        }
        setPlaces(data.features || []);
      } catch (err) {
        console.error("Failed to fetch places:", err);
        setPlaces([]);
        setError(err.message || "Could not load places.");
      } finally {
        setLoading(false);
      }
    };

    fetchPlaces();
  }, [lat, lon, radius, selectedCategory, reloadKey]);

  return (
    <section>
      <p className="mb-4 text-sm text-muted-foreground">Places around {destination}</p>

      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map((cat) => {
          const Icon = cat.icon;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors ${
                active
                  ? "border-primary/30 bg-primary/5 text-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <div className="h-6 w-6 rounded-full border-2 border-border border-t-primary animate-spin" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-border bg-muted/30 px-4 py-8 text-center">
          <p className="text-sm text-foreground">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="mt-3 text-sm text-primary hover:underline"
          >
            Try again
          </button>
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-xl border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
          No places found in this category.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {places.map((place, idx) => (
            <PlaceCard key={place.properties.place_id || idx} place={place} />
          ))}
        </div>
      )}
    </section>
  );
}

function PlaceCard({ place }) {
  const { properties } = place;
  const Icon = CATEGORY_ICONS[properties.categories?.[0]] || MapPin;

  const distance = properties.distance
    ? properties.distance < 1000
      ? `${Math.round(properties.distance)} m`
      : `${(properties.distance / 1000).toFixed(1)} km`
    : null;

  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium text-foreground">
            {properties.name || properties.address_line1}
          </h3>
          {distance && <p className="mt-1 text-xs text-muted-foreground">{distance} away</p>}
        </div>
      </div>

      {properties.address_line2 && (
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted-foreground">{properties.address_line2}</p>
      )}

      <div className="mt-3 space-y-1 text-xs text-muted-foreground">
        {properties.datasource?.raw?.phone && <p>{properties.datasource.raw.phone}</p>}
        {properties.datasource?.raw?.opening_hours && <p className="truncate">{properties.datasource.raw.opening_hours}</p>}
      </div>

      {properties.datasource?.raw?.website && (
        <a
          href={properties.datasource.raw.website}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-2 text-sm text-primary hover:underline"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Visit website
        </a>
      )}
    </div>
  );
}
