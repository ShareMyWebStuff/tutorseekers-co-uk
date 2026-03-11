import { SignInForm } from "@/components/auth/sign-in-form";

type SignInPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function readSearchParam(
  value: string | string[] | undefined
): string | null {
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === "string" && item.trim().length > 0);
    return first?.trim() ?? null;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim();
  }

  return null;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const redirectTo = readSearchParam((await searchParams).redirectTo);

  return (
    <main className="mx-auto w-full max-w-[1280px] p-6 sm:p-8">
      <SignInForm redirectTo={redirectTo} />
    </main>
  );
}
