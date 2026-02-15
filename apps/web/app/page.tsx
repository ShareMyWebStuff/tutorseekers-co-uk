import { CheckCircle2, AlertTriangle } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatabaseDeployPopupButton } from "@/components/database-deploy-popup-button";
import { Input } from "@/components/ui/input";

export default function Page() {
  return (
    <main className="bg-background p-8 text-foreground">
      <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 rounded-xl border bg-card p-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">shadcn/ui Theme Demo</h1>
          <Badge variant="default">Primary Accent</Badge>
        </header>

        <div className="flex flex-wrap items-center gap-3">
          <DatabaseDeployPopupButton />
          <Button variant="destructive">Destructive Action</Button>
        </div>

        <Input placeholder="Input follows border/input/ring theme tokens" />

        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" />
          <AlertTitle>Success</AlertTitle>
          <AlertDescription>Your operation completed successfully.</AlertDescription>
        </Alert>

        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>Something went wrong. Please try again.</AlertDescription>
        </Alert>
      </section>
    </main>
  );
}