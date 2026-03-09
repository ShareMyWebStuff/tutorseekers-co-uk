import { VerifyPageShell } from "@/components/admin/verify/verify-page-shell";

type VerifyPlaceholderProps = {
  title: string;
  backHref: string;
};

export function VerifyPlaceholder({ title, backHref }: VerifyPlaceholderProps) {
  return (
    <VerifyPageShell title={title} backHref={backHref}>
      <p className="rounded-md border border-dashed border-[#c8d6e2] p-4 text-sm text-muted-foreground">
        Not yet implemented.
      </p>
    </VerifyPageShell>
  );
}

