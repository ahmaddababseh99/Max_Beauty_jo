import { notFound } from "next/navigation";

// This segment never renders (it always throws the 404), so there is nothing to validate for instant navigation.
export const instant = false;

// Any URL no page matches: the 404 page (./not-found.tsx) inside the site layout, in the visitor's language.
export default function Missing() {
  notFound();
}
