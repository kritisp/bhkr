// Executed automatically by MongoDB Docker entrypoint via mongosh on first initialization.
const dbName = "javashipped";
const database = db.getSiblingDB(dbName);

const existingCollections = database.getCollectionNames();
for (const name of ["drinks", "customers", "orders", "users", "staff_invites"]) {
  if (!existingCollections.includes(name)) {
    database.createCollection(name);
  }
}

database.drinks.createIndex({ name: 1 }, { unique: true });
database.drinks.createIndex({ sort_order: 1 });
database.customers.createIndex({ mobile: 1 }, { unique: true });
database.orders.createIndex({ mobile: 1, created_at: -1 });
database.orders.createIndex({ customer_id: 1 });
database.orders.createIndex({ drink_id: 1 });
database.orders.createIndex({ created_at: -1 });
database.users.createIndex({ email: 1 }, { unique: true });
database.staff_invites.createIndex({ email: 1 }, { unique: true });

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
  database.drinks.updateOne({ name: drink.name }, { $setOnInsert: drink }, { upsert: true });
}

const invitedEmails = [
  "barista@javashipped.local",
  "staff@javashipped.local",
  "kitchen@javashipped.local",
];

for (const email of invitedEmails) {
  database.staff_invites.updateOne(
    { email },
    { $setOnInsert: { email, created_at: new Date() } },
    { upsert: true },
  );
}

print(`[mongosh] Initialized '${dbName}' database with ${drinks.length} drinks and staff invites.`);
