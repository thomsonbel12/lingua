export function Skeleton({ height = "1rem", width = "100%" }: { height?: string; width?: string }) {
  return <div className="skeleton" style={{ height, width }} aria-hidden="true" />;
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="card-grid" role="status" aria-label="Đang tải">
      {Array.from({ length: count }, (_, i) => <Skeleton key={i} height="9rem" />)}
    </div>
  );
}
