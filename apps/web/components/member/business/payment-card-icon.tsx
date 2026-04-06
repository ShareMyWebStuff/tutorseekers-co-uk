import { FaFileInvoiceDollar, FaGraduationCap } from "react-icons/fa";

type PaymentCardIconProps = {
  kind: "lesson" | "miscellaneous";
};

export function PaymentCardIcon({ kind }: PaymentCardIconProps) {
  const Icon = kind === "lesson" ? FaGraduationCap : FaFileInvoiceDollar;
  const toneClasses =
    kind === "lesson"
      ? "bg-[#1c4966]/10 text-[#1c4966]"
      : "bg-[#e6b25c]/15 text-[#9a6b1c]";

  return (
    <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${toneClasses}`}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}
