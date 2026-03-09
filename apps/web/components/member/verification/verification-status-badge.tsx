import { Badge } from "@/components/ui/badge";

type VerificationStatusBadgeProps = {
  label: string;
  tone: "success" | "secondary" | "destructive" | "warning";
};

export function VerificationStatusBadge({ label, tone }: VerificationStatusBadgeProps) {
  return <Badge variant={tone}>{label}</Badge>;
}
