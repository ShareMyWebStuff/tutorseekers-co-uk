export const tutorSearchRoute = "/tutor-search";
export const becomeTutorRoute = "/become-a-tutor";
export const knowledgeCentreRoute = "/knowledge-centre";
export const videoCoursesRoute = "/video-courses";
export const tutorCoursesRoute = "/tutor-courses";
export const blogsRoute = "/blogs";
export const serviceCoursesRoute = "/services/courses";
export const serviceQuestionsRoute = "/services/questions";
export const studyBuddiesRoute = "/services/study-buddies";
export const studentAdsRoute = "/services/student-ads";

export type ServiceNavLink = {
  href: string;
  label: string;
};

export const servicesMenuLinks: ServiceNavLink[] = [
  { href: knowledgeCentreRoute, label: "Knowledge Centre" },
  { href: videoCoursesRoute, label: "Video Courses" },
  { href: tutorCoursesRoute, label: "Tutor Courses" },
  { href: blogsRoute, label: "Blogs" }
];

export const activityCenterServiceLinks: ServiceNavLink[] = [
  { href: knowledgeCentreRoute, label: "Knowledge Centre" },
  { href: videoCoursesRoute, label: "Video Courses" },
  { href: tutorCoursesRoute, label: "Tutor Courses" }
];
