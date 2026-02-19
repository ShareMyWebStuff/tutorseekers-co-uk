import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";

const subjectCategories = [
  {
    title: "Academic",
    image: "/landing/academic.png",
    href: "/company/subjects/academic"
  },
  {
    title: "IT",
    image: "/landing/it.png",
    href: "/company/subjects/it"
  },
  {
    title: "Lifestyle",
    image: "/landing/lifestyle.png",
    href: "/company/subjects/lifestyle"
  },
  {
    title: "Professional",
    image: "/landing/professional.png",
    href: "/company/subjects/professional"
  }
];

export function OurSubjectsSection() {
  return (
    <section className="bg-[#e7e9ec] py-14 sm:py-16">
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <h2 className="text-center text-3xl font-semibold text-[#1c4966] sm:text-4xl">Our Subjects</h2>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {subjectCategories.map((category) => (
            <Link
              key={category.title}
              href={category.href}
              className="group overflow-hidden rounded-2xl border border-[#1c4966]/25 bg-white shadow-sm transition hover:shadow-md"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden">
                <Image
                  src={category.image}
                  alt={`${category.title} subjects`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="p-4 text-center">
                <h3 className="text-lg font-medium text-[#1c4966] transition-all group-hover:font-semibold">
                  {category.title}
                </h3>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 flex justify-center sm:mt-14">
          <Button asChild className="min-w-44 bg-[#1c4966] text-[#e7e9ec] hover:bg-[#245574]">
            <Link href="/company/subjects/all">View all Subjects</Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
