'use client';

import { Button } from '@/components/ui/button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="container mx-auto px-4 py-20 text-center">
      <h1 className="text-6xl font-bold mb-4">Error</h1>
      <p className="text-xl text-muted-foreground mb-4">
        Something went wrong
      </p>
      {error.digest && (
        <p className="text-sm text-muted-foreground mb-8 font-mono">
          Error ID: {error.digest}
        </p>
      )}
      <Button onClick={reset}>Try Again</Button>
    </div>
  );
}
