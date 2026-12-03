import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { drinksQuery, MOBILE_PATTERN, placeOrder as submitOrder } from "@/lib/coffee";
import type { Order } from "@/lib/coffee";
import { pageHead } from "@/lib/page-head";

interface OrderFormValues {
  customerName: string;
  mobile: string;
  size: string;
  quantity: string;
  deliveryAddress: string;
}

const START: OrderFormValues = {
  customerName: "",
  mobile: "",
  size: "Medium",
  quantity: "1",
  deliveryAddress: "",
};

export const Route = createFileRoute("/order/$drinkId")({
  head: () =>
    pageHead(
      "Place your order",
      "Choose a size and quantity and we'll bring your coffee to your door.",
    ),
  loader: ({ context }) => context.queryClient.query({ ...drinksQuery, staleTime: "static" }),
  component: OrderForm,
});

function OrderForm(): React.JSX.Element {
  const { drinkId } = Route.useParams();
  const { data: drinks } = useSuspenseQuery(drinksQuery);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<OrderFormValues>(START);
  const [error, setError] = useState("");

  const placeOrder = useMutation({
    mutationFn: (values: OrderFormValues & { drinkId: string }): Promise<Order> =>
      submitOrder({
        customerName: values.customerName,
        mobile: values.mobile,
        drinkId: values.drinkId,
        size: values.size,
        quantity: Number(values.quantity),
        deliveryAddress: values.deliveryAddress,
      }),
    onSuccess: async (order) => {
      await queryClient.invalidateQueries({ queryKey: ["drinks"] });
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      await navigate({ to: "/order-confirmation", search: { id: order.id }, replace: true });
    },
    onError: async (err) => {
      setError(err.message);
      await queryClient.invalidateQueries({ queryKey: ["drinks"] });
    },
  });

  const drink = drinks.find((item) => item.id === drinkId);
  if (drink === undefined) {
    return <Navigate to="/menu" replace />;
  }

  const stock = drink.stock;
  const price = drink.price;
  const quantity = Number(form.quantity) || 0;

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setError("");
    const qty = Number(form.quantity);
    if (form.customerName.trim() === "" || form.deliveryAddress.trim() === "") {
      setError("Please enter your name and delivery address.");
      return;
    }
    if (!MOBILE_PATTERN.test(form.mobile)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!Number.isInteger(qty) || qty < 1) {
      setError("Quantity must be at least 1.");
      return;
    }
    if (qty > stock) {
      setError(`Only ${stock} ${stock === 1 ? "drink is" : "drinks are"} currently available.`);
      return;
    }
    placeOrder.mutate({ ...form, drinkId: drink.id });
  };

  const submitting = placeOrder.isPending;

  return (
    <div className="order-page">
      <div className="page-heading compact-heading">
        <div>
          <span className="eyebrow">A VERY GOOD CHOICE</span>
          <h1>
            Make it <em>yours.</em>
          </h1>
          <p>A few details, then we’ll get brewing.</p>
        </div>
        <Link className="text-link" to="/menu">
          ← Back to menu
        </Link>
      </div>
      <div className="order-layout">
        <div className="card confirm order-form-card">
          <div className="form-card-heading">
            <div>
              <span className="eyebrow">YOUR ORDER</span>
              <h2>{drink.name}</h2>
            </div>
            <span className="order-price">₹{price}</span>
          </div>
          {stock <= 0 && (
            <div className="notice notice-error" role="status">
              Out of stock — this drink cannot currently be ordered.
            </div>
          )}
          <form className="form" onSubmit={handleSubmit}>
            <div className="form-grid">
              <label>
                Customer name
                <input
                  name="customerName"
                  autoComplete="name"
                  placeholder="How should we address you?"
                  value={form.customerName}
                  onChange={(e) => {
                    setForm({ ...form, customerName: e.target.value });
                  }}
                  required
                />
              </label>
              <label>
                Mobile number
                <input
                  name="mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  title="Enter exactly 10 digits"
                  placeholder="10-digit number for updates"
                  value={form.mobile}
                  onChange={(e) => {
                    setForm({
                      ...form,
                      mobile: e.target.value.replaceAll(/\D/gu, "").slice(0, 10),
                    });
                  }}
                  required
                />
              </label>
              <label className="field-full">
                Selected coffee
                <input value={`${drink.name} (₹${price}) · ${stock} available`} disabled />
              </label>
              <label>
                Size
                <select
                  name="size"
                  value={form.size}
                  onChange={(e) => {
                    setForm({ ...form, size: e.target.value });
                  }}
                >
                  <option>Small</option>
                  <option>Medium</option>
                  <option>Large</option>
                </select>
              </label>
              <label>
                Quantity
                <input
                  name="quantity"
                  type="number"
                  min={1}
                  max={stock}
                  step={1}
                  value={form.quantity}
                  onChange={(e) => {
                    setForm({ ...form, quantity: e.target.value });
                  }}
                  required
                />
              </label>
              <label className="field-full">
                Delivery address
                <textarea
                  name="deliveryAddress"
                  rows={3}
                  autoComplete="street-address"
                  placeholder="Where should we bring your coffee?"
                  value={form.deliveryAddress}
                  onChange={(e) => {
                    setForm({ ...form, deliveryAddress: e.target.value });
                  }}
                  required
                />
              </label>
            </div>
            {error !== "" && (
              <p className="notice notice-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn submit-order" disabled={submitting || stock <= 0}>
              {submitting ? "Placing your order…" : "Place my order"}{" "}
              {!submitting && <span aria-hidden="true">→</span>}
            </button>
          </form>
        </div>
        <aside className="order-aside">
          <div className="order-aside-icon" aria-hidden="true">
            ☕
          </div>
          <span className="eyebrow">MADE JUST FOR YOU</span>
          <h3>
            Good coffee is
            <br />
            worth the wait.
          </h3>
          <p>We’ll prepare your drink fresh and keep you updated as it makes its way to you.</p>
          <div className="total-line">
            <span>Order total</span>
            <strong>₹{price * quantity}</strong>
          </div>
          <div className="aside-footnote">
            <span aria-hidden="true">✳</span> Your order total is calculated from your selected
            drink and quantity.
          </div>
        </aside>
      </div>
    </div>
  );
}
