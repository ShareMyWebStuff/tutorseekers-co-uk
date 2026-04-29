import { FaqClient, type FaqItem } from "@/components/company/faq-client";

const FAQ_ITEMS: FaqItem[] = [
  {
    key: "1",
    title: "Can I use this site if I am based outside the UK.",
    description:
      "Yes. Both students and tutors can access this site from outside the UK. Students can specify they are open to international tuition."
  },
  {
    key: "2",
    title: "How do I pay for my lesson.",
    description: "Payment is arranged between the student and tutor."
  },
  {
    key: "3",
    title: "Can I cancel a lesson.",
    description:
      "The lesson can be cancelled 48 hours before starting free of charge, thereafter its a 50% cancelation fee payable directly to the tutor. Although this is at the tutors discression."
  },
  {
    key: "4",
    title: "How do I book a lesson.",
    description: "Whilst logged on you can send the tutor a request for a booking."
  },
  {
    key: "5",
    title: "Can I reschedule a lesson",
    description:
      "Yes you can. When you originally booked there was an agreement between the two of you. This will tell you if there is a fee."
  },
  {
    key: "6",
    title: "Can I see homework my child was asked to do.",
    description:
      "Yes. You will have assess to all the lessons you or a dependant have done with the tutor. Homework is assessible from here,"
  },
  {
    key: "7",
    title: "What happens if a tutor cancels a lesson.",
    description: "The tutor should arrange for the lesson to he held at another time."
  },
  {
    key: "8",
    title: "What happens if I am not happy with the tutor.",
    description:
      "You need to bring this up with the tutor as soon as you can. If you are not happy with the response then please contact us."
  }
];

export default function CompanyFaqPage() {
  return (
    <main className="flex-1 bg-background">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-5xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1FA7A0]">Help and support</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-foreground">Frequently asked questions</h1>
          <div className="mt-6">
            <FaqClient faqs={FAQ_ITEMS} />
          </div>
        </div>
      </section>
    </main>
  );
}
