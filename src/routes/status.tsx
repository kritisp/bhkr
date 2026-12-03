import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";

import { StatusBadge } from "@/components/coffee/StatusBadge";
import {
  cancelOrder,
  MOBILE_PATTERN,
  ORDER_STATUSES,
  ordersByMobileQuery,
  orderRef,
} from "@/lib/coffee";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/status")({
  validateSearch: z.object({ mobile: z.string().default("") }),
  head: () =>
    pageHead(
      "My orders",
      "Enter the mobile number you ordered with to see and track your orders live.",
    ),
  component: OrderStatus,
});

function OrderStatus(): React.JSX.Element {
  const { mobile } = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [mobileInput, setMobileInput] = useState(mobile);
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");

  const lookupEnabled = MOBILE_PATTERN.test(mobile);
  const orders = useQuery({
    ...ordersByMobileQuery(mobile),
    enabled: lookupEnabled,
    refetchInterval: 5000,
  });

  const cancel = useMutation({
    mutationFn: (orderId: string): Promise<void> => cancelOrder(orderId, mobile),
    onSuccess: async () => {
      setMessage("Your order has been cancelled and the drink stock has been restored.");
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      await queryClient.invalidateQueries({ queryKey: ["drinks"] });
    },
    onError: (err) => {
      setFormError(err.message);
    },
  });

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const value = mobileInput.trim();
    if (!MOBILE_PATTERN.test(value)) {
      setFormError("Enter the same 10-digit mobile number used at checkout.");
      return;
    }
    setFormError("");
    setMessage("");
    void navigate({ to: ".", search: { mobile: value }, replace: true });
  };

  const list = orders.data ?? [];
  const error = formError === "" ? (orders.error?.message ?? "") : formError;

  return (
    <section className="status-page">
      <div className="page-heading status-heading">
        <div>
          <span className="eyebrow">YOUR COFFEE, IN THE KNOW</span>
          <h1>
            Good things are <em>brewing.</em>
          </h1>
          <p>Enter the mobile number used at checkout to see your latest orders.</p>
        </div>
        <div className="track-illustration" aria-hidden="true">
          <span>☕</span>
          <i>⌁</i>
        </div>
      </div>

      <form className="track-form" onSubmit={handleSubmit}>
        <label htmlFor="track-mobile">Mobile number</label>
        <div className="track-input-row">
          <input
            id="track-mobile"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            pattern="[0-9]{10}"
            maxLength={10}
            title="Enter exactly 10 digits"
            placeholder="Enter your 10-digit mobile number"
            value={mobileInput}
            onChange={(e) => {
              setMobileInput(e.target.value.replaceAll(/\D/gu, "").slice(0, 10));
            }}
            required
          />
          <button type="submit" className="btn">
            Find my orders <span aria-hidden="true">→</span>
          </button>
        </div>
      </form>

      {lookupEnabled && (
        <div className="results-heading">
          <div>
            <span className="eyebrow">ORDER UPDATES</span>
            <h2>Your orders</h2>
          </div>
          <span className="live-note">
            <span className="live-dot" /> Live · refreshes every 5 seconds
          </span>
        </div>
      )}
      {error !== "" && (
        <div className="notice notice-error" role="alert">
          {error}
        </div>
      )}
      {message !== "" && (
        <div className="notice notice-success" role="status">
          {message}
        </div>
      )}
      {lookupEnabled && orders.isPending && (
        <div className="loading-state">
          <span className="loading-dot" /> Looking up your orders…
        </div>
      )}
      {lookupEnabled && orders.isSuccess && list.length === 0 && (
        <div className="empty-state">
          <span aria-hidden="true">☕</span>
          <h3>No orders just yet</h3>
          <p>We couldn’t find any orders for this number. Check it and try again.</p>
        </div>
      )}

      <div className="order-list">
        {list.map((o) => {
          const activeStep = ORDER_STATUSES.indexOf(o.status);
          return (
            <article key={o.id} className="card order-item">
              <div className="order-item-top">
                <div>
                  <span className="eyebrow">ORDER REF · {orderRef(o.id)}</span>
                  <h3>{o.drink_name}</h3>
                  <span className="order-date">
                    Placed {new Date(o.created_at).toLocaleString()}
                  </span>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="order-detail-grid">
                <div>
                  <span>SIZE &amp; QUANTITY</span>
                  <strong>
                    {o.size} <span aria-hidden="true">×</span> {o.quantity}
                  </strong>
                </div>
                <div>
                  <span>TOTAL</span>
                  <strong>₹{o.total_amount}</strong>
                </div>
                <div className="delivery-detail">
                  <span>DELIVERING TO</span>
                  <strong>{o.delivery_address}</strong>
                </div>
              </div>
              <div className="order-progress" aria-label={`Order status: ${o.status}`}>
                {ORDER_STATUSES.map((status, index) => (
                  <div
                    className={`progress-step${index <= activeStep ? " is-complete" : ""}`}
                    key={status}
                  >
                    <span>{index < activeStep ? "✓" : index + 1}</span>
                    <small>{status}</small>
                  </div>
                ))}
              </div>
              <div className="order-item-bottom">
                <Link className="muted" to="/track/$orderId" params={{ orderId: o.id }}>
                  Open tracker →
                </Link>
                {o.status === "Received" && (
                  <button
                    className="secondary cancel-button"
                    type="button"
                    disabled={cancel.isPending}
                    onClick={() => {
                      if (window.confirm("Cancel this order?")) {
                        setFormError("");
                        cancel.mutate(o.id);
                      }
                    }}
                  >
                    {cancel.isPending && cancel.variables === o.id ? "Cancelling…" : "Cancel order"}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
