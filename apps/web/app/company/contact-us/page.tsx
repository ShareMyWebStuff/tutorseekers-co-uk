import { ContactUsForm } from "@/components/company/contact-us/contact-us-form";

export default function ContactUsPage() {
  return (
    <main className="flex-1">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-10 md:px-6">
        <div className="mx-auto w-full max-w-3xl rounded-xl border border-[#1c4966]/30 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-semibold text-[#1c4966]">Contact Us</h1>
          <p className="mt-3 text-base text-[#1c4966]/90">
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
