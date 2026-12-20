"use client";

import { useState, useEffect } from "react";
import { Plane, Train, Bus, Car, Clock, ArrowRight } from "lucide-react";
import { Button } from "@/app/components/ui/button";
import { SkeletonCard } from "@/app/components/ui/skeleton";
import { useDebounce } from "@/app/hooks/useDebounce";
import { calculateDistance, formatPrice, generateDistanceBasedRoutes } from "@/lib/transport";

const TRANSPORT_MODES = {
  flight: { icon: Plane, label: "Flight" },
  train: { icon: Train, label: "Train" },
  bus: { icon: Bus, label: "Bus" },
  car: { icon: Car, label: "Car" },
};

const TransportOption = ({ route, isMultiModal = false }) => {
  const { segments, totalDuration, totalPrice, tags, bestFor } = route;

  return (
    <div className={`rounded-2xl border bg-card p-5 ${bestFor ? "border-primary/40" : "border-border"}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-2">
          {segments.map((seg, idx) => {
            const mode = TRANSPORT_MODES[seg.mode] || { icon: Bus, label: seg.mode };
            const Icon = mode.icon;
            return (
              <div key={idx} className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-foreground">
                <Icon className="h-5 w-5" />
              </div>
            );
          })}
        </div>
        <div className="text-right">
          <p className="text-xl font-medium tracking-tight text-foreground">{formatPrice(totalPrice)}</p>
          <p className="mt-1 text-sm text-muted-foreground">per person</p>
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-base font-medium text-foreground">
          {isMultiModal ? segments.map((s) => TRANSPORT_MODES[s.mode]?.label || s.mode).join(" + ") : (TRANSPORT_MODES[segments[0].mode]?.label || segments[0].mode)}
        </h3>
        <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Clock className="h-4 w-4" />
          <span>{totalDuration}</span>
        </div>
      </div>

      {bestFor ? <p className="mt-3 text-sm text-primary">Best for {bestFor.toLowerCase()}</p> : null}

      {isMultiModal && segments.length > 1 && (
        <div className="mt-4 space-y-2 rounded-lg bg-muted/50 px-3 py-3 text-sm text-muted-foreground">
          {segments.map((seg, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span>{TRANSPORT_MODES[seg.mode]?.label || seg.mode}</span>
              <span className="tabular-nums">{seg.duration} · {formatPrice(seg.price)}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        {tags.map((tag, i) => (
          <span key={i} className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">
            {tag}
          </span>
        ))}
      </div>

      <Button className="mt-5 w-full justify-center gap-2" variant="secondary">
        Select
        <ArrowRight className="h-4 w-4" />
      </Button>
    </div>
  );
};

export default function TransportComparison({ from, to }) {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);

  const debouncedFrom = useDebounce(from, 800);
  const debouncedTo = useDebounce(to, 800);

  useEffect(() => {
    const calculateRoutes = async () => {
      if (!debouncedFrom || !debouncedTo) return;

      setLoading(true);

      try {
        const [originRes, destRes] = await Promise.all([
          fetch(`/api/geocode?q=${encodeURIComponent(debouncedFrom)}&limit=1`),
          fetch(`/api/geocode?q=${encodeURIComponent(debouncedTo)}&limit=1`),
        ]);

        const originGeo = await originRes.json();
        const destGeo = await destRes.json();

        const originCoords = originGeo.features?.[0]?.properties;
        const destCoords = destGeo.features?.[0]?.properties;

        if (!originCoords || !destCoords) {
          throw new Error("Could not geocode locations");
        }

        const distance = calculateDistance(originCoords.lat, originCoords.lon, destCoords.lat, destCoords.lon);

        if (distance > 300) {
          setRoutes(generateDistanceBasedRoutes(distance));
          setLoading(false);
          return;
        }

        const matrixResults = await Promise.all(
          ["drive"].map((mode) =>
            fetch("/api/routematrix", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                sources: [{ lat: originCoords.lat, lon: originCoords.lon }],
                targets: [{ lat: destCoords.lat, lon: destCoords.lon }],
                mode,
              }),
            })
              .then((r) => r.json())
              .then((data) => ({ mode, data }))
          )
        );

        if (matrixResults.some((r) => r.data.error || !r.data.formatted)) {
          throw new Error("Routing API limit or error");
        }

        setRoutes(generateRouteOptions(matrixResults, originCoords, destCoords));
      } catch (error) {
        console.error("Failed to calculate routes:", error);
        setRoutes(generateDistanceBasedRoutes(500));
      } finally {
        setLoading(false);
      }
    };

    calculateRoutes();
  }, [debouncedFrom, debouncedTo]);

  if (loading) {
    return (
      <section className="py-4">
        <div className="mb-4">
          <p className="text-sm text-muted-foreground">Calculating route options</p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="py-2">
      <div className="mb-4">
        <p className="text-sm text-muted-foreground">Compare estimated travel options for this route.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {routes.map((route, i) => (
          <TransportOption key={i} route={route} isMultiModal={route.segments.length > 1} />
        ))}
      </div>
    </section>
  );
}

function generateRouteOptions(matrixResults, origin, dest) {
  const distance = calculateDistance(origin.lat, origin.lon, dest.lat, dest.lon);
  const driveData = matrixResults.find((r) => r.mode === "drive");
  const driveDistance = driveData?.data?.formatted?.[0]?.[0]?.distanceRaw || distance * 1000;
  const realDistKm = driveDistance / 1000;
  return generateDistanceBasedRoutes(realDistKm);
}
