export default function AppLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="skeleton h-8 w-64" />
          <div className="skeleton h-4 w-80" />
        </div>
        <div className="skeleton h-11 w-36 rounded-2xl" />
      </div>
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="skeleton h-72 rounded-3xl lg:col-span-7" />
        <div className="skeleton h-72 rounded-3xl lg:col-span-5" />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="skeleton h-32 rounded-3xl" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="skeleton h-80 rounded-3xl lg:col-span-7" />
        <div className="skeleton h-80 rounded-3xl lg:col-span-5" />
      </div>
    </div>
  );
}
