import { ArrowRight, MessageSquareText, Sparkles } from "lucide-react";

import { TutorMessageForm } from "@/components/member/public-profile/tutor-message-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";

type PublicTutorActionCardProps = {
  tutorUserId: number;
  preferredName: string;
};

export function PublicTutorActionCard({
  tutorUserId,
  preferredName
}: PublicTutorActionCardProps) {
  return (
    <Card className="border-[#d8c49a] bg-[linear-gradient(180deg,#fff8ec_0%,#ffffff_100%)] shadow-sm lg:sticky lg:top-6">
      <CardHeader className="space-y-3">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#ead8b6] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#9a6c16]">
          <Sparkles className="h-3.5 w-3.5" />
          Contact
        </div>
        <div className="space-y-2">
          <CardTitle className="text-2xl text-[#1c4966]">
            Start with {preferredName}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-2xl border border-[#ead8b6] bg-white/90 p-4">
          <p className="text-sm font-medium text-[#1c4966]">Message first</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Ask about subject fit, availability, learning goals, or lesson format before booking.
          </p>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button className="w-full justify-between">
              <span className="inline-flex items-center gap-2">
                <MessageSquareText className="h-4 w-4" />
                Message {preferredName}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl border-[#d4dce4] bg-white">
            <DialogHeader>
              <DialogTitle className="text-[#1c4966]">Message {preferredName}</DialogTitle>
              <DialogDescription>
                Introduce the student, the subject and level, and what kind of help you want.
              </DialogDescription>
            </DialogHeader>
            <TutorMessageForm
              tutorUserId={tutorUserId}
              preferredName={preferredName}
              showIntroPanel={false}
            />
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
