import LegalStatement from "@/components/legal/legal-statement";
import { LEGAL_DOC_TYPES } from "@/lib/legal-docs";

type LegalDocPageProps = {
  params: Promise<{ doc: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return LEGAL_DOC_TYPES.map((doc) => ({ doc }));
}

export default async function LegalDocPage({ params }: LegalDocPageProps) {
  const { doc } = await params;

  return (
    <main className="flex-1 bg-background">
      <section className="mx-auto w-full max-w-[1280px] px-4 py-12 sm:px-6 lg:px-8">
        <LegalStatement docType={doc} />
      </section>
    </main>
  );
}
