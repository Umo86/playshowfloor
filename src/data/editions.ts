export const editions = {
  free: { name: "Free", cash: 500000, fast: false, commercial: false },
  pro: { name: "Pro", cash: 750000, fast: true, commercial: true },
};
export type Edition = keyof typeof editions;
export const pace = { day: 3600, weekDays: 7, periods: 5, fast: 60 };
export const offers = [
  {
    title: "Badge sponsor",
    partner: "Brassbutton Print",
    fee: 16000,
    cost: 3500,
    minimum: 1000,
    detail:
      "Print a partner strip on every badge. Lose one visitor satisfaction point to extra branding.",
    penalty: 1,
  },
  {
    title: "Theatre naming rights",
    partner: "Crownbeck Audio",
    fee: 35000,
    cost: 11000,
    minimum: 6500,
    detail:
      "Fund a sponsor-led stage. Two points off exhibitor satisfaction for less independent programming.",
    penalty: 2,
  },
  {
    title: "Supplier workshops",
    partner: "Briarholt Training",
    fee: 23000,
    cost: 8200,
    minimum: 3500,
    detail:
      "Sell training places. The teaching team needs one extra day of preparation.",
    penalty: 0,
  },
  {
    title: "Premium meeting lounge",
    partner: "Bellwick House Hotels",
    fee: 28000,
    cost: 14000,
    minimum: 5000,
    detail:
      "Sell hosted meetings and give exhibitors a quiet space. Includes staffing and catering.",
    penalty: -2,
  },
  {
    title: "Digital show guide",
    partner: "Page & Plover Media",
    fee: 11500,
    cost: 4100,
    minimum: 2000,
    detail:
      "Sell enhanced listings. A proofing round will occupy the marketing team.",
    penalty: 0,
  },
];
