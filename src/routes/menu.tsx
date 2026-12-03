import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { z } from "zod";

import { DrinkCard } from "@/components/coffee/DrinkCard";
import { drinksQuery } from "@/lib/coffee";
import { pageHead } from "@/lib/page-head";

const ALL = "All drinks";

const menuSearch = z.object({
  q: z.string().default(""),
  category: z.string().default(ALL),
  sort: z.string().default("featured"),
  inStock: z.boolean().default(false),
});

export const Route = createFileRoute("/menu")({
  validateSearch: menuSearch,
  head: () =>
    pageHead(
      "Menu",
      "Browse JavaShipped's coffees, from espresso to cold coffee, and order in a few taps.",
    ),
  loader: ({ context }) => context.queryClient.query({ ...drinksQuery, staleTime: "static" }),
  component: Menu,
});

function Menu(): React.JSX.Element {
  const { data: drinks } = useSuspenseQuery(drinksQuery);
  const { q, category, sort, inStock } = Route.useSearch();
  const navigate = Route.useNavigate();

  const categories = useMemo(
    () => [ALL, ...new Set(drinks.map((drink) => drink.category))],
    [drinks],
  );

  const filtered = useMemo(() => {
    const search = q.trim().toLowerCase();
    const result = drinks.filter((drink) => {
      const matchesSearch = `${drink.name} ${drink.description} ${drink.category}`
        .toLowerCase()
        .includes(search);
      const matchesCategory = category === ALL || drink.category === category;
      const matchesStock = !inStock || drink.stock > 0;
      return matchesSearch && matchesCategory && matchesStock;
    });
    if (sort === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sort === "price-low") {
      result.sort((a, b) => a.price - b.price);
    }
    if (sort === "price-high") {
      result.sort((a, b) => b.price - a.price);
    }
    return result;
  }, [drinks, q, category, inStock, sort]);

  const update = (patch: Partial<z.infer<typeof menuSearch>>): void => {
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });
  };

  return (
    <section className="menu-page">
      <div className="menu-hero">
        <div className="menu-hero-copy">
          <span className="eyebrow">
            <span className="eyebrow-dot" /> BREWED TO BRIGHTEN YOUR DAY
          </span>
          <h1>
            Find your <em>feel-good</em> drink.
          </h1>
          <p>
            Thoughtful favorites, crafted fresh and ready when you are. Find your next little moment
            of joy.
          </p>
          <div className="menu-hero-note">
            <span aria-hidden="true">✳</span> Made fresh to order <b>·</b> Good things, one cup at a
            time
          </div>
        </div>
        <div className="menu-hero-art" aria-hidden="true">
          <div className="menu-art-circle">
            <span>
              GOOD
              <br />
              COFFEE
            </span>
            <strong>☕</strong>
          </div>
          <span className="menu-art-spark menu-spark-one">✳</span>
          <span className="menu-art-spark menu-spark-two">✦</span>
          <span className="menu-art-label">
            YOUR DAILY
            <br />
            PICK-ME-UP
          </span>
        </div>
      </div>

      <div className="menu-toolbar">
        <div className="menu-toolbar-heading">
          <div>
            <span className="eyebrow">THE MENU</span>
            <h2>
              Something good, <em>brewing.</em>
            </h2>
          </div>
          <span className="menu-result-count">
            {filtered.length} {filtered.length === 1 ? "drink" : "drinks"}
          </span>
        </div>
        <div className="menu-controls">
          <label className="search-box menu-search">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Search drinks"
              placeholder="Search drinks or flavors"
              value={q}
              onChange={(e) => {
                update({ q: e.target.value });
              }}
            />
          </label>
          <label className="sort-control">
            Sort by
            <select
              aria-label="Sort menu"
              value={sort}
              onChange={(e) => {
                update({ sort: e.target.value });
              }}
            >
              <option value="featured">Featured</option>
              <option value="name">Name</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
          <label className="availability-toggle">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => {
                update({ inStock: e.target.checked });
              }}
            />
            <span>In stock</span>
          </label>
        </div>
        <div className="menu-categories" role="group" aria-label="Filter by category">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={`category-chip${category === item ? " is-active" : ""}`}
              aria-pressed={category === item}
              onClick={() => {
                update({ category: item });
              }}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filtered.length > 0 && (
        <div className="grid menu-grid">
          {filtered.map((drink) => (
            <DrinkCard key={drink.id} drink={drink} />
          ))}
        </div>
      )}
      {filtered.length === 0 && (
        <div className="empty-state menu-empty">
          <span aria-hidden="true">⌕</span>
          <h3>No drinks match those filters</h3>
          <p>Try another name, category, or availability setting.</p>
          <button
            className="secondary"
            type="button"
            onClick={() => {
              update({ q: "", category: ALL, sort: "featured", inStock: false });
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </section>
  );
}
