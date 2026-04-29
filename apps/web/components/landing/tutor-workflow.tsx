import { CalendarClock, FilePenLine, SearchCheck, Video } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarketingSectionHeading } from "@/components/landing/marketing-section-heading";
import { tutorWorkflowCopy } from "@/lib/marketing/landing-copy";

const tutorWorkflowIcons = [CalendarClock, SearchCheck, FilePenLine, Video] as const;

export function TutorWorkflowSection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow={tutorWorkflowCopy.eyebrow}
          title={tutorWorkflowCopy.title}
          description={tutorWorkflowCopy.description}
        />

        <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {tutorWorkflowCopy.steps.map((step, index) => {
            const Icon = tutorWorkflowIcons[index];

            return (
              <Card key={step.title} className="h-full border-primary/10 bg-background shadow-sm">
                <CardHeader className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                      {index + 1}
                    </span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                  </div>
                  <CardTitle className="text-xl leading-8 text-foreground">{step.title}</CardTitle>
                </CardHeader>

                <CardContent className="pt-0">
                  <p className="text-sm leading-7 text-muted-foreground">{step.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
