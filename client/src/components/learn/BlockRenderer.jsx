import Icon from '../common/Icon';
import { headingId } from '../../utils/text';

/*
 * Turns lesson "blocks" from the API into HTML.
 * Text is rendered as plain React text (never as raw HTML), so lesson content
 * can never inject scripts. Only **bold** is converted, safely, into <strong>.
 */

/** Renders text with **bold** parts. */
export function RichText({ text }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>,
  );
}

/** Splits text on blank lines into paragraphs; single line breaks become <br />. */
function Paragraphs({ text }) {
  return String(text)
    .split(/\n\s*\n/)
    .map((para, i) => (
      <p key={i}>
        {para.split('\n').map((line, j) => (
          <span key={j}>
            {j > 0 && <br />}
            <RichText text={line} />
          </span>
        ))}
      </p>
    ));
}

function Block({ block }) {
  switch (block.type) {
    case 'heading':
      return <h2 id={headingId(block.text)}>{block.text}</h2>;

    case 'paragraph':
      return <Paragraphs text={block.text} />;

    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag className="lesson-list">
          {block.items.map((item, i) => (
            <li key={i}>
              <RichText text={item} />
            </li>
          ))}
        </Tag>
      );
    }

    case 'steps':
      return (
        <ol className="lesson-steps">
          {block.items.map((item, i) => (
            <li key={i}>
              <span className="lesson-steps__num">{i + 1}</span>
              <span>
                <RichText text={item} />
              </span>
            </li>
          ))}
        </ol>
      );

    case 'table':
      return (
        <div className="lesson-table">
          <table>
            {block.caption && <caption>{block.caption}</caption>}
            <thead>
              <tr>
                {block.headers.map((header) => (
                  <th key={header} scope="col">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c}>
                      <RichText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'example':
      return (
        <div className="lesson-box lesson-box--example">
          <p className="lesson-box__label">
            <Icon name="target" size={16} /> Example{block.title ? `: ${block.title}` : ''}
          </p>
          <Paragraphs text={block.text} />
        </div>
      );

    case 'tip':
      return (
        <div className="lesson-box lesson-box--tip">
          <p className="lesson-box__label">
            <Icon name="info" size={16} /> Tip
          </p>
          <Paragraphs text={block.text} />
        </div>
      );

    case 'warning':
      return (
        <div className="lesson-box lesson-box--warning">
          <p className="lesson-box__label">
            <Icon name="alert" size={16} /> Important
          </p>
          <Paragraphs text={block.text} />
        </div>
      );

    case 'formula':
      return (
        <div className="lesson-formula">
          {block.title && <p className="lesson-formula__title">{block.title}</p>}
          <code className="lesson-formula__expr">{block.text}</code>
          {block.caption && <p className="lesson-formula__caption">{block.caption}</p>}
        </div>
      );

    default:
      return null; // unknown block types are ignored safely
  }
}

export default function BlockRenderer({ blocks }) {
  return blocks.map((block, i) => <Block key={i} block={block} />);
}
