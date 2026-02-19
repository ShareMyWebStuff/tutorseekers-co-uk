"use client";

import { useMemo, useState } from "react";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";

export type FaqItem = {
  key: string;
  title: string;
  description: string;
};

type FaqClientProps = {
  faqs: FaqItem[];
};

export function FaqClient({ faqs }: FaqClientProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredFaqs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) {
      return faqs;
    }

    return faqs.filter((faq) => {
      const title = faq.title.toLowerCase();
      const description = faq.description.toLowerCase();
      return title.includes(query) || description.includes(query);
    });
  }, [faqs, searchQuery]);

  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-6">
      <div>
        <label htmlFor="faq-search" className="mb-2 block text-sm font-medium text-foreground">
          Search FAQs
        </label>
        <Input
          id="faq-search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Search FAQs..."
          autoComplete="off"
        />
      </div>

      <div className="mt-6">
        {filteredFaqs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No FAQs found.</p>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {filteredFaqs.map((faq) => (
              <AccordionItem key={faq.key} value={faq.key}>
                <AccordionTrigger className="text-base text-foreground">{faq.title}</AccordionTrigger>
                <AccordionContent className="text-sm leading-6 text-muted-foreground">{faq.description}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>
    </div>
  );
}
