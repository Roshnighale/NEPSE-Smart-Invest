import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from './Icon';

/*
 * Search input that sends the user to /search?q=...
 * size="lg" is the big hero search on the Home page.
 */
export default function SearchBox({ size = 'sm', placeholder = 'Search topics…', onSearch, initialValue = '' }) {
  const [query, setQuery] = useState(initialValue);
  const navigate = useNavigate();

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    if (onSearch) onSearch(trimmed);
  }

  return (
    <form className={`search-box ${size === 'lg' ? 'search-box--lg' : ''}`} onSubmit={handleSubmit} role="search">
      <label htmlFor={`search-${size}`} className="sr-only">
        Search
      </label>
      <Icon name="search" size={size === 'lg' ? 20 : 16} className="search-box__icon" />
      <input
        id={`search-${size}`}
        className="input"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        maxLength={80}
      />
      {size === 'lg' && (
        <button type="submit" className="btn btn--primary">
          Search
        </button>
      )}
    </form>
  );
}
