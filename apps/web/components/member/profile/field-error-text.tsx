import { cn } from "@/lib/utils";

type FieldErrorTextProps = {
  message: string;
  variant?: "validation" | "rejection";
};

export function FieldErrorText({
  message,
  variant = "validation"
}: FieldErrorTextProps) {
  return (
    <p
      className={cn(
        "text-sm",
        variant === "validation" ? "text-error" : "text-[#ad6704]"
      )}
    >
      {message}
    </p>
  );
}
