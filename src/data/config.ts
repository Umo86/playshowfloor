import app from "../../app.json" with { type: "json" };
export const title = app.title;
export const types = [
  {
    name: "Construction",
    audience: 115000,
    reference: 350,
    wanted: 4,
    pool: 520,
    public: false,
  },
  {
    name: "Food & hospitality",
    audience: 145000,
    reference: 340,
    wanted: 5,
    pool: 650,
    public: false,
  },
  {
    name: "Design & interiors",
    audience: 96000,
    reference: 380,
    wanted: 3,
    pool: 400,
    public: false,
  },
  {
    name: "Garden festival",
    audience: 170000,
    reference: 265,
    wanted: 6,
    pool: 500,
    public: true,
  },
  {
    name: "Adventure travel",
    audience: 155000,
    reference: 280,
    wanted: 5,
    pool: 460,
    public: true,
  },
];
export const departments = ["Sales", "Marketing", "Operations", "Leadership"];
export const roles = [
  ["Sales Executive", "Sales Manager", "Sponsorship Manager"],
  [
    "Marketing Executive",
    "Marketing Manager",
    "Content and Conference Producer",
  ],
  [
    "Operations Executive",
    "Operations Manager",
    "Floor Manager",
    "Health and Safety Adviser",
  ],
  ["Event Director"],
];
export const focus = [
  ["New business", "Rebookings", "Sponsors"],
  ["Registration", "Exhibitor leads"],
  ["Planning", "Exhibitor support", "Cost savings"],
  ["Leadership"],
];
export const channels = [
  [
    "Digital ads",
    "Email & data",
    "Trade press & PR",
    "Social & influencers",
    "Partnerships",
    "Outdoor",
  ],
  [
    "Registration & badges",
    "Security & stewarding",
    "Health & safety",
    "Electrics & rigging",
    "Signage",
    "Cleaning & waste",
    "Traffic & logistics",
    "Wi-Fi",
    "First aid",
    "Features & theatres",
  ],
  [
    "Commission",
    "Travel & meetings",
    "Sales materials",
    "Sales events",
    "Data & CRM",
  ],
];
export const traits = [
  "Closer",
  "Calm in a crisis",
  "Spreadsheet wizard",
  "Knows everyone",
  "Always on a call",
  "Early bird",
  "Perfectionist",
  "Team player",
];
export const needs = [
  "Energy",
  "Food & coffee",
  "Social",
  "Focus",
  "Recognition",
];
export const furniture = [
  "Extra desks",
  "Coffee machine",
  "Meeting room",
  "Plants",
  "Sofa",
  "Planning wall",
  "Larger studio",
];
export const costs = [1800, 1200, 4300, 320, 900, 1700, 8500];
export const sizes = [9, 12, 18, 18, 24, 36];
export const rules = {
  cash: 500000,
  overheads: 3000,
  loan: 100000,
  interest: 25000,
  limit: -50000,
  seconds: 40,
  saleable: 0.48,
  extras: 24,
  delivery: [49, 49, 72, 47, 53],
  ticketCost: 4.3,
  rep: 30,
  unlock: 48,
};
export const budgets = [100000, 145000, 18000];
export const colours = [
  "#09675c",
  "#ffaf50",
  "#e15f45",
  "#245379",
  "#82ba8c",
  "#f5deac",
  "#383c49",
  "#c83358",
];
export const skin = ["#ffce9f", "#e8a26d", "#a36040", "#693d30", "#f4b987"];
export const hair = ["#382825", "#854733", "#e5ae55", "#ded7ce", "#191b21"];
export const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
export function dateInfo(i: number) {
  return [0, 14, 32, 50, 51].includes(i)
    ? "Holiday"
    : [6, 18, 37, 44].includes(i)
      ? "Rival expo"
      : [9, 10, 19, 20, 36, 39, 40].includes(i)
        ? "Peak"
        : "Clear";
}
export const dateFactor = (i: number) =>
  ({ "Rival expo": 0.82, Holiday: 0.88, Peak: 1.08, Clear: 1 })[dateInfo(i)];
