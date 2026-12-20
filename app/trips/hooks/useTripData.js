"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TRIP_SEARCH_KEY, TRIP_MAX_AGE_MS, clearTripSearch, loadTripSearch } from "@/lib/trip";

export function useTripData() {
  const router = useRouter();
  const [tripData, setTripData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      const parsed = loadTripSearch();

      if (!parsed) {
        router.push("/");
        return;
      }

      if (!parsed.origin || !parsed.destination || !parsed.startDate || !parsed.endDate) {
        throw new Error("Invalid trip data");
      }

      if (parsed.timestamp && Date.now() - parsed.timestamp > TRIP_MAX_AGE_MS) {
        clearTripSearch();
        router.push("/");
        return;
      }

      setTripData(parsed);
    } catch (err) {
      console.error("Error loading trip data:", err);
      setError(err.message);
      clearTripSearch();
      router.push("/");
    } finally {
      setLoading(false);
    }
  }, [router]);

  return { tripData, loading, error };
}
