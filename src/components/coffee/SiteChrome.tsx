import { Link, useNavigate } from "@tanstack/react-router";

import { logoutStaff, useStaff } from "@/hooks/use-staff";

export function SiteHeader(): React.JSX.Element {
  const { session } = useStaff();
  const navigate = useNavigate();

  const logout = async (): Promise<void> => {
    logoutStaff();
    await navigate({ to: "/login", replace: true });
  };

  return (
    <header className="site-header">
      <nav className="navbar" aria-label="Main navigation">
        <Link to="/" className="brand" aria-label="JavaShipped home">
          <span className="brand-mark" aria-hidden="true">
            J
          </span>
          <span>
            Java<span className="brand-light">Shipped</span>
            <small>COFFEE, ON YOUR TIME</small>
          </span>
        </Link>
        <div className="links">
          <Link to="/" activeOptions={{ exact: true }}>
            Home
          </Link>
          <Link to="/menu">Menu</Link>
          <Link to="/status">My Orders</Link>
          <Link to="/kitchen">Kitchen</Link>
          <Link to="/analytics">Analytics</Link>
        </div>
        <div className="nav-actions">
          <Link to="/menu" className="nav-order">
            Order coffee <span aria-hidden="true">↗</span>
          </Link>
          {session === null ? (
            <Link to="/login" className="nav-order">
              Staff login
            </Link>
          ) : (
            <button
              type="button"
              className="nav-order nav-logout"
              onClick={() => {
                void logout();
              }}
            >
              Log out
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter(): React.JSX.Element {
  return (
    <footer className="site-footer">
      <span className="footer-brand">JavaShipped</span>
      <span>Thoughtfully brewed. Happily delivered.</span>
      <Link to="/menu">
        Explore the menu <span aria-hidden="true">→</span>
      </Link>
    </footer>
  );
}
