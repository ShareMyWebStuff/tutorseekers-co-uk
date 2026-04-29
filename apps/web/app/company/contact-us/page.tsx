import { ContactUsForm } from "@/components/company/contact-us/contact-us-form";

export default function ContactUsPage() {
  return (
    <main className="flex-1 bg-background">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-12 md:px-6">
        <div className="mx-auto w-full max-w-3xl rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_16px_48px_rgba(8,24,35,0.10)] sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#1FA7A0]">Contact</p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight text-foreground">Contact Us</h1>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Have a question or need help? Send us a message and we&apos;ll get back to you.
          </p>

          <div className="mt-6">
            <ContactUsForm />
          </div>
        </div>
      </section>
    </main>
  );
}
