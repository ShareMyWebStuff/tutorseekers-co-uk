"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Share2, Trash2, Users } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  shareKnowledgeCentreBlogForSession,
  revokeKnowledgeCentrePrivateBlogShareForSession
} from "@/lib/knowledge-centre/actions";
import {
  knowledgeCentreVisibility,
  type KnowledgeCentreVisibilityScope
} from "@/lib/knowledge-centre/constants";
import type { KnowledgeCentreBlogShareMember } from "@/lib/knowledge-centre/types";

type KnowledgeCentreBlogShareControlsProps = {
  blogId: number;
  blogTitle: string;
  visibilityScope: KnowledgeCentreVisibilityScope;
  canManageSharing: boolean;
  shareTargets: KnowledgeCentreBlogShareMember[];
  activePrivateShares: KnowledgeCentreBlogShareMember[];
  iconOnly?: boolean;
};

export function KnowledgeCentreBlogShareControls({
  blogId,
  blogTitle,
  visibilityScope,
  canManageSharing,
  shareTargets,
  activePrivateShares,
  iconOnly = false
}: KnowledgeCentreBlogShareControlsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [isManageDialogOpen, setIsManageDialogOpen] = useState(false);
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setSelectedRecipientId(shareTargets[0] ? String(shareTargets[0].userId) : "");
  }, [shareTargets]);

  if (!canManageSharing) {
    return null;
  }

  function handleShare() {
    if (!selectedRecipientId) {
      setErrorMessage("Choose who you want to share this blog with.");
      return;
    }

    setErrorMessage(null);
    startTransition(() => {
      void (async () => {
        const result = await shareKnowledgeCentreBlogForSession(blogId, {
          recipientUserId: Number.parseInt(selectedRecipientId, 10)
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setIsShareDialogOpen(false);
        router.refresh();
      })();
    });
  }

  function handleRevoke(sharedUserId: number) {
    setErrorMessage(null);
    startTransition(() => {
      void (async () => {
        const result = await revokeKnowledgeCentrePrivateBlogShareForSession(blogId, {
          sharedUserId
        });

        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        router.refresh();
      })();
    });
  }

  const shareButtonLabel = iconOnly ? undefined : "Share";
  const manageButtonLabel = iconOnly ? undefined : "Manage Access";

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size={iconOnly ? "icon" : "sm"}
          onClick={() => {
            setErrorMessage(null);
            setIsShareDialogOpen(true);
          }}
          disabled={shareTargets.length === 0}
          aria-label="Share blog"
          title={shareTargets.length === 0 ? "No current students or parents available to share with." : "Share blog"}
        >
          <Share2 className="h-4 w-4" />
          {shareButtonLabel}
        </Button>

        {visibilityScope === knowledgeCentreVisibility.PRIVATE ? (
          <Button
            type="button"
            variant="outline"
            size={iconOnly ? "icon" : "sm"}
            onClick={() => {
              setErrorMessage(null);
              setIsManageDialogOpen(true);
            }}
            aria-label="Manage private blog access"
            title="Manage private blog access"
          >
            <Users className="h-4 w-4" />
            {manageButtonLabel}
          </Button>
        ) : null}
      </div>

      <Dialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
        <DialogContent className="max-w-lg border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Share Blog</DialogTitle>
            <DialogDescription>
              Share <strong>{blogTitle}</strong> with one of your current students or parents.
            </DialogDescription>
          </DialogHeader>

          {errorMessage ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}

          {shareTargets.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This tutor does not have any current students or parents available for sharing yet.
            </p>
          ) : (
            <div className="space-y-2">
              <Label htmlFor={`share-blog-${blogId}`}>Share with</Label>
              <Select value={selectedRecipientId} onValueChange={setSelectedRecipientId}>
                <SelectTrigger id={`share-blog-${blogId}`}>
                  <SelectValue placeholder="Choose a recipient" />
                </SelectTrigger>
                <SelectContent>
                  {shareTargets.map((target) => (
                    <SelectItem key={`${blogId}-share-${target.userId}`} value={String(target.userId)}>
                      {target.label} - {target.accountTypeLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsShareDialogOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleShare}
              disabled={isPending || shareTargets.length === 0 || !selectedRecipientId}
            >
              Share Blog
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isManageDialogOpen} onOpenChange={setIsManageDialogOpen}>
        <DialogContent className="max-w-xl border-[#d4dce4] bg-white">
          <DialogHeader>
            <DialogTitle className="text-[#1c4966]">Private Blog Access</DialogTitle>
            <DialogDescription>
              Revoke access for people currently allowed to view <strong>{blogTitle}</strong>.
            </DialogDescription>
          </DialogHeader>

          {errorMessage ? (
            <Alert variant="destructive">
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          ) : null}

          {activePrivateShares.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              This private blog has not been shared with anyone yet.
            </p>
          ) : (
            <div className="space-y-3">
              {activePrivateShares.map((member) => (
                <div
                  key={`${blogId}-access-${member.userId}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#d4dce4] bg-[#f8fafc] p-4"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#1c4966]">{member.label}</p>
                    <p className="text-sm text-muted-foreground">
                      {[member.accountTypeLabel, member.subtitle].filter(Boolean).join(" - ")}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleRevoke(member.userId)}
                    disabled={isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsManageDialogOpen(false)}
              disabled={isPending}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
