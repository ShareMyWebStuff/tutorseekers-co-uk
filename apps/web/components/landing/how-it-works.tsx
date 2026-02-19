import Image from "next/image";
import { FaHandPointRight } from "react-icons/fa";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const howItWorksItems = [
  {
    title: "Select a Tutor",
    image: "/landing/select-tutor.png",
    imageAlt: "Student selecting a tutor",
    bullets: [
      "Search our tutors by subjects and level",
      "See tutors availibility verses your's",
      "Check tutors reviews",
      "Any questions - message the tutor directly"
    ]
  },
  {
    title: "Book Your Lesson",
    image: "/landing/reserve.png",
    imageAlt: "Lesson booking on calendar",
    bullets: [
      "Found a tutor with availability",
      "Book lessons online at set frequencies whether its a one off or every week",
      "Arrange payment terms with tutor",
      "Start learning"
    ]
  },
  {
    title: "Lesson Feedback",
    image: "/landing/feedback.png",
    imageAlt: "Lesson feedback from student",
    bullets: [
      "View what was covered in the lesson",
      "See resources applicable to the lesson",
      "See homework set",
      "See homework markings",
      "View tutor's feedback on your childs progress and attitude",
      "Plus much more"
    ]
  }
];

export function HowItWorksSection() {
  return (
    <section className="bg-[#1c4966] py-14 sm:py-16">
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <h2 className="text-center text-3xl font-semibold text-[#e7e9ec] sm:text-4xl">How It Works</h2>

        <div className="mt-8 grid grid-cols-1 gap-5 md:mt-10 md:grid-cols-3">
          {howItWorksItems.map((item) => (
            <Card key={item.title} className="h-full border-[#e7e9ec]/40 bg-[#f8fafc] text-[#1c4966] shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-3 text-xl">
                  <Image
                    src={item.image}
                    alt={item.imageAlt}
                    width={64}
                    height={64}
                    quality={75}
                    className="h-16 w-16 object-contain"
                  />
                  <span>{item.title}</span>
                </CardTitle>
              </CardHeader>

              <CardContent className="pt-0">
                <ul className="space-y-2 text-sm leading-6">
                  {item.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start">
                      <FaHandPointRight className="mr-2 mt-1 h-4 w-4 shrink-0 text-[#e6b25c]" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
