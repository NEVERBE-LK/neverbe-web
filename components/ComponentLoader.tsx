import Spinner from "./Spinner";

export default function ComponentLoader({
  fullScreen = false,
}: {
  fullScreen?: boolean;
}) {
  if (fullScreen) {
    return (
      <div className="min-h-screen w-full" aria-busy="true">
        <div className="commerce-loader commerce-loader-overlay">
          <Spinner />
        </div>
      </div>
    );
  }
  return (
    <div className="commerce-loader">
      <Spinner />
    </div>
  );
}
