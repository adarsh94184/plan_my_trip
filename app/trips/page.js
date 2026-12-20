"use client";

import { Suspense } from "react";
import { useTripData } from "./hooks/useTripData";
import CollapsibleSection from "./components/CollapsibleSection";
import TransportComparison from "../components/trip/TransportComparison";
import TripMap from "../components/trip/TripMap";
import NearbyPlaces from "../components/trip/NearbyPlaces";
import ItineraryTimeline from "../components/trip/ItineraryTimeline";
import TrainRoutesSection from "./components/TrainRoutesSection";
import BusRoutesSection from "./components/BusRoutesSection";
import DestinationWeather from "./components/DestinationWeather";
import { Train, Bus, MapPin, Calendar, Map, ArrowLeft } from "lucide-react";
import { format, differenceInDays, parseISO } from "date-fns";
import { useState } from "react";
import Link from "next/link";

function TripsContent() {
  const { tripData, loading, error } = useTripData();
  const [destCoords, setDestCoords] = useState(null);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="mx-auto h-10 w-10 rounded-full border-2 border-border border-t-primary animate-spin" />
          <p className="text-sm text-muted-foreground">Loading your trip</p>
        </div>
      </div>
    );
  }

  if (error || !tripData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <p className="text-sm text-foreground">Could not load trip data.</p>
          <Link href="/" className="text-sm text-primary hover:underline">
            Return to home
          </Link>
        </div>
      </div>
    );
  }

  const { origin, destination, startDate, endDate } = tripData;
  const days = Math.max(1, differenceInDays(parseISO(endDate), parseISO(startDate)) + 1);

  return (
    <main className="min-h-screen bg-background pb-20">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to search
          </Link>

          <p className="mt-6 text-sm text-muted-foreground">Trip plan</p>
          <h1 className="mt-2 font-heading text-3xl font-medium tracking-tight text-foreground md:text-5xl">
            {origin.name} to {destination.name}
          </h1>

          <div className="mt-5 flex flex-wrap gap-3 text-sm text-muted-foreground">
            <div className="inline-flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2">
              <Calendar className="h-4 w-4" />
              <span>
                {format(parseISO(startDate), "MMM d")} to {format(parseISO(endDate), "MMM d, yyyy")}
              </span>
            </div>
            <div className="inline-flex items-center rounded-md border border-border bg-background px-3 py-2">
              {days} {days === 1 ? "day" : "days"}
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-6">
            <div className="mb-4 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted text-foreground">
                <Map className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-medium text-foreground">Route overview</h2>
                <p className="text-sm text-muted-foreground">Map and route between your selected cities</p>
              </div>
            </div>
            <TripMap origin={origin.name} destination={destination.name} onDestinationLoad={setDestCoords} />
          </div>

          <DestinationWeather lat={destination.lat} lon={destination.lon} date={startDate} placeName={destination.name} />
        </div>

        <div className="mt-6 rounded-2xl border border-border bg-card p-6">
          <h2 className="text-xl font-medium text-foreground mb-4">Transport comparison</h2>
          <TransportComparison from={origin.name} to={destination.name} />
        </div>

        <CollapsibleSection title="Train routes" icon={<Train className="w-5 h-5" />} defaultOpen={false} badge="Search by station">
          <TrainRoutesSection defaultFrom={origin.name} defaultTo={destination.name} />
        </CollapsibleSection>

        <CollapsibleSection title="Bus routes" icon={<Bus className="w-5 h-5" />} defaultOpen={false} badge="Search by location">
          <BusRoutesSection defaultFrom={origin.name} defaultTo={destination.name} defaultDate={startDate} />
        </CollapsibleSection>

        {destCoords && (
          <CollapsibleSection title="Places to visit" icon={<MapPin className="w-5 h-5" />} defaultOpen={false}>
            <NearbyPlaces destination={destination.name} lat={destCoords.lat} lon={destCoords.lon} radius={5000} />
          </CollapsibleSection>
        )}

        <CollapsibleSection title="Day-by-day itinerary" icon={<Calendar className="w-5 h-5" />} defaultOpen={false} badge={`${days} days`}>
          <ItineraryTimeline days={days} destination={destination.name} />
        </CollapsibleSection>
      </div>
    </main>
  );
}

export default function TripsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center space-y-3">
            <div className="mx-auto h-10 w-10 rounded-full border-2 border-border border-t-primary animate-spin" />
            <p className="text-sm text-muted-foreground">Loading</p>
          </div>
        </div>
      }
    >
      <TripsContent />
    </Suspense>
  );
}
