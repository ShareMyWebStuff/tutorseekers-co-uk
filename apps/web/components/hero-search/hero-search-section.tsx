import { HeroSearchForm } from "./hero-search-form";

export function HeroSearchSection() {
  return (
    <section
      className="relative isolate"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(16,48,71,0.78) 0%, rgba(16,48,71,0.72) 35%, rgba(16,48,71,0.82) 100%), url('https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1920&q=80')",
        backgroundSize: "cover",
        backgroundPosition: "center"
      }}
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-balance text-3xl font-semibold tracking-tight text-[#e7e9ec] sm:text-4xl lg:text-5xl">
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
