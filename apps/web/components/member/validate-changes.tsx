import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { getValidateChangesCountsAction } from "@/lib/admin/verify-actions";
import { validateChangesRouteItems } from "@/lib/admin/verify-models";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export async function ValidateChanges() {
  const counts = await getValidateChangesCountsAction();
  const columns = [1, 2, 3] as const;

  return (
    <Card className="border-[#d4dce4] bg-[#f8fafc] text-[#1c4966] shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-2xl">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          Validate Changes
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Below we can validate any changes a user has uploaded into the system.
        </p>
      </CardHeader>

      <CardContent>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {columns.map((column) => (
            <div key={`validate-column-${column}`} className="space-y-2">
              {validateChangesRouteItems
                .filter((item) => item.column === column)
                .map((item) => {
                  const count = counts[item.countKey];
                  const hasPending = count > 0;

                  return (
                    <div
                      key={item.href}
                      className="flex items-center justify-between gap-3 rounded-md border border-[#d4dce4] bg-white px-3 py-2"
                    >
                      <p className="text-sm font-medium text-[#1c4966]">{item.label}</p>

                      <div className="relative">
                        {hasPending ? (
                          <Button
                            asChild
                            type="button"
                            variant="outline"
                            size="sm"
                            className="border-[#c6d0da] bg-background text-[#1c4966] hover:bg-[#e7edf3]"
                          >
                            <Link href={item.href}>Verify</Link>
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled
                            className="border-[#c6d0da] bg-background text-[#1c4966] hover:bg-[#e7edf3]"
                          >
                            Verify
                          </Button>
                        )}

                        {hasPending ? (
                          <Badge className="absolute -right-2 -top-2 h-5 min-w-5 justify-center rounded-full px-1 text-[10px]">
                            {count}
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

