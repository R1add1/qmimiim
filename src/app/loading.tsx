export default function Loading() {
  return (
    <div className="space-y-6" role="status" aria-label="Po ngarkohet">
      <div className="skeleton h-12 w-64" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-64" />)}
      </div>
    </div>
  );
}
