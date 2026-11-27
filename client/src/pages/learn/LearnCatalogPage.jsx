import { Link, useParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import { Alert } from '../../components/common/Feedback';
import NotFoundPage from '../NotFoundPage';
import { learningCategories, totalLessons } from '../../data/learningCatalog';

/*
 * /learn                 -> all categories with their lesson lists
 * /learn/:categorySlug   -> one category only
 *
 * Phase 2: shows the topic catalogue. Lesson pages arrive in Phase 5.
 */
export default function LearnCatalogPage() {
  const { categorySlug } = useParams();
  const selected = categorySlug ? learningCategories.find((c) => c.slug === categorySlug) : null;

  if (categorySlug && !selected) return <NotFoundPage />;

  const categories = selected ? [selected] : learningCategories;
  const title = selected ? selected.title : 'Learn NEPSE';
  const subtitle = selected
    ? selected.description
    : `A structured path from stock market basics to risk management — ${learningCategories.length} categories and ${totalLessons} lessons.`;

  const crumbs = [{ label: 'Home', to: '/' }, { label: 'Learn', to: selected ? '/learn' : undefined }];
  if (selected) crumbs.push({ label: selected.title });

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} crumbs={crumbs} />
      <div className="container page">
        <Alert type="info" title="Lesson content is coming in Phase 5">
          <p>
            The topic list below is final. Full lessons with examples, tables, key takeaways and progress tracking will
            be added in the learning-module phase.
          </p>
        </Alert>

        <div className="catalog">
          {categories.map((category) => (
            <section key={category.slug} className="catalog__category card" style={{ '--cat-color': category.color }}>
              <header className="catalog__head">
                <span className="catalog__num">{learningCategories.indexOf(category) + 1}</span>
                <div>
                  <h2>
                    <Link to={`/learn/${category.slug}`}>{category.title}</Link>
                  </h2>
                  <span className="badge">{category.level}</span>{' '}
                  <span className="badge badge--green">{category.lessons.length} lessons</span>
                </div>
              </header>
              {!selected && <p className="text-muted">{category.description}</p>}
              <ol className="catalog__lessons">
                {category.lessons.map((lesson) => (
                  <li key={lesson.slug}>
                    <Link to={`/learn/${category.slug}/${lesson.slug}`}>
                      <span>{lesson.title}</span>
                      <Icon name="chevronRight" size={16} />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
