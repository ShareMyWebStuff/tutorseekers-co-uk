export type WelcomeEmailAccountType = "P" | "S" | "T" | string | null | undefined;

type WelcomeEmailContent = {
  preview: string;
  intro: string;
  notice?: {
    title: string;
    description: string;
  };
  features: Array<{
    title: string;
    description: string;
  }>;
  ctaLabel: string;
  supportLead: string;
};

const parentContent: WelcomeEmailContent = {
  preview: "Welcome to TutorSeekers. Start finding the right tutor for your child.",
  intro:
    "Your parent account is now active. TutorSeekers is here to help you find the right support with less guesswork, whether that means preparing for exams, strengthening coursework, or building confidence week by week.",
  features: [
    {
      title: "Find tutors by subject and level",
      description:
        "Start with the subject your child needs, narrow by level, and focus on support that feels relevant from the beginning."
    },
    {
      title: "Compare tutor profiles and experience",
      description:
        "Review teaching backgrounds, tutoring approaches, and profile details before deciding who to contact."
    },
    {
      title: "Book support for exams, coursework, or confidence",
      description:
        "Use TutorSeekers when your child needs structured revision, ongoing tuition, or simply a calmer boost in the right direction."
    }
  ],
  ctaLabel: "Start exploring tutors",
  supportLead: "Need a hand getting started?"
};

const studentContent: WelcomeEmailContent = {
  preview: "Welcome to TutorSeekers. Find support that fits how you like to learn.",
  intro:
    "Your student account is now active. TutorSeekers is designed to help you find useful support for revision, coursework, and building confidence without making the search feel overwhelming.",
  features: [
    {
      title: "Find tutors for your subject and level",
      description:
        "Start with the subject you need most and focus on tutors who support the level you are working at now."
    },
    {
      title: "Compare tutors who feel like a good fit",
      description:
        "Look through tutor profiles, teaching experience, and approach so you can choose support that matches how you learn."
    },
    {
      title: "Get help for exams, coursework, or confidence building",
      description:
        "Use TutorSeekers when you need steady revision support, help with assignments, or a bit more confidence in tricky topics."
    }
  ],
  ctaLabel: "Start exploring tutors",
  supportLead: "Need a hand getting started?"
};

const tutorContent: WelcomeEmailContent = {
  preview: "Welcome to TutorSeekers. Build your tutor profile and get ready for enquiries.",
  intro:
    "Your tutor account is now active. TutorSeekers is built to help you present your subjects, experience, and availability clearly so families can understand your offer and take the next step with confidence.",
  notice: {
    title: "Complete your verification before connecting with students",
    description:
      "Before you start connecting with students and parents, please complete your photo identity, address, and references checks. We ask tutors to do this for safeguarding, so families can see that your account details have been reviewed."
  },
  features: [
    {
      title: "Receive enquiries for times you actually teach",
      description:
        "Show your real availability so families contact you for slots that genuinely work, helping you spend less time on dead-end requests."
    },
    {
      title: "Run lessons, notes, and homework in one place",
      description:
        "Keep bookings, recurring lesson rules, cancellations, lesson notes, homework, and follow-up planning together so teaching stays easier to manage."
    },
    {
      title: "Take payments your way and grow your tutoring income",
      description:
        "Use Stripe Connect or private payment arrangements, then build beyond one-to-one lessons with courses, blogs, video learning, and shared resources."
    }
  ],
  ctaLabel: "Complete your verification",
  supportLead: "Need a hand with verification or tutor profile setup?"
};

export function getWelcomeEmailContent(accountType: WelcomeEmailAccountType): WelcomeEmailContent {
  const normalizedAccountType =
    typeof accountType === "string" ? accountType.trim().toUpperCase() : "";

  switch (normalizedAccountType) {
    case "T":
      return tutorContent;
    case "S":
      return studentContent;
    case "P":
    default:
      return parentContent;
  }
}

export function getWelcomeEmailSubject(accountType: WelcomeEmailAccountType): string {
  const normalizedAccountType =
    typeof accountType === "string" ? accountType.trim().toUpperCase() : "";

  switch (normalizedAccountType) {
    case "T":
      return "Welcome to TutorSeekers | Complete your tutor verification";
    case "S":
      return "Welcome to TutorSeekers | Ready when you are";
    case "P":
    default:
      return "Welcome to TutorSeekers | Your account is ready";
  }
}
