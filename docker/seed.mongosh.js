// Standalone idempotent mongosh seed script.
// Usage: mongosh "mongodb://localhost:27017/javashipped" docker/seed.mongosh.js
const targetDb = db.getSiblingDB("javashipped");

const drinks = [
  {
    name: "Espresso",
    category: "Espresso & Brew",
    description: "A rich, concentrated shot with a smooth crema and a bold finish.",
    price: 120,
    image: "/images/espresso.svg",
    stock: 30,
    sort_order: 1,
  },
  {
    name: "Americano",
    category: "Espresso & Brew",
    description: "A beautifully balanced espresso lengthened with hot water.",
    price: 150,
    image: "/images/americano.svg",
    stock: 25,
    sort_order: 2,
  },
  {
    name: "Cappuccino",
    category: "Milk Coffee",
    description: "Velvety foam, steamed milk, and espresso in perfect harmony.",
    price: 180,
    image: "/images/cappuccino.svg",
    stock: 25,
    sort_order: 3,
  },
  {
    name: "Latte",
    category: "Milk Coffee",
    description: "Smooth espresso and silky steamed milk, made for slow sips.",
    price: 190,
    image: "/images/latte.svg",
    stock: 40,
    sort_order: 4,
  },
  {
    name: "Mocha",
    category: "Milk Coffee",
    description: "Espresso, mellow chocolate, and milk in one comforting cup.",
    price: 200,
    image: "/images/mocha.svg",
    stock: 0,
    sort_order: 5,
  },
  {
    name: "Cold Coffee",
    category: "Iced Coffee",
    description: "Chilled blended coffee with milk and ice for a refreshing lift.",
    price: 210,
    image: "/images/cold-coffee.svg",
    stock: 20,
    sort_order: 6,
  },
];

for (const drink of drinks) {
  targetDb.drinks.updateOne({ name: drink.name }, { $setOnInsert: drink }, { upsert: true });
}

for (const email of [
  "barista@javashipped.local",
  "staff@javashipped.local",
  "kitchen@javashipped.local",
]) {
  targetDb.staff_invites.updateOne(
    { email },
    { $setOnInsert: { email, created_at: new Date() } },
    { upsert: true },
  );
}

print(`[mongosh] Drink count: ${targetDb.drinks.countDocuments()}`);
print(`[mongosh] Staff invite count: ${targetDb.staff_invites.countDocuments()}`);
