import { Link } from "@tanstack/react-router";

import type { Drink } from "@/lib/coffee";

// One drink on the menu.
export function DrinkCard({ drink }: { drink: Drink }): React.JSX.Element {
  const unavailable = drink.stock <= 0;

  return (
    <article className="card drink-card">
      <div className="drink-image-wrap">
        <img src={drink.image} alt={drink.name} loading="lazy" width={400} height={300} />
        {unavailable && <span className="stock-ribbon">Currently unavailable</span>}
      </div>
      <div className="drink-info">
        <div className="drink-category-row">
          <span className="drink-category">{drink.category}</span>
        </div>
        <div className="drink-title-row">
          <h3>{drink.name}</h3>
          <span className="drink-price">₹{drink.price}</span>
        </div>
        <p>{drink.description}</p>
        <div className="drink-card-footer">
          {unavailable ? (
            <span className="tag-out">Out of stock</span>
          ) : (
            <Link
              className="btn drink-order-btn"
              to="/order/$drinkId"
              params={{ drinkId: drink.id }}
            >
              Order this drink <span aria-hidden="true">→</span>
            </Link>
          )}
          <span className={`stock-note${unavailable ? " stock-note-out" : ""}`}>
            {unavailable ? "Unavailable" : `${drink.stock} available`}
          </span>
        </div>
      </div>
    </article>
  );
}
