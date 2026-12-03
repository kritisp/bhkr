import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { StaffGate } from "@/components/coffee/StaffGate";
import { StatusBadge } from "@/components/coffee/StatusBadge";
import {
  advanceOrderStatus,
  allOrdersQuery,
  nextStatus,
  ORDER_STATUSES,
  orderRef,
} from "@/lib/coffee";
import type { Order } from "@/lib/coffee";
import { pageHead } from "@/lib/page-head";

const ACTION_LABELS = new Map<string, string>([
  ["Being Prepared", "Start preparing"],
  ["Delivered", "Mark delivered"],
]);

export const Route = createFileRoute("/kitchen")({
  head: () => {
    const base = pageHead("Kitchen", "The live JavaShipped order board for baristas.");
    return { meta: [...base.meta, { name: "robots", content: "noindex" }] };
  },
  component: KitchenPage,
});

function KitchenPage(): React.JSX.Element {
  return (
    <StaffGate>
      <Kitchen />
    </StaffGate>
  );
}

function Kitchen(): React.JSX.Element {
  const queryClient = useQueryClient();
  const orders = useQuery({ ...allOrdersQuery, refetchInterval: 10_000 });
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [actionError, setActionError] = useState("");

  const advance = useMutation({
    mutationFn: async (order: Order): Promise<void> => {
      const next = nextStatus(order.status);
      if (next === null) {
        throw new Error("This order is already delivered");
      }
      await advanceOrderStatus(order.id, next);
    },
    onSuccess: async () => {
      setActionError("");
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
    },
    onError: (err) => {
      setActionError(err.message);
    },
  });

  const list = useMemo(() => orders.data ?? [], [orders.data]);
  const countFor = (status: string): number =>
    list.filter((order) => order.status === status).length;

  const visible = useMemo(() => {
    const search = query.trim().toLowerCase();
    return list.filter((order) => {
      const matchesStatus = filter === "All" || order.status === filter;
      const haystack = `${orderRef(order.id)} ${order.customer_name} ${order.mobile} ${order.drink_name} ${order.delivery_address}`;
      return matchesStatus && haystack.toLowerCase().includes(search);
    });
  }, [list, filter, query]);

  const error = actionError === "" ? (orders.error?.message ?? "") : actionError;
  const loading = orders.isFetching;

  return (
    <section className="kitchen-page">
      <div className="kitchen-topline">
        <div>
          <span className="eyebrow">
            <span className="live-dot" /> BARISTA WORKSPACE
          </span>
          <span className="kitchen-live-label">Live order board</span>
        </div>
        <button
          className="secondary refresh-button"
          type="button"
          onClick={() => {
            void orders.refetch();
          }}
          disabled={loading}
        >
          <span aria-hidden="true">↻</span> {loading ? "Refreshing…" : "Refresh orders"}
        </button>
      </div>
      <div className="page-heading kitchen-heading">
        <div>
          <h1>
            Good morning, <em>baristas.</em>
          </h1>
          <p>Every great cup starts here. Keep orders moving from the counter to the customer.</p>
        </div>
      </div>
      {error !== "" && (
        <div className="notice notice-error" role="alert">
          {error}
        </div>
      )}
      <div className="kitchen-metrics">
        <article className="kitchen-metric kitchen-metric-total">
          <span className="metric-icon" aria-hidden="true">
            ▤
          </span>
          <span className="metric-label">ALL ORDERS</span>
          <strong>{list.length}</strong>
          <small>on the board</small>
        </article>
        <article className="kitchen-metric">
          <span className="metric-icon metric-icon-new" aria-hidden="true">
            ✳
          </span>
          <span className="metric-label">NEW</span>
          <strong>{countFor("Received")}</strong>
          <small>awaiting a barista</small>
        </article>
        <article className="kitchen-metric">
          <span className="metric-icon metric-icon-prep" aria-hidden="true">
            ☕
          </span>
          <span className="metric-label">IN PREPARATION</span>
          <strong>{countFor("Being Prepared")}</strong>
          <small>being made with care</small>
        </article>
        <article className="kitchen-metric">
          <span className="metric-icon metric-icon-done" aria-hidden="true">
            ✓
          </span>
          <span className="metric-label">COMPLETED</span>
          <strong>{countFor("Delivered")}</strong>
          <small>delivered</small>
        </article>
      </div>

      <div className="orders-board-header">
        <div>
          <span className="eyebrow">THE ORDER QUEUE</span>
          <h2>
            On the <em>board.</em>
          </h2>
        </div>
        <label className="search-box kitchen-search">
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Search orders"
            placeholder="Search customer, drink, or order"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
          />
        </label>
      </div>
      <div className="kitchen-filters" role="group" aria-label="Filter orders by status">
        {["All", ...ORDER_STATUSES].map((status) => (
          <button
            key={status}
            type="button"
            className={`category-chip${filter === status ? " is-active" : ""}`}
            aria-pressed={filter === status}
            onClick={() => {
              setFilter(status);
            }}
          >
            {status}
            <span>{status === "All" ? list.length : countFor(status)}</span>
          </button>
        ))}
      </div>

      {orders.isPending && (
        <div className="loading-state">
          <span className="loading-dot" /> Loading the latest orders…
        </div>
      )}
      {orders.isSuccess && list.length === 0 && (
        <div className="empty-state kitchen-empty">
          <span aria-hidden="true">☕</span>
          <h3>All quiet for now</h3>
          <p>New customer orders will show up here when they’re placed.</p>
        </div>
      )}
      {list.length > 0 && visible.length === 0 && (
        <div className="empty-state kitchen-empty">
          <span aria-hidden="true">⌕</span>
          <h3>No orders in this view</h3>
          <p>Try another status or search term.</p>
        </div>
      )}
      {visible.length > 0 && (
        <div className="order-board">
          {visible.map((order) => {
            const next = nextStatus(order.status);
            return (
              <article className="kitchen-order-card card" key={order.id}>
                <div className="kitchen-order-top">
                  <div>
                    <span className="order-reference">
                      ORDER <span title={order.id}>{orderRef(order.id)}</span>
                    </span>
                    <h3>{order.customer_name}</h3>
                    <span className="order-mobile">{order.mobile}</span>
                    <span className="order-date">
                      Placed {new Date(order.created_at).toLocaleString()}
                    </span>
                  </div>
                  <StatusBadge status={order.status} />
                </div>
                <div className="kitchen-order-drink">
                  <span className="drink-mini-icon" aria-hidden="true">
                    ☕
                  </span>
                  <div>
                    <strong>{order.drink_name}</strong>
                    <span>
                      {order.size} <b>·</b> Qty {order.quantity}
                    </span>
                  </div>
                  <strong className="kitchen-order-total">₹{order.total_amount}</strong>
                </div>
                <div className="kitchen-order-address">
                  <span>DELIVER TO</span>
                  <p>{order.delivery_address}</p>
                </div>
                <div className="kitchen-order-action">
                  {next === null ? (
                    <span className="completed-note">
                      <span aria-hidden="true">✓</span> Order completed
                    </span>
                  ) : (
                    <button
                      className="btn"
                      type="button"
                      onClick={() => {
                        advance.mutate(order);
                      }}
                      disabled={advance.isPending}
                    >
                      {advance.isPending && advance.variables.id === order.id
                        ? "Updating…"
                        : (ACTION_LABELS.get(next) ?? next)}
                      <span aria-hidden="true">→</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
