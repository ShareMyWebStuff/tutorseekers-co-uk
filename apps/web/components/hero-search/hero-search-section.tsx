import { HeroSearchForm } from "./hero-search-form";

export function HeroSearchSection() {
  return (
    <section
      className="relative isolate"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.8)), url('/landing/banner-4.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center"
      }}
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#e7e9ec] sm:text-3xl lg:text-4xl">
            Shaping a world through education.
          </h1>
        </div>

        <div className="mx-auto mt-8 max-w-6xl sm:mt-10">
          <HeroSearchForm />
        </div>
      </div>
    </section>
  );
}
