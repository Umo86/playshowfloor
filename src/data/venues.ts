export type Venue = {
  name: string;
  city: string;
  size: number;
  halls: number;
  rate: number;
  tier: "Starter" | "Mid" | "Major";
  ratings: number[];
};

// The array position is the venue ID in saved games. The ratings adjust
// transport, hotels, prestige, loading access and local audience in that order.
export const venues: Venue[] = [
  {
    name: "Kelwick Hall",
    city: "Glasgow",
    size: 22_355,
    halls: 5,
    rate: 4.5,
    tier: "Starter",
    ratings: [4, 3, 3, 4, 4],
  },
  {
    name: "Bracken Pavilions",
    city: "Harrogate",
    size: 11163,
    halls: 6,
    rate: 4.1,
    tier: "Starter",
    ratings: [3, 4, 3, 3, 3],
  },
  {
    name: "The Loom Gallery",
    city: "London",
    size: 4027.5,
    halls: 1,
    rate: 5.2,
    tier: "Starter",
    ratings: [5, 4, 4, 2, 5],
  },
  {
    name: "Tidegate Quay",
    city: "Liverpool",
    size: 8_100,
    halls: 3,
    rate: 5.25,
    tier: "Mid",
    ratings: [3, 3, 2, 3, 3],
  },
  {
    name: "East Lantern Dock",
    city: "London",
    size: 87_328,
    halls: 2,
    rate: 8.5,
    tier: "Major",
    ratings: [5, 5, 5, 5, 5],
  },
  {
    name: "Crownmere Park",
    city: "Birmingham",
    size: 186_000,
    halls: 18,
    rate: 7.5,
    tier: "Major",
    ratings: [5, 4, 5, 5, 4],
  },
];

export const disclaimer =
  "Venues, hire rates, ratings and availability are fictional.";
