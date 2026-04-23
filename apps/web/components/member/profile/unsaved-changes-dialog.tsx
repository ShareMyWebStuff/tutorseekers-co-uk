"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

type UnsavedChangesDialogProps = {
  open: boolean;
  isSaving: boolean;
  onCancel: () => void;
  onDiscard: () => void;
  onSave: () => void;
  description?: string;
  showSaveAction?: boolean;
};

export function UnsavedChangesDialog({
  open,
  isSaving,
  onCancel,
  onDiscard,
  onSave,
  description = "Choose whether to discard your edits, save them, or stay on this page.",
  showSaveAction = true
}: UnsavedChangesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onCancel()}>
      <DialogContent className="border-[#d4dce4] bg-white">
        <DialogHeader>
          <DialogTitle>You have unsaved changes</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {showSaveAction ? (
          <DialogFooter className="sm:justify-between">
            <Button type="button" variant="outline" onClick={onDiscard} disabled={isSaving}>
              Discard changes
            </Button>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
                Cancel
              </Button>
              <Button type="button" onClick={onSave} disabled={isSaving}>
                {isSaving ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </DialogFooter>
        ) : (
          <DialogFooter className="flex flex-row justify-between gap-2 sm:justify-between">
            <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
              Cancel
            </Button>
            <Button type="button" variant="outline" onClick={onDiscard} disabled={isSaving}>
              Discard changes
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
