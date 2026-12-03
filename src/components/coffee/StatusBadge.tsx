const COLORS = new Map<string, string>([
  ["Received", "#b87b2c"],
  ["Being Prepared", "#477c70"],
  ["Delivered", "#3d765d"],
]);

// Coloured label for an order status.
export function StatusBadge({ status }: { status: string }): React.JSX.Element {
  return (
    <span className="badge" style={{ background: COLORS.get(status) ?? "#887b68" }}>
      {status}
    </span>
  );
}
