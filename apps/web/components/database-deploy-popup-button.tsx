"use client";

import { useState, useTransition } from "react";

import {
  getDatabaseDeployRows,
  type DatabaseDeployRow,
} from "@/app/actions/get-database-deploy-rows";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function DatabaseDeployPopupButton() {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<DatabaseDeployRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleOpenAndFetch() {
    setOpen(true);
    setError(null);
    setRows([]);

    startTransition(async () => {
      try {
        const result = await getDatabaseDeployRows();
        setRows(result);
      } catch {
        setError("Failed to load _database_deploy rows.");
      }
    });
  }

  return (
    <>
      <Button onClick={handleOpenAndFetch}>Primary Action</Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[80vh] max-w-3xl overflow-hidden">
          <DialogHeader>
            <DialogTitle>_database_deploy rows</DialogTitle>
            <DialogDescription>
              Data fetched by a server action using the reusable @acme/db package.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-auto rounded-md border bg-muted/20 p-3 text-xs">
            {isPending ? <p>Loading...</p> : null}
            {error ? <p className="text-error">{error}</p> : null}
            {!isPending && !error ? (
              <pre>{JSON.stringify(rows, null, 2)}</pre>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}