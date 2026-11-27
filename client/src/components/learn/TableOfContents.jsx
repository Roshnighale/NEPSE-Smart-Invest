import { useEffect, useState } from 'react';
import { headingId } from '../../utils/text';

/*
 * Right-hand "On this page" list. Highlights the section currently on screen.
 */
export default function TableOfContents({ blocks }) {
  const headings = blocks.filter((b) => b.type === 'heading').map((b) => ({ id: headingId(b.text), text: b.text }));
  const [activeId, setActiveId] = useState(headings[0]?.id);
  const idsKey = headings.map((h) => h.id).join('|');

  useEffect(() => {
    const elements = idsKey
      .split('|')
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!elements.length || !('IntersectionObserver' in window)) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: '-80px 0px -65% 0px' },
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [idsKey]);

  if (headings.length < 2) return null;

  return (
    <nav className="lesson-toc" aria-label="On this page">
      <p className="lesson-toc__title">On this page</p>
      <ul>
        {headings.map((heading) => (
          <li key={heading.id}>
            <a href={`#${heading.id}`} className={heading.id === activeId ? 'active' : undefined}>
              {heading.text}
            </a>
          </li>
        ))}
        <li>
          <a href="#key-takeaways">Key takeaways</a>
        </li>
      </ul>
    </nav>
  );
}
