import { notFound } from "next/navigation";

import { LegalCookie } from "@/components/legal/legal-cookie";
import { LegalNav } from "@/components/legal/legal-nav";
import { LegalPrivacy } from "@/components/legal/legal-privacy";
import { LegalSafeguarding } from "@/components/legal/legal-safeguarding";
import { LegalTerms } from "@/components/legal/legal-terms";
import { ScrollToTopButton } from "@/components/legal/scroll-to-top-button";
import { isLegalDocType } from "@/lib/legal-docs";

type LegalStatementProps = {
  docType: string;
};

export default function LegalStatement({ docType }: LegalStatementProps) {
  if (!isLegalDocType(docType)) {
    notFound();
  }

  return (
    <>
      <LegalNav page={docType} />

      <div className="legal-doc-surface mt-8 rounded-2xl border border-[#D9E2EC] bg-white p-6 shadow-[0_16px_48px_rgba(8,24,35,0.08)] sm:p-8 md:p-10">
        {docType === "cookie" && <LegalCookie />}
        {docType === "privacy" && <LegalPrivacy />}
        {docType === "safeguarding" && <LegalSafeguarding />}
        {docType === "terms" && <LegalTerms />}

        <div className="mt-10 flex justify-center">
          <ScrollToTopButton />
        </div>
      </div>
    </>
  );
}
