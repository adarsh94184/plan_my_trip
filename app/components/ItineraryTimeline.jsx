"use client";

import { Coffee, Camera, Moon, MapPin } from "lucide-react";

export default function ItineraryTimeline({ days = 3, destination }) {
  const itinerary = Array.from({ length: days }, (_, i) => ({
    day: i + 1,
    activities: [
      { time: "09:00 AM", title: "Breakfast at a local cafe", icon: Coffee },
      { time: "11:00 AM", title: `Explore ${destination}`, icon: MapPin },
      { time: "02:00 PM", title: "Visit local landmarks", icon: Camera },
      { time: "08:00 PM", title: "Dinner nearby", icon: Moon },
    ],
  }));

  return (
    <section>
      <p className="mb-4 text-sm text-muted-foreground">
        A simple starting plan for {days} {days === 1 ? "day" : "days"} in {destination}.
      </p>
      <div className="space-y-6">
        {itinerary.map((day) => (
          <div key={day.day} className="relative border-l border-border pl-6">
            <div className="absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full bg-primary" />

            <h3 className="mb-3 text-base font-medium text-foreground">Day {day.day}</h3>

            <div className="space-y-3">
              {day.activities.map((act, idx) => {
                const Icon = act.icon;
                return (
                  <div key={idx} className="flex items-center gap-3 rounded-xl border border-border bg-background p-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-foreground">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground tabular-nums">{act.time}</p>
                      <p className="text-sm font-medium text-foreground">{act.title}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
