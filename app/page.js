"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowRight } from "lucide-react";
import SearchForm from "./components/SearchForm";
import PopularRoutes from "./components/PopularRoutes";

const LeafletMap = dynamic(() => import("./components/LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-muted text-sm text-muted-foreground">
      Loading map
    </div>
  ),
});

export default function Home() {
  const [mapOrigin, setMapOrigin] = useState(null);
  const [mapDestination, setMapDestination] = useState(null);

  const handleLocationChange = (type, data) => {
    if (type === "origin") setMapOrigin(data);
    if (type === "destination") setMapDestination(data);
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-6 py-8 lg:px-8 lg:py-12">
        <header className="flex items-center justify-between border-b border-border pb-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-primary" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-primary" />
              <span className="h-px w-8 bg-primary/60" />
              <span className="h-2 w-2 rounded-full border border-primary bg-background" />
            </div>
            <span className="font-heading text-lg font-medium tracking-tight text-foreground">TripWise</span>
          </div>
          <p className="hidden text-sm text-muted-foreground sm:block">Plan routes across trains, buses, flights, and cabs</p>
        </header>

        <div className="grid flex-1 grid-cols-1 gap-8 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
          <section className="lg:col-span-6">
            <p className="mb-4 text-sm text-muted-foreground">Trip planner</p>
            <h1 className="max-w-[720px] font-heading text-[40px] font-medium leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[56px]">
              Compare ways to get there before you book.
            </h1>
            <p className="mt-6 max-w-[560px] text-base leading-7 text-muted-foreground sm:text-lg">
              Enter two cities, set your dates, and see route options on one map.
            </p>

            <div className="mt-10">
              <SearchForm onLocationChange={handleLocationChange} />
            </div>
          </section>

          <section className="lg:col-span-6">
            <div className="flex h-full min-h-[420px] flex-col overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Route map</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {mapOrigin?.name || "Origin"} <span className="mx-2 text-primary">to</span> {mapDestination?.name || "Destination"}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-primary/70" />
                  Map view
                </div>
              </div>

              <div className="min-h-[360px] flex-1 bg-muted">
                <LeafletMap origin={mapOrigin} destination={mapDestination} onLocationSelect={() => {}} />
              </div>
            </div>
          </section>
        </div>

        <section className="border-t border-border pt-10">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Popular routes</p>
              <h2 className="mt-2 font-heading text-2xl font-medium tracking-tight text-foreground">Start with a common trip</h2>
            </div>
            <p className="hidden text-sm text-muted-foreground md:block">Choose a route to fill the planner</p>
          </div>
          <PopularRoutes />
        </section>
      </div>
    </main>
  );
}

