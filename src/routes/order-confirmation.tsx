import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { z } from "zod";

import { StatusBadge } from "@/components/coffee/StatusBadge";
import { orderQuery, orderRef } from "@/lib/coffee";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/order-confirmation")({
  validateSearch: z.object({ id: z.string().default("") }),
  loaderDeps: ({ search }) => ({ id: search.id }),
  head: () => {
    const base = pageHead("Order placed", "Your JavaShipped order is confirmed.");
    return { meta: [...base.meta, { name: "robots", content: "noindex" }] };
  },
  loader: ({ context, deps }) =>
    deps.id === ""
      ? null
      : context.queryClient.query({ ...orderQuery(deps.id), staleTime: "static" }),
  component: OrderConfirmation,
});

function OrderConfirmation(): React.JSX.Element {
  const { id } = Route.useSearch();
  if (id === "") {
    return <Navigate to="/menu" replace />;
  }
  return <Confirmation orderId={id} />;
}

function Confirmation({ orderId }: { orderId: string }): React.JSX.Element {
  const { data: order } = useSuspenseQuery(orderQuery(orderId));
  if (order === null) {
    return <Navigate to="/menu" replace />;
  }

  return (
    <section className="card confirm success-card order-confirmation-page">
      <span className="success-mark" aria-hidden="true">
        ✓
      </span>
      <span className="eyebrow">IT’S OFFICIALLY HAPPENING</span>
      <h1>
        Your coffee is
        <br />
        <em>on its way.</em>
      </h1>
      <p className="success-intro">
        Thanks, {order.customer_name}. Your order details are below. You can follow its status from
        the tracker.
      </p>
      <div className="confirmation-details">
        <div>
          <span>ORDER ID</span>
          <strong>{orderRef(order.id)}</strong>
        </div>
        <div>
          <span>YOUR COFFEE</span>
          <strong>{order.drink_name}</strong>
        </div>
        <div>
          <span>SIZE &amp; QUANTITY</span>
          <strong>
            {order.size} × {order.quantity}
          </strong>
        </div>
        <div>
          <span>TOTAL AMOUNT</span>
          <strong>₹{order.total_amount}</strong>
        </div>
      </div>
      <div className="success-status">
        <span>Current status</span>
        <StatusBadge status={order.status} />
      </div>
      <Link className="btn" to="/track/$orderId" params={{ orderId: order.id }}>
        Track this order <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
