import { ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ValidateItem = {
  label: string;
  pendingCount?: number;
};

const validateColumns: ValidateItem[][] = [
  [
    { label: "Profile photo", pendingCount: 1 },
    { label: "Add Subject" },
    { label: "Certificate" },
    { label: "Auth Photo" },
    { label: "Profile photo verses ID" }
  ],
  [{ label: "Profile video" }, { label: "Profile titles" }, { label: "DBS" }, { label: "Address" }],
  [{ label: "Group name" }, { label: "About section" }, { label: "ID" }, { label: "Address" }]
];

export function ValidateChanges() {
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
          {validateColumns.map((column, columnIndex) => (
            <div key={`validate-column-${columnIndex}`} className="space-y-2">
              {column.map((item) => (
                <div
                  key={`${columnIndex}-${item.label}`}
                  className="flex items-center justify-between gap-3 rounded-md border border-[#d4dce4] bg-white px-3 py-2"
                >
                  <p className="text-sm font-medium text-[#1c4966]">{item.label}</p>

                  <div className="relative">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="border-[#c6d0da] bg-background text-[#1c4966] hover:bg-[#e7edf3]"
                    >
                      Verify
                    </Button>

                    {item.pendingCount ? (
                      <Badge className="absolute -right-2 -top-2 h-5 min-w-5 justify-center rounded-full px-1 text-[10px]">
                        {item.pendingCount}
                      </Badge>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
