import React, { Suspense, lazy, type ComponentType } from "react";

interface DynamicOptions {
  ssr?: boolean;
  loading?: () => React.ReactNode;
}

export default function dynamic<P extends object>(
  loader: () => Promise<{ default: ComponentType<P> }>,
  options?: DynamicOptions,
): ComponentType<P> {
  const LazyComponent = lazy(loader);
  const fallback = options?.loading ? options.loading() : null;

  return function DynamicWrapper(props: P) {
    return (
      <Suspense fallback={fallback}>
        <LazyComponent {...props} />
      </Suspense>
    );
  };
}
