export type Venue = {
  name: string;
  city: string;
  size: number;
  halls: number;
  source: string;
  checked: string;
  rate: number;
  tier: "Starter" | "Mid" | "Major";
  ratings: number[];
};

// Ratings are gameplay modifiers (transport, hotels, prestige, loading access,
// local audience), not published venue scores.
export const venues: Venue[] = [
  {
    name: "SEC Centre",
    city: "Glasgow",
    size: 22_355,
    halls: 5,
    source: "https://www.sec.co.uk/organise-an-event/exhibitions",
    checked: "2026-12-15",
    rate: 4.5,
    tier: "Starter",
    ratings: [4, 3, 3, 4, 4],
  },
  {
    name: "Harrogate Convention Centre",
    city: "Harrogate",
    size: 11163,
    halls: 6,
    source:
      "https://www.harrogateconventioncentre.co.uk/organisers/venue-capacities",
    checked: "2026-12-15",
    rate: 4.1,
    tier: "Starter",
    ratings: [3, 4, 3, 3, 3],
  },
  {
    name: "Business Design Centre",
    city: "London",
    size: 4027.5,
    halls: 1,
    source:
      "https://www.businessdesigncentre.co.uk/organisers/spaces/mezzanine/",
    checked: "2026-12-15",
    rate: 5.2,
    tier: "Starter",
    ratings: [5, 4, 4, 2, 5],
  },
  {
    name: "Exhibition Centre Liverpool",
    city: "Liverpool",
    size: 8_100,
    halls: 3,
    source:
      "https://www.exhibitioncentreliverpool.com/about-us/who-we-are/history/",
    checked: "2026-12-15",
    rate: 5.25,
    tier: "Mid",
    ratings: [3, 3, 2, 3, 3],
  },
  {
    name: "ExCeL London",
    city: "London",
    size: 87_328,
    halls: 2,
    source:
      "https://www.excel.london/visitor/destination-london/exhibitor/venue-services/organiser/venue-spaces/event-halls",
    checked: "2026-12-15",
    rate: 8.5,
    tier: "Major",
    ratings: [5, 5, 5, 5, 5],
  },
  {
    name: "The NEC",
    city: "Birmingham",
    size: 186_000,
    halls: 18,
    source: "https://www.thenec.co.uk/organisers/conferences/",
    checked: "2026-12-15",
    rate: 7.5,
    tier: "Major",
    ratings: [5, 4, 5, 5, 4],
  },
];

export const disclaimer =
  "Venue names and approximate sizes are real. Prices, availability and events are fictional. Not affiliated with or endorsed by any venue.";
