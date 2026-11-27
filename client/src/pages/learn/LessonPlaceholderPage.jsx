import { useParams } from 'react-router-dom';
import ComingSoonPage from '../ComingSoonPage';
import NotFoundPage from '../NotFoundPage';
import { allLessons } from '../../data/learningCatalog';

/*
 * /learn/:categorySlug/:lessonSlug
 * Phase 2: confirms the lesson exists and shows what it will contain.
 * Phase 5: replaced by the real W3Schools-style lesson page.
 */
export default function LessonPlaceholderPage() {
  const { categorySlug, lessonSlug } = useParams();
  const lesson = allLessons.find((l) => l.categorySlug === categorySlug && l.slug === lessonSlug);

  if (!lesson) return <NotFoundPage />;

  return (
    <ComingSoonPage
      title={lesson.title}
      phase={5}
      summary={`${lesson.categoryTitle} · ${lesson.level}`}
      features={[
        'Topic introduction and simple explanation',
        'Nepal-focused examples',
        'Important terminology and tables',
        'Key takeaways and related topics',
        'Previous / Next navigation and "Mark as completed"',
      ]}
    />
  );
}
