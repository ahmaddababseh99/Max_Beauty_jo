import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuizView } from "@/components/quiz/QuizView";
import { loadCatalog, loadChrome, loadQuiz } from "@/lib/data";
import { getLocale } from "@/lib/locale-server";
import { MESSAGES } from "@/messages";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const [quiz, chrome] = await Promise.all([loadQuiz(locale), loadChrome(locale)]);
  if (!quiz) return {};
  return pageMetadata({
    locale, path: "/skin-quiz", chrome,
    title: quiz.seo.title ?? quiz.title,
    description: quiz.seo.description ?? MESSAGES[locale].seo.quiz(chrome.siteName),
    image: quiz.seo.image, canonical: quiz.seo.canonical,
  });
}

/** /skin-quiz: questions from Strapi (Skin quiz); 3 products under every answer and the routine at the end, from the published catalogue. */
export default async function SkinQuizPage() {
  const locale = await getLocale();
  const [quiz, catalog] = await Promise.all([loadQuiz(locale), loadCatalog(locale)]);
  if (!quiz) notFound();
  return (
    <div className="wrap">
      <QuizView quiz={quiz} deliveryTime={catalog.settings.deliveryTime} budget={catalog.settings.budget} />
    </div>
  );
}
