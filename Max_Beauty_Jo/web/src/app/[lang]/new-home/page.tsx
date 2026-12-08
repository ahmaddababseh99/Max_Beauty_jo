import { redirect } from "next/navigation";
import { localePath } from "@/lib/locale";
import { getLocale } from "@/lib/locale-server";

/** /new-home was the preview of the homepage design; that design is the homepage now (2026-12-06), so old links go to "/". */
export default async function NewHomePage() {
  redirect(localePath(await getLocale(), "/"));
}
