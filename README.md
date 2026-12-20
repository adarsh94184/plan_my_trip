# TripWise

TripWise is a Next.js trip planner that helps compare travel options between two places in one view.

It combines route search, a live map, and transport comparisons (train, bus, flight, and cab estimates) so you can pick a route faster.

## Features

- Search trips by origin, destination, and date
- Autocomplete/location search with current location support
- Interactive route map (Leaflet + Geoapify tiles)
- Train route lookup using RailRadar data
- Bus route options with estimated fares and schedules
- Multi-mode transport comparison on the trip page
- Nearby places and trip summary views
- Debounced search and loading skeletons for smoother UI

## Tech Stack

- Next.js 16 (App Router)
- React 19
- Tailwind CSS 4
- Framer Motion
- Leaflet / React Leaflet
- Geoapify APIs
- RailRadar API

## Project Structure

```text
app/
  api/            API routes (geocode, places, transport, railradar)
  components/     UI components (search, map, routes, comparison)
  trips/          Trip results page
lib/              Data/util helpers
docs/             API notes
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Copy `env.example` to `.env.local` and fill in your keys:

```bash
GEOCODING=<YOUR_GEOAPIFY_KEY>
RAILRADAR_API=<YOUR_RAILRADAR_KEY>
```

Notes:
- `GEOCODING` is used for geocoding and Geoapify-powered map/place requests.
- `RAILRADAR_API` is used for train search and live train data.

### 3. Run the app

```bash
npm run dev
```

Open http://localhost:3000

## Scripts

- `npm run dev` - start development server
- `npm run build` - build for production
- `npm run start` - run production build
- `npm run lint` - run ESLint

## Current Status

Implemented:
- Geocoding and place search
- Train search/routes and live status integration
- Transport comparison UI with fallback logic
- Map and trip details pages

Still mock/estimated:
- Flight prices
- Bus prices
- Cab/car prices
- Booking links

See `TODO.txt` for the full roadmap.

## Notes

- Pricing shown in the app is in INR.
- For long distances, some transport options use estimated fallbacks because of API limits.
- This project is under active development.
