import Spinner from "./Spinner";

export default function ComponentLoader({
  fullScreen = false,
}: {
  fullScreen?: boolean;
}) {
  return (
    <div
      className={
        fullScreen ? "commerce-loader commerce-loader-overlay" : "commerce-loader"
      }
    >
      <Spinner />
    </div>
  );
}
