"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

type CurrencyInputProps = {
  id: string;
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
};

export function CurrencyInput({
  id,
  label,
  value,
  disabled = false,
  onChange
}: CurrencyInputProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
          {"\u00A3"}
        </span>
        <Input
          id={id}
          inputMode="decimal"
          value={value}
          disabled={disabled}
          className="pl-7"
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}
