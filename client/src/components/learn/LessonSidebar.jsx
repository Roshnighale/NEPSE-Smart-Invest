import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import Icon from '../common/Icon';

/*
 * Left sidebar on lesson pages (W3Schools-style).
 * The current category is expanded; the others can be opened with a click.
 * Completed lessons show a green tick for logged-in users.
 */
export default function LessonSidebar({ categories, currentCategorySlug, open, onClose }) {
  const [expanded, setExpanded] = useState(() => new Set([currentCategorySlug]));

  function toggle(slug) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  return (
    <aside className={`lesson-sidebar${open ? ' is-open' : ''}`} aria-label="Lessons">
      <div className="lesson-sidebar__head">
        <Link to="/learn" onClick={onClose}>
          Learn NEPSE
        </Link>
        <button type="button" className="lesson-sidebar__close" onClick={onClose} aria-label="Close lessons menu">
          <Icon name="close" size={20} />
        </button>
      </div>

      {categories.map((category) => {
        const isOpen = expanded.has(category.slug) || category.slug === currentCategorySlug;
        return (
          <div key={category.slug} className="lesson-sidebar__group">
            <button
              type="button"
              className={`lesson-sidebar__category${category.slug === currentCategorySlug ? ' is-current' : ''}`}
              aria-expanded={isOpen}
              onClick={() => toggle(category.slug)}
            >
              <span>{category.title}</span>
              {typeof category.completedCount === 'number' && category.lessons.length > 0 && (
                <small>
                  {category.completedCount}/{category.lessons.length}
                </small>
              )}
              <Icon name={isOpen ? 'chevronDown' : 'chevronRight'} size={14} />
            </button>

            {isOpen && (
              <ul>
                {category.lessons.length === 0 && <li className="lesson-sidebar__empty">Lessons coming soon</li>}
                {category.lessons.map((lesson) => (
                  <li key={lesson.slug}>
                    <NavLink to={lesson.path} onClick={onClose} className={({ isActive }) => (isActive ? 'active' : undefined)}>
                      <span>{lesson.title}</span>
                      {lesson.completed && <Icon name="check" size={14} strokeWidth={3} className="lesson-sidebar__tick" title="Completed" />}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </aside>
  );
}
