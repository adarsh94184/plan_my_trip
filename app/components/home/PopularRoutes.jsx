"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { buildTripSearch, saveTripSearch } from "@/lib/trip";
import { format, addDays } from "date-fns";

const SUGGESTED_ROUTES = [
  {
    id: "una-dharamshala",
    origin: { name: "Una, Himachal Pradesh", lat: 31.4685, lon: 76.2708 },
    destination: { name: "Dharamshala, Himachal Pradesh", lat: 32.219, lon: 76.3234 },
    image: "https://upload.wikimedia.org/wikipedia/commons/a/a6/Dharamshala_03_%28Cropped%29.jpg",
    title: "Una to Dharamshala",
    description: "Mountain route in Himachal Pradesh",
  },
  {
    id: "delhi-nainital",
    origin: { name: "New Delhi, Delhi", lat: 28.6139, lon: 77.209 },
    destination: { name: "Nainital, Uttarakhand", lat: 29.3919, lon: 79.4542 },
    image: "https://upload.wikimedia.org/wikipedia/commons/6/6f/Nainital_metro.jpg",
    title: "Delhi to Nainital",
    description: "Weekend route to the Kumaon hills",
  },
  {
    id: "mumbai-goa",
    origin: { name: "Mumbai, Maharashtra", lat: 19.076, lon: 72.8777 },
    destination: { name: "Goa", lat: 15.2993, lon: 74.124 },
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?q=80&w=800&auto=format&fit=crop",
    title: "Mumbai to Goa",
    description: "Coastal route from Maharashtra to Goa",
  },
  {
    id: "bangalore-ooty",
    origin: { name: "Bengaluru, Karnataka", lat: 12.9716, lon: 77.5946 },
    destination: { name: "Ooty, Tamil Nadu", lat: 11.41, lon: 76.695 },
    image: "https://hblimg.mmtcdn.com/content/hubble/img/destimg/mmt/destination/m_Ooty_main_tv_destination_img_1_l_764_1269.jpg",
    title: "Bangalore to Ooty",
    description: "Drive into the Nilgiri hills",
  },
];

export default function PopularRoutes() {
  const router = useRouter();

  const handleRouteSelect = (route) => {
    const today = new Date();
    const tripData = buildTripSearch({
      origin: route.origin,
      destination: route.destination,
      startDate: format(today, "yyyy-MM-dd"),
      endDate: format(addDays(today, 3), "yyyy-MM-dd"),
    });

    saveTripSearch(tripData);
    router.push("/trips");
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      {SUGGESTED_ROUTES.map((route) => (
        <button
          key={route.id}
          type="button"
          onClick={() => handleRouteSelect(route)}
          className="group overflow-hidden rounded-2xl border border-border bg-card text-left transition-colors duration-150 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <div className="relative aspect-[4/3] overflow-hidden bg-muted">
            <img src={route.image} alt={route.title} className="h-full w-full object-cover" loading="lazy" />
          </div>
          <div className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-medium text-foreground">{route.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{route.description}</p>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-1" />
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
