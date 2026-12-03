import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import { StatusBadge } from "@/components/coffee/StatusBadge";
import { cancelOrder, ORDER_STATUSES, orderQuery, orderRef } from "@/lib/coffee";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/track/$orderId")({
  head: () => {
    const base = pageHead(
      "Order tracker",
      "Follow your JavaShipped order from the counter to your door.",
    );
    return { meta: [...base.meta, { name: "robots", content: "noindex" }] };
  },
  loader: ({ context, params }) =>
    context.queryClient.query({ ...orderQuery(params.orderId), staleTime: "static" }),
  component: OrderTracking,
});

function OrderTracking(): React.JSX.Element {
  const { orderId } = Route.useParams();
  const queryClient = useQueryClient();
  const { data: order } = useSuspenseQuery({ ...orderQuery(orderId), refetchInterval: 3000 });
  const [cancelError, setCancelError] = useState("");

  const cancel = useMutation({
    mutationFn: (mobile: string): Promise<void> => cancelOrder(orderId, mobile),
    onSuccess: async () => {
      setCancelError("");
      await queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      await queryClient.invalidateQueries({ queryKey: ["drinks"] });
    },
    onError: (err) => {
      setCancelError(err.message);
    },
  });

  if (order === null) {
    return (
      <section className="order-tracking-page">
        <div className="empty-state">
          <span aria-hidden="true">☕</span>
          <h3>We couldn’t find that order</h3>
          <p>It may have been cancelled. You can look up your orders by mobile number.</p>
          <Link className="btn" to="/status">
            Find my orders
          </Link>
        </div>
      </section>
    );
  }

  const activeStage = ORDER_STATUSES.indexOf(order.status);

  return (
    <section className="order-tracking-page">
      <div className="page-heading compact-heading">
        <div>
          <span className="eyebrow">YOUR COFFEE, IN THE KNOW</span>
          <h1>
            Order <em>tracker.</em>
          </h1>
          <p>Here’s the latest status for your order.</p>
        </div>
        <Link className="text-link" to="/menu">
          Order another coffee <span aria-hidden="true">→</span>
        </Link>
      </div>
      <article className="card order-track-card">
        <div className="order-track-header">
          <div>
            <span className="eyebrow">ORDER REFERENCE</span>
            <h2>{orderRef(order.id)}</h2>
            <span className="order-date">Placed {new Date(order.created_at).toLocaleString()}</span>
          </div>
          <StatusBadge status={order.status} />
        </div>
        <div className="order-track-drink">
          <span className="drink-mini-icon" aria-hidden="true">
            ☕
          </span>
          <div>
            <strong>{order.drink_name}</strong>
            <span>
              {order.size} · Quantity {order.quantity}
            </span>
          </div>
          <strong className="kitchen-order-total">₹{order.total_amount}</strong>
        </div>
        <div className="order-track-timeline" aria-label={`Current order status: ${order.status}`}>
          {ORDER_STATUSES.map((stage, index) => (
            <div
              className={`progress-step${index <= activeStage ? " is-complete" : ""}${index === activeStage ? " is-current" : ""}`}
              key={stage}
            >
              <span>{index < activeStage ? "✓" : index + 1}</span>
              <small>{stage}</small>
            </div>
          ))}
        </div>
        <div className="current-status-panel">
          <span className="live-dot" />
          <div>
            <strong>Current status: {order.status}</strong>
            <p>Your order status will update as the barista prepares it.</p>
          </div>
        </div>
        {cancelError !== "" && (
          <div className="notice notice-error" role="alert">
            {cancelError}
          </div>
        )}
        <div className="order-track-actions">
          <Link className="btn" to="/menu">
            Back to menu
          </Link>
          {order.status === "Received" && (
            <button
              className="secondary cancel-button"
              type="button"
              disabled={cancel.isPending}
              onClick={() => {
                if (window.confirm("Cancel this order?")) {
                  setCancelError("");
                  cancel.mutate(order.mobile);
                }
              }}
            >
              {cancel.isPending ? "Cancelling…" : "Cancel order"}
            </button>
          )}
        </div>
      </article>
    </section>
  );
}
