// src/lib/locations.ts  (used by both the browser and the server)
// Where produce ships from, and where buyers collect it.
// Coordinates are approximate placeholders. In Step B (the live map) we'll set the exact pins:
// in Google Maps, right-click the spot and click the numbers at the top of the menu to copy them.

export interface Place {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

/** For now every product ships from one place. */
export const ORIGIN: Place = { id: "ipata-market", name: "Ipata Market", lat: 8.5113, lng: 4.5719 };

export const DROPOFFS: Place[] = [
  { id: "unilorin-park", name: "Unilorin Park", lat: 8.4799, lng: 4.6757 },
  { id: "pepsi", name: "Pepsi", lat: 8.4835, lng: 4.6735 },
  { id: "nutric", name: "NutriC", lat: 8.4818, lng: 4.6712 },
];

export const dropoffById = (id?: string) => DROPOFFS.find((d) => d.id === id);  