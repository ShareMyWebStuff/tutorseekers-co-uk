import {
  knowledgeCentreRoute,
  serviceQuestionsRoute,
  tutorCoursesRoute,
  tutorSearchRoute,
  videoCoursesRoute
} from "@/lib/service-routes";
import { buildTutorSearchHref, buildTutorSubjectRoute } from "@/lib/search/tutor-search-shared";

export const homeHeroCopy = {
  eyebrow: "For parents and students",
  title: "Find the right tutor faster \u2014 with real availability",
  description:
    "Compare tutor profiles, check real availability, and choose your next step with confidence.",
  primaryCta: {
    label: "Search tutors",
    href: "#hero-search"
  },
  secondaryCta: {
    label: "How it works",
    href: "#how-it-works"
  },
  helper:
    "Designed to make finding the right tutor simpler, clearer, and less stressful.",
  ctaNote: "No pressure \u2014 start by comparing available tutors.",
  trustPoints: [
    "Compare tutors clearly",
    "See real availability upfront",
    "Choose with confidence",
    "No unnecessary back-and-forth"
  ]
} as const;

export const homeVerificationCopy = {
  eyebrow: "Trusted from the start",
  title: "Every tutor is carefully checked before joining",
  description:
    "Our 4-step verification process helps ensure you're in safe hands.",
  steps: [
    {
      title: "Identity verified",
      description:
        "We verify ID to confirm tutors are who they say they are."
    },
    {
      title: "Qualifications checked",
      description:
        "Academic and teaching qualifications are reviewed by our team."
    },
    {
      title: "Background check",
      description:
        "DBS checks are completed where required for your peace of mind."
    },
    {
      title: "Profile approved",
      description:
        "Only tutors who meet our standards are approved and listed."
    }
  ],
  commitment: {
    title: "Our commitment",
    description:
      "We're committed to helping students learn in a safe, supportive and effective environment.",
    cta: "Learn more about safety",
    href: "/company/legal/safeguarding"
  }
} as const;

export const homeConfidenceSectionCopy = {
  eyebrow: "Choose with confidence",
  title: "Shortlist tutors in minutes",
  description:
    "Compare availability, experience, and teaching style at a glance\u2014then reach out to the few who look right.",
  items: [
    {
      title: "At-a-glance profiles",
      description:
        "See the essentials quickly so you can move forward without deep digging."
    },
    {
      title: "Focus on fit signals",
      description:
        "Prioritize what matters for your student (level, approach, format, schedule)."
    },
    {
      title: "Easy next step",
      description:
        "Start the conversation with a clear, simple first message prompt."
    }
  ],
  primaryCta: {
    label: "Start shortlisting",
    href: tutorSearchRoute,
    title: "Takes you to tutor results and shortlist tools.",
    ariaLabel: "Start shortlisting tutors from search results."
  },
  secondaryCta: {
    label: "Browse popular subjects",
    href: "#popular-tutor-searches",
    title: "Jumps to Popular Tutor Searches.",
    ariaLabel: "Browse popular subjects (jumps to popular tutor searches)."
  }
} as const;

export const whyFamiliesChooseCopy = {
  eyebrow: "",
  title: "Choose the right tutor with confidence",
  description:
    "Everything is designed to make comparing tutors simpler, clearer, and less stressful.",
  items: [
    {
      title: "Clear profiles",
      description:
        "See the key details you need to compare tutors in one place."
    },
    {
      title: "Real availability",
      description:
        "Check when tutors are available before spending time messaging."
    },
    {
      title: "Easy comparison",
      description:
        "Compare subject, level, lesson style, location, and next steps clearly."
    },
    {
      title: "Simple next steps",
      description:
        "Move forward when you\u2019re ready, without pressure or confusion."
    }
  ]
} as const;

export const homeHowItWorksCopy = {
  eyebrow: "How it works",
  title: "Three simple steps to get tutoring moving",
  description:
    "Start with the search, then use the platform to keep tutoring clearer after the first booking.",
  steps: [
    {
      title: "Search by subject, level and availability",
      description:
        "Start with the subject and level you need, then narrow the search by location and real availability."
    },
    {
      title: "Compare tutors, message and book",
      description:
        "Review tutor profiles, ask questions and arrange lessons without switching between different tools."
    },
    {
      title: "Keep homework, notes and progress in one place",
      description:
        "Use TutorSeekers to stay on top of homework, lesson summaries, shared resources and progress."
    }
  ]
} as const;

export const featuredSearchesCopy = {
  eyebrow: "Popular tutor searches",
  title: "Start with a search parents and students make every day",
  description:
    "Jump into a popular tutor search, then refine by level, location and availability inside the tutor search.",
  items: [
    {
      title: "Maths Tutors",
      description: "GCSE, A-Level and university support for confidence, revision and exam technique.",
      href: buildTutorSubjectRoute("maths")
    },
    {
      title: "English Tutors",
      description: "Reading, writing, literature and exam support in one-to-one lessons.",
      href: buildTutorSubjectRoute("english")
    },
    {
      title: "Biology Tutors",
      description: "Clear support for core concepts, revision planning and exam practice.",
      href: buildTutorSubjectRoute("biology")
    },
    {
      title: "Chemistry Tutors",
      description: "Help with calculations, practical understanding and question technique.",
      href: buildTutorSubjectRoute("chemistry")
    },
    {
      title: "Physics Tutors",
      description: "Support for formulas, problem-solving and confidence with longer questions.",
      href: buildTutorSubjectRoute("physics")
    },
    {
      title: "Online Tutors",
      description: "Widen the search and focus on tutors who can teach online from anywhere.",
      href: buildTutorSearchHref({ locationMode: "online", location: "", page: 1 })
    }
  ],
  quickLinks: [
    { label: "GCSE Tutors", levelMatchers: ["GCSE", "GCSE/Nats 3-5"] },
    { label: "A-Level Tutors", levelMatchers: ["A-Level", "A-Level/Highers"] },
    { label: "Browse all tutors", href: tutorSearchRoute }
  ]
} as const;

export const homePlatformBenefitsCopy = {
  eyebrow: "From the first lesson",
  title: "Keep the tutoring journey organised",
  description:
    "TutorSeekers is built to support the work that happens between lessons as well as the search that starts them.",
  items: [
    {
      title: "View homework, lesson summaries and tutor notes",
      description:
        "See what was covered, what needs to be practised next, and what your tutor wants the student to focus on."
    },
    {
      title: "Access resources shared by the tutor",
      description:
        "Keep lesson links, files and shared materials easy to revisit instead of losing them in messages."
    },
    {
      title: "Take online lessons through the platform",
      description:
        "Use TutorSeekers for online learning when meeting in person is not the best fit."
    },
    {
      title: "Keep parents and students aligned",
      description:
        "Homework, notes and progress stay visible so everyone knows what happens next."
    }
  ]
} as const;

export const supportingServicesCopy = {
  eyebrow: "More ways to learn",
  title: "Extra support when tutoring is not the whole answer",
  description:
    "Courses, study resources, video learning and Q&A sit lower down the page so they support tutoring rather than compete with it.",
  items: [
    {
      title: "Tutor-created courses",
      description:
        "Explore structured courses when a student needs focused revision, holiday learning or topic-based support.",
      href: tutorCoursesRoute,
      cta: "View courses"
    },
    {
      title: "Knowledge Centre",
      description:
        "Read practical study advice, subject guides and educational content that supports learning between lessons.",
      href: knowledgeCentreRoute,
      cta: "Read articles"
    },
    {
      title: "Video courses",
      description:
        "Use video learning for flexible revision, reinforcement and independent study at home.",
      href: videoCoursesRoute,
      cta: "Watch videos"
    },
    {
      title: "Questions and Answers",
      description:
        "Ask subject questions and use expert input when a student gets stuck between lessons.",
      href: serviceQuestionsRoute,
      cta: "Explore Q&A"
    }
  ]
} as const;

export const latestBlogsCopy = {
  eyebrow: "Advice and study resources",
  title: "Helpful reading between lessons",
  description:
    "Use practical study guides and subject advice to support progress between tutoring sessions."
} as const;

export const homeCtaBands = {
  mid: {
    title: "Ready to see which tutors fit the week best?",
    description:
      "Search by subject, level, location and availability now, then compare the tutors that fit the week best.",
    primaryCta: { label: "Find tutors", href: tutorSearchRoute },
    secondaryCta: { label: "How it works", href: "#how-it-works" }
  },
  final: {
    title: "Start with the tutor search, then keep everything in one place",
    description:
      "Find the right tutor, book lessons, and stay organised with homework, notes and resources from any device.",
    primaryCta: { label: "Find tutors", href: tutorSearchRoute },
    secondaryCta: { label: "Browse tutors", href: tutorSearchRoute },
    supportingNote: "Explore tutors first. Decide when you\u2019re ready."
  }
} as const;

export const tutorHeroCopy = {
  eyebrow: "For tutors",
  title: "Grow your tutoring business and manage it in one place",
  description:
    "Share real availability so families only contact you for times you actually teach. Manage lessons, homework, notes, online teaching and student communication in one place, choose Stripe Connect or your own payment arrangements, and do it without paying a platform subscription.",
  primaryCta: {
    label: "Become a tutor"
  },
  secondaryCta: {
    label: "Talk to us",
    href: "/company/contact-us"
  },
  heroFeatureRows: [
    {
      key: "availability",
      text: "Real availability"
    },
    {
      key: "payments",
      text: "Choose Stripe Connect or private payments, with no platform subscription."
    },
    {
      key: "workflow",
      text: "Manage lessons, recurring rules, cancellations, notes and homework in one workflow."
    },
    {
      key: "resources",
      text: "Create blogs, tutor courses, paid video learning and broader student resources."
    },
    {
      key: "online",
      text: "Teach online with video, whiteboard, hidden notes and lesson recording support."
    }
  ]
} as const;

export const tutorValuePillarsCopy = {
  eyebrow: "Why tutors use TutorSeekers",
  title: "The core platform benefits, without the extra admin sprawl",
  description:
    "TutorSeekers is built to help tutors bring in better-fit enquiries, stay organised and grow income without a subscription.",
  items: [
    {
      title: "Get matched with the right students",
      description:
        "Show your subjects, levels, locations and real availability so enquiries start from a better fit."
    },
    {
      title: "Run your tutoring business in one place",
      description:
        "Manage lessons, recurring lesson rules, cancellations, lesson notes, homework and shared resources together."
    },
    {
      title: "Get paid your way",
      description:
        "Use Stripe Connect for direct student-to-tutor payments or arrange payment yourself if that suits you better."
    }
  ]
} as const;

export const tutorWorkflowCopy = {
  eyebrow: "Tutor workflow",
  title: "How TutorSeekers supports the teaching workflow",
  description:
    "From the first enquiry to follow-up after the lesson, the platform is built around how tutors actually work.",
  steps: [
    {
      title: "Share your profile, subjects and real availability",
      description:
        "Publish the details families need so they contact you for times and subjects that genuinely fit."
    },
    {
      title: "Get relevant enquiries and arrange lessons",
      description:
        "Connect directly with students and parents, answer questions and move lessons forward from one place."
    },
    {
      title: "Manage lessons, notes, homework and cancellations",
      description:
        "Keep recurring lessons, lesson changes, post-lesson notes and homework closer to the tutoring relationship."
    },
    {
      title: "Keep growing with resources, online tools and courses",
      description:
        "Use TutorSeekers for blogs, tutor-created courses, paid video learning and broader student support."
    }
  ]
} as const;

export const tutorMonetisationCopy = {
  eyebrow: "Earnings and monetisation",
  title: "Choose how you get paid and how you grow income",
  description:
    "TutorSeekers supports direct tutoring income and broader monetisation without forcing every tutor into the same model.",
  items: [
    {
      title: "Stripe Connect payments",
      description:
        "Students can pay directly into your Stripe account, with TutorSeekers helping you get the setup in place."
    },
    {
      title: "Private payment arrangements",
      description:
        "If you prefer, you can arrange payments yourself and still use TutorSeekers for lessons, notes and admin."
    },
    {
      title: "Tutor-created courses and group courses",
      description:
        "Offer structured courses alongside one-to-one tutoring and broaden the ways students can learn from you."
    },
    {
      title: "Blogs and paid video courses",
      description:
        "Publish learning content and paid video resources to support students between lessons and add extra income streams."
    }
  ]
} as const;

export const tutorAdminFeaturesCopy = {
  eyebrow: "Admin and accounts",
  title: "Keep records clearer for yourself and your accountant",
  description:
    "Track what matters to the business without relying on disconnected spreadsheets for every step.",
  items: [
    {
      title: "Track lesson income and materials sold",
      description:
        "Keep tutoring income and sales from resources or courses visible alongside the rest of your work."
    },
    {
      title: "Record expenses against students or the business",
      description:
        "Capture expenses and note whether they relate to a particular student or your wider tutoring operation."
    },
    {
      title: "Export for accountant use",
      description:
        "Prepare income and expenditure data in a format that is easier to hand over at year end."
    },
    {
      title: "Keep next-lesson notes and records together",
      description:
        "Store teaching notes, lesson summaries and follow-up actions in one place instead of rebuilding context each week."
    }
  ]
} as const;

export const tutorOnlineFeaturesCopy = {
  eyebrow: "Online lessons",
  title: "Teach online with the tools wrapped around the lesson",
  description:
    "Online teaching can include the lesson itself and the working notes around it, rather than splitting them across separate tools.",
  items: [
    {
      title: "Video lessons",
      description: "Teach online inside the platform when meeting in person is not the best fit."
    },
    {
      title: "Shared whiteboard",
      description: "Use a live whiteboard for explanation, worked examples and collaborative teaching."
    },
    {
      title: "Hidden tutor notes",
      description: "Keep teaching prompts and reminders visible to you without distracting the student."
    },
    {
      title: "Lesson recording",
      description: "Keep a record of the session when recording is appropriate for the lesson setup."
    }
  ]
} as const;

export const tutorFaqCopy = {
  eyebrow: "FAQ and reassurance",
  title: "Questions tutors usually ask before joining",
  description:
    "A few of the practical details that matter when you are deciding whether the platform is right for your tutoring business.",
  items: [
    {
      question: "Do I need to pay a platform subscription?",
      answer:
        "No. TutorSeekers does not require a platform subscription. If you use Stripe Connect, standard Stripe payment processing fees still apply."
    },
    {
      question: "How do payments work?",
      answer:
        "You can use Stripe Connect so payments go directly from the student to your Stripe account, or you can arrange payment yourself and still use the platform for lessons, notes and admin."
    },
    {
      question: "What if I teach a subject that is not listed?",
      answer:
        "If a subject does not exist yet, TutorSeekers can add it so your teaching offer can still be represented properly."
    },
    {
      question: "Can I suggest product improvements?",
      answer:
        "Yes. Tutors can suggest platform improvements and request features that would make the workflow better."
    },
    {
      question: "Can I keep online lessons and follow-up notes together?",
      answer:
        "Yes. The platform is designed to support online lessons, lesson notes, homework and next-step planning in one place."
    }
  ]
} as const;

export const tutorCtaBands = {
  mid: {
    title: "Want enquiries that fit how you actually teach?",
    description:
      "Share your real availability, set out how you teach, and let families contact you for the times that genuinely work.",
    primaryCta: { label: "Become a tutor" },
    secondaryCta: { label: "Talk to us", href: "/company/contact-us" }
  },
  final: {
    title: "Build a tutoring setup that covers more than the lesson itself",
    description:
      "Join TutorSeekers to manage teaching, admin, payments and student support without paying a platform subscription.",
    primaryCta: { label: "Become a tutor" },
    secondaryCta: { label: "Learn more", href: "/company/contact-us" }
  }
} as const;
