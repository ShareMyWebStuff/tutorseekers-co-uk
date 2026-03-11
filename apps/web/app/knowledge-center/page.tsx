import { redirect } from "next/navigation";

import { knowledgeCentreRoute } from "@/lib/service-routes";

export default function KnowledgeCenterPage() {
  redirect(knowledgeCentreRoute);
}
