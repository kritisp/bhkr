import { createFileRoute, Link } from "@tanstack/react-router";

import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "A little joy in every cup",
      "Your favourite coffee, made fresh and brought right to your door. Order and track it live.",
    ),
  component: Landing,
});

function Landing(): React.JSX.Element {
  return (
    <section className="landing-page">
      <div className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="eyebrow-dot" /> YOUR NEIGHBORHOOD COFFEE, DELIVERED
          </span>
          <h1>
            A little joy in <em>every cup.</em>
          </h1>
          <p className="intro">
            Your favorite coffee, made fresh and brought right to your door. Find your new daily
            ritual, one delicious sip at a time.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-large" to="/menu">
              Explore the menu <span aria-hidden="true">→</span>
            </Link>
            <Link className="text-link" to="/status">
              Track an order <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="hero-note">
            <span className="note-icon">✳</span>
            <span>
              <strong>Made fresh, always.</strong>
              <br />
              Your cup is prepared when you order.
            </span>
          </div>
        </div>
        <div className="hero-art">
          <img src="/images/banner.svg" alt="A freshly brewed cup of coffee" fetchPriority="high" />
          <div className="hero-sticker">
            <span>
              GOOD
              <br />
              MORNING
            </span>
            <strong>☼</strong>
          </div>
          <div className="hero-caption">
            <span className="caption-dot" /> FRESHLY BREWED • MADE FOR YOU
          </div>
        </div>
      </div>

      <div className="section-heading feature-heading">
        <div>
          <span className="eyebrow">A BETTER COFFEE BREAK</span>
          <h2>Good things, made simple.</h2>
        </div>
        <p>
          From choosing your drink to watching it arrive, we make the whole experience feel easy.
        </p>
      </div>
      <div className="features">
        <article className="card feature-card">
          <span className="feature-icon icon-menu" aria-hidden="true">
            ☕
          </span>
          <span className="feature-number">01</span>
          <h3>Your kind of coffee</h3>
          <p>Espresso, cappuccino, latte, cold coffee and more, made just the way you like it.</p>
          <Link to="/menu">
            Find your favorite <span aria-hidden="true">→</span>
          </Link>
        </article>
        <article className="card feature-card">
          <span className="feature-icon icon-track" aria-hidden="true">
            ⌁
          </span>
          <span className="feature-number">02</span>
          <h3>In the know, all the way</h3>
          <p>Follow each step from the first order confirmation to the moment it reaches you.</p>
          <Link to="/status">
            Track your order <span aria-hidden="true">→</span>
          </Link>
        </article>
        <article className="card feature-card">
          <span className="feature-icon icon-data" aria-hidden="true">
            ↗
          </span>
          <span className="feature-number">03</span>
          <h3>A peek behind the cup</h3>
          <p>Explore what’s brewing and see which drinks are making everyone’s day.</p>
          <Link to="/analytics">
            See the latest <span aria-hidden="true">→</span>
          </Link>
        </article>
      </div>
      <div className="home-cta">
        <div>
          <span className="eyebrow">YOUR NEXT FAVORITE IS WAITING</span>
          <h2>Shall we make you one?</h2>
        </div>
        <Link className="btn btn-light" to="/menu">
          Order a coffee <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
