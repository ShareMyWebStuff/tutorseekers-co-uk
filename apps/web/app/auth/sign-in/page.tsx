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
  const params = await searchParams;
  const redirectTo = readSearchParam(params.redirectTo);
  const googleError = readSearchParam(params.googleError);
  const resetState = readSearchParam(params.reset) === "success" ? "success" : null;
  const verificationState =
    readSearchParam(params.alreadyVerified) === "1"
      ? "already-verified"
      : readSearchParam(params.verified) === "1"
        ? "verified"
        : null;

  return (
    <main className="flex-1 px-6 py-8 sm:px-8 sm:py-10">
      <div className="mx-auto w-full max-w-[1280px]">
        <SignInForm
          redirectTo={redirectTo}
          verificationState={verificationState}
          googleError={googleError === "linking" || googleError === "failed" ? googleError : null}
          resetState={resetState}
        />
      </div>
    </main>
  );
}
