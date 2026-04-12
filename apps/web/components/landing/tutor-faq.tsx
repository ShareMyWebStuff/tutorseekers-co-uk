import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { MarketingSectionHeading } from "@/components/landing/marketing-section-heading";
import { tutorFaqCopy } from "@/lib/marketing/landing-copy";

export function TutorFaqSection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[960px] px-4 sm:px-6 lg:px-8">
        <MarketingSectionHeading
          eyebrow={tutorFaqCopy.eyebrow}
          title={tutorFaqCopy.title}
          description={tutorFaqCopy.description}
        />

        <Card className="mt-10 border-primary/10 bg-white shadow-sm">
          <CardContent className="p-6">
            <Accordion type="single" collapsible className="w-full">
              {tutorFaqCopy.items.map((item, index) => (
                <AccordionItem key={item.question} value={`faq-${index}`} className="border-primary/10">
                  <AccordionTrigger className="text-base font-semibold text-foreground hover:no-underline">
                    {item.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-7 text-muted-foreground">
                    {item.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
