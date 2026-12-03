export interface SeedDrinkInput {
  name: string;
  category: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  sort_order: number;
}

export const INITIAL_DRINKS: ReadonlyArray<SeedDrinkInput> = [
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
