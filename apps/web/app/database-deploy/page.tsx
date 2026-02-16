export const dynamic = "force-dynamic";

import { getDatabaseDeployRows } from "@/app/actions/get-database-deploy-rows";

export default async function DatabaseDeployPage() {
  const rows = await getDatabaseDeployRows();

  return (
    <main className="mx-auto w-full max-w-[1280px] p-6">
      <h1 className="mb-4 text-2xl font-semibold">_database_deploy</h1>
      <p className="mb-6 text-sm text-muted-foreground">Rows returned from MySQL server action.</p>

      <pre className="overflow-x-auto rounded-lg border bg-muted/30 p-4 text-xs">
        {JSON.stringify(rows, null, 2)}
      </pre>
    </main>
  );
}