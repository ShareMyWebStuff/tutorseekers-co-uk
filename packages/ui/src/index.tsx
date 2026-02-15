import type { ReactElement } from "react";

export function HelloCard(): ReactElement {
  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
      <p className="font-medium">Hello from @acme/ui</p>
      <p className="text-sm">This component is imported from packages/ui.</p>
    </div>
  );
}