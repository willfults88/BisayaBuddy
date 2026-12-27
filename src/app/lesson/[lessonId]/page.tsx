import { notFound } from "next/navigation";
import { ALL_LESSONS } from "@/data/curriculum";
import { buildLessonExercises } from "@/data/exercises";
import { LessonRunner } from "@/components/LessonRunner";

export function generateStaticParams() {
  return ALL_LESSONS.map((lesson) => ({
    lessonId: lesson.id,
  }));
}

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const lesson = ALL_LESSONS.find((l) => l.id === lessonId);
  if (!lesson) {
    notFound();
  }

  const exercises = buildLessonExercises(lesson);

  return (
    <LessonRunner
      title={lesson.title}
      exercises={exercises}
      lessonId={lesson.id}
      xpReward={lesson.xpReward}
      backHref="/"
    />
  );
}
