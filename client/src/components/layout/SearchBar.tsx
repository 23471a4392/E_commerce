import React, { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Search, X } from 'lucide-react';
import { productService } from '../../services';

const RECENT_SEARCHES_KEY = 'oppenheimer_recent_searches_v1';
const MAX_RECENT = 5;

export interface SearchBarProps {
  onNavigate?: () => void;
  placeholder?: string;
}

function loadRecentQueries(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((q): q is string => typeof q === 'string') : [];
  } catch {
    return [];
  }
}

export function SearchBar({
  onNavigate,
  placeholder = 'Search products, brands, categories...',
}: SearchBarProps): React.ReactElement {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [recentQueries, setRecentQueries] = useState<string[]>(() => loadRecentQueries());
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [isFetching, setIsFetching] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const navigate = useNavigate();

  const displayedItems = query.trim().length >= 2 ? suggestions : recentQueries;
  const showingRecent = query.trim().length < 2;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setIsFetching(false);
      return;
    }

    let cancelled = false;
    setIsFetching(true);
    const timer = setTimeout(async () => {
      try {
        const items = await productService.getAutocomplete(trimmed, 8);
        if (!cancelled) {
          setSuggestions(Array.isArray(items) ? items : []);
        }
      } catch {
        if (!cancelled) setSuggestions([]);
      } finally {
        if (!cancelled) setIsFetching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const commitSearch = (rawTerm: string) => {
    const term = rawTerm.trim();
    setIsOpen(false);
    setActiveIndex(-1);

    if (term) {
      setRecentQueries((prev) => {
        const next = [term, ...prev.filter((q) => q.toLowerCase() !== term.toLowerCase())].slice(
          0,
          MAX_RECENT
        );
        if (typeof window !== 'undefined' && window.localStorage) {
          try {
            window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage restrictions
          }
        }
        return next;
      });
    }

    navigate(term ? `/catalog?search=${encodeURIComponent(term)}` : '/catalog');
    onNavigate?.();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && displayedItems[activeIndex]) {
      setQuery(displayedItems[activeIndex]);
      commitSearch(displayedItems[activeIndex]);
    } else {
      commitSearch(query);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1 < displayedItems.length ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 >= 0 ? prev - 1 : displayedItems.length - 1));
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} role="search" className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          aria-hidden="true"
        />
        <input
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen && displayedItems.length > 0}
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined
          }
          aria-label="Search products"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(-1);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-9 pr-8 text-sm text-gray-900 placeholder:text-gray-500 focus:border-brand-500 focus:bg-white"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setSuggestions([]);
              setActiveIndex(-1);
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-gray-400 hover:text-gray-700"
            aria-label="Clear search query"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </form>

      {isOpen && (displayedItems.length > 0 || isFetching) && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={showingRecent ? 'Recent searches' : 'Search suggestions'}
          className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
        >
          <div className="border-b border-gray-100 bg-gray-50 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            {isFetching
              ? 'Searching catalog...'
              : showingRecent
                ? 'Recent Searches'
                : 'Suggested Matches'}
          </div>
          {displayedItems.map((item, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={item}
                id={`${listboxId}-opt-${idx}`}
                type="button"
                role="option"
                aria-selected={active}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setQuery(item);
                  commitSearch(item);
                }}
                className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors ${
                  active ? 'bg-brand-50 text-brand-700' : 'text-gray-800 hover:bg-gray-50'
                }`}
              >
                {showingRecent ? (
                  <Clock className="h-3.5 w-3.5 text-gray-400 shrink-0" aria-hidden="true" />
                ) : (
                  <Search className="h-3.5 w-3.5 text-gray-400 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate">{item}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
