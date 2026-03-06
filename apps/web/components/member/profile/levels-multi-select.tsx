"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { SubjectLevelOption } from "@/lib/member/subject-shared";

type LevelsMultiSelectProps = {
  options: SubjectLevelOption[];
  selectedLevelIds: number[];
  disabled?: boolean;
  loading?: boolean;
  emptyText: string;
  onToggleLevel: (levelId: number, checked: boolean) => void;
};

export function LevelsMultiSelect({
  options,
  selectedLevelIds,
  disabled = false,
  loading = false,
  emptyText,
  onToggleLevel
}: LevelsMultiSelectProps) {
  return (
    <div className="rounded-md border border-[#d4dce4] bg-white">
      <div className="max-h-52 space-y-2 overflow-y-auto p-3">
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading levels...</p>
        ) : options.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          options.map((option) => {
            const isSelected = selectedLevelIds.includes(option.subLevelId);
            const fieldId = `level-option-${option.subLevelId}`;

            return (
              <div key={option.subLevelId} className="flex items-start gap-2">
                <Checkbox
                  id={fieldId}
                  checked={isSelected}
                  disabled={disabled}
                  onCheckedChange={(checked) => onToggleLevel(option.subLevelId, Boolean(checked))}
                />
                <Label
                  htmlFor={fieldId}
                  className="cursor-pointer text-sm font-normal text-[#1c4966]"
                >
                  {option.levelItem}
                </Label>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
