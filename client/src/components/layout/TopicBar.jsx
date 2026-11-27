import { NavLink } from 'react-router-dom';
import { learningCategories } from '../../data/learningCatalog';

/*
 * Dark strip of learning topics under the navbar (W3Schools-style topic bar).
 */
export default function TopicBar() {
  return (
    <nav className="topicbar" aria-label="Learning topics">
      <div className="container topicbar__inner">
        <NavLink to="/learn" end>
          All Topics
        </NavLink>
        {learningCategories.map((category) => (
          <NavLink key={category.slug} to={`/learn/${category.slug}`}>
            {category.title}
          </NavLink>
        ))}
        <NavLink to="/glossary">Glossary</NavLink>
      </div>
    </nav>
  );
}
