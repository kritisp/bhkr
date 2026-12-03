import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { StaffGate } from "@/components/coffee/StaffGate";
import { allOrdersQuery, summarizeOrders } from "@/lib/coffee";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/analytics")({
  head: () => {
    const base = pageHead("Analytics", "Orders, sales and the most popular drinks at JavaShipped.");
    return { meta: [...base.meta, { name: "robots", content: "noindex" }] };
  },
  component: AnalyticsPage,
});

function AnalyticsPage(): React.JSX.Element {
  return (
    <StaffGate>
      <Analytics />
    </StaffGate>
  );
}

function Heading(): React.JSX.Element {
  return (
    <div className="page-heading analytics-heading">
      <div>
        <span className="eyebrow">THE NUMBERS BEHIND THE BREW</span>
        <h1>
          A fresh look at <em>what’s brewing.</em>
        </h1>
        <p>Understand what’s selling and celebrate the drinks your customers love.</p>
      </div>
      <span className="analytics-sparkle" aria-hidden="true">
        ✳
      </span>
    </div>
  );
}

function Analytics(): React.JSX.Element {
  const orders = useQuery(allOrdersQuery);

  if (orders.isError) {
    return (
      <section className="analytics-page">
        <Heading />
        <div className="notice notice-error" role="alert">
          We couldn’t load analytics right now. {orders.error.message}
        </div>
      </section>
    );
  }
  if (orders.isPending) {
    return (
      <section className="analytics-page">
        <Heading />
        <div className="loading-state">
          <span className="loading-dot" /> Gathering the latest numbers…
        </div>
      </section>
    );
  }

  const data = summarizeOrders(orders.data);
  const topDrink = data.perDrink[0];

  return (
    <section className="analytics-page">
      <div className="analytics-topline">
        <span className="analytics-period">
          <span className="live-dot" /> Business overview
        </span>
        <button
          className="secondary refresh-button"
          type="button"
          onClick={() => {
            void orders.refetch();
          }}
          disabled={orders.isFetching}
        >
          <span aria-hidden="true">↻</span> {orders.isFetching ? "Updating…" : "Refresh data"}
        </button>
      </div>
      <Heading />

      <div className="stats analytics-stats">
        <div className="card stat stat-orders">
          <span className="stat-icon" aria-hidden="true">
            ↗
          </span>
          <span className="stat-label">TOTAL ORDERS</span>
          <strong>{data.totalOrders.toLocaleString()}</strong>
          <small>Orders placed so far</small>
          <span className="stat-decoration" aria-hidden="true">
            ORDERS
          </span>
        </div>
        <div className="card stat stat-sales">
          <span className="stat-icon" aria-hidden="true">
            ₹
          </span>
          <span className="stat-label">TOTAL SALES</span>
          <strong>₹{data.totalSales.toLocaleString()}</strong>
          <small>Across all orders</small>
          <span className="stat-decoration" aria-hidden="true">
            SALES
          </span>
        </div>
        <div className="card stat stat-average">
          <span className="stat-icon" aria-hidden="true">
            ☕
          </span>
          <span className="stat-label">DRINKS SOLD</span>
          <strong>{data.totalDrinksSold.toLocaleString()}</strong>
          <small>Individual drinks ordered</small>
          <span className="stat-decoration" aria-hidden="true">
            SOLD
          </span>
        </div>
        <div className="card stat stat-average">
          <span className="stat-icon" aria-hidden="true">
            ✓
          </span>
          <span className="stat-label">COMPLETED ORDERS</span>
          <strong>{data.totalCompletedOrders.toLocaleString()}</strong>
          <small>Delivered orders</small>
          <span className="stat-decoration" aria-hidden="true">
            DONE
          </span>
        </div>
        <div className="card stat stat-favorite">
          <span className="stat-icon" aria-hidden="true">
            ✦
          </span>
          <span className="stat-label">TOP SELLER</span>
          <strong className="top-drink-name">{topDrink?.name ?? "—"}</strong>
          <small>
            {topDrink === undefined
              ? "Your next favorite is waiting"
              : `${topDrink.orders} ${topDrink.orders === 1 ? "order" : "orders"}`}
          </small>
          <span className="stat-decoration" aria-hidden="true">
            FAVORITE
          </span>
        </div>
      </div>

      <div className="analytics-card card">
        <div className="analytics-card-heading">
          <div>
            <span className="eyebrow">CROWD FAVORITES</span>
            <h2>Orders by drink</h2>
            <p>See what’s finding its way into everyone’s cup.</p>
          </div>
          <span className="orders-pill">{data.totalOrders.toLocaleString()} total orders</span>
        </div>
        {data.perDrink.length === 0 && (
          <div className="analytics-empty">
            <span aria-hidden="true">☕</span>
            <p>No orders to chart yet. The first cup is just around the corner.</p>
          </div>
        )}
        {data.perDrink.map((drink, index) => (
          <div key={drink.name} className="bar-row">
            <div className="bar-label">
              <span className="bar-rank">{String(index + 1).padStart(2, "0")}</span>
              <strong>{drink.name}</strong>
              <span>
                {drink.orders} {drink.orders === 1 ? "order" : "orders"} <b>·</b> ₹
                {drink.sales.toLocaleString()} sales <b>·</b> {drink.percent}%
              </span>
            </div>
            <div className="bar">
              <div style={{ width: `${Math.min(100, Math.max(0, drink.percent))}%` }} />
            </div>
          </div>
        ))}
        {data.perDrink.length > 0 && (
          <div className="analytics-footnote">
            <span className="caption-dot" /> Popularity is based on order volume
          </div>
        )}
      </div>
    </section>
  );
}
