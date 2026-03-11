"use client";

import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  knowledgeCentreRoute,
  tutorCoursesRoute,
  videoCoursesRoute
} from "@/lib/service-routes";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";

const servicesData = [
  {
    img: "/landing/course-icon.png",
    alt: "Courses image",
    header: "Tutor Lead Courses",
    para: "Looking for courses online or in your local area? Search our listings to see if we have what your looking for. Tutors and companies are encouraged to advertise free of charge, so whether it's learning to throw pottery or a crash course in algebra over a school holiday, we have it covered.",
    btnText: "View Courses",
    href: tutorCoursesRoute
  },
  {
    img: "/landing/knowledge-icon.png",
    alt: "Knowledge center image",
    header: "Knowledge Center",
    para: "We welcome articles from tutors and students alike. Want to get something published or looking for help on a specific subject? Click on the link to have a look at the articles in a knowledge center. Each article is rated and feedback provided by other users and tutors.",
    btnText: "View Knowledge Center",
    href: knowledgeCentreRoute
  },
  {
    img: "/landing/study-buddies.jpg",
    alt: "Video Courses image",
    header: "Video Courses",
    para: "Students all learn different ways. With this in mind we have a selection of videos available for subscription. These videos are prepared by experts and designed to help students learn the required subject.",
    btnText: "View Videos",
    href: videoCoursesRoute
  },
  {
    img: "/landing/question-and-answer.jpg",
    alt: "Questions and answers image",
    header: "Questions and Answers",
    para: "Need an answer to a challenging question? You can post specific answers online and other tutors and students will tell you what they think! Need an answer from a subject matter expert quickly? You can pay to post questions to specific tutors taking part.",
    btnText: "View Q & A",
    href: "/services/questions"
  }
];

export function OurServicesSection() {
  return (
    <section className="bg-[#1c4966] py-14 sm:py-16">
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <h2 className="text-center text-3xl font-semibold text-[#e7e9ec] sm:text-4xl">Other Services</h2>
        <p className="mx-auto mt-4 max-w-4xl text-center text-sm leading-6 text-[#e7e9ec]/95 sm:text-base">
          We care passionately about making learning easy and ensuring you have access to all your educational needs
          in one place.
        </p>
        <p className="mx-auto mt-3 max-w-4xl text-center text-sm leading-6 text-[#e7e9ec]/95 sm:text-base">
          Looking for reading material on a specific subject? Maybe you&apos;ve got a challenging subject you can&apos;t
          quickly crack or you&apos;re thinking of taking a course just for fun.
        </p>

        <div className="mx-auto mt-8 w-full max-w-[1160px] px-8 sm:px-12 md:px-14">
          <Carousel
            opts={{ align: "start", loop: true }}
            className="w-full"
          >
            <CarouselContent className="-ml-6">
              {servicesData.map((service) => (
                <CarouselItem key={service.header} className="basis-full pl-6 md:basis-1/2 lg:basis-1/3">
                  <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e7e9ec]/40 bg-[#e7e9ec] text-[#1c4966] shadow-md">
                    <div className="relative h-44 w-full">
                      <Image
                        src={service.img}
                        alt={service.alt}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="text-lg font-semibold">{service.header}</h3>
                      <p className="mt-3 flex-1 text-sm leading-6">{service.para}</p>
                      <Button asChild className="mt-5 w-full bg-[#1c4966] text-[#e7e9ec] hover:bg-[#245574]">
                        <Link href={service.href}>{service.btnText}</Link>
                      </Button>
                    </div>
                  </article>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious
              className="-left-9 border-[#e7e9ec] bg-[#e7e9ec] text-[#1c4966] hover:bg-white hover:text-[#1c4966] sm:-left-12 md:-left-14"
              aria-label="Previous service"
            />
            <CarouselNext
              className="-right-9 border-[#e7e9ec] bg-[#e7e9ec] text-[#1c4966] hover:bg-white hover:text-[#1c4966] sm:-right-12 md:-right-14"
              aria-label="Next service"
            />
          </Carousel>
        </div>
      </div>
    </section>
  );
}

