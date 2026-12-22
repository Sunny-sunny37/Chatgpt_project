import { useState, useEffect, useRef } from 'react';
import { Search, X, MessageSquare } from 'lucide-react';
import styles from './SearchChatsModal.module.css';

export default function SearchChatsModal({
  isOpen,
  onClose,
  sessions = [],
  activeSessionId = null,
  onSelectSession,
  onSearchSessions,
}) {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 0);

    const handleKeyDown = e => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed || !onSearchSessions) {
      return;
    }

    let active = true;
    const debounceTimer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await onSearchSessions(trimmed);
        if (active && Array.isArray(results)) {
          setSearchResults(results);
        }
      } catch {
        if (active) {
          setSearchResults(null);
        }
      } finally {
        if (active) {
          setIsSearching(false);
        }
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(debounceTimer);
    };
  }, [isOpen, query, onSearchSessions]);

  if (!isOpen) return null;

  const trimmedQuery = query.trim().toLowerCase();
  const titleFilteredSessions = trimmedQuery
    ? sessions.filter(session =>
        String(session.title || '').toLowerCase().includes(trimmedQuery),
      )
    : sessions;

  const displayedSessions =
    trimmedQuery && searchResults !== null
      ? searchResults
      : titleFilteredSessions;

  const handleSelect = sessionId => {
    onSelectSession(sessionId);
    setQuery('');
    setSearchResults(null);
    onClose();
  };

  const handleClose = () => {
    setQuery('');
    setSearchResults(null);
    onClose();
  };

  return (
    <div className={styles.overlay} onClick={handleClose} role='presentation'>
      <div
        className={styles.modal}
        onClick={e => e.stopPropagation()}
        role='dialog'
        aria-modal='true'
        aria-label='Search chats'
      >
        <div className={styles.searchBar}>
          <Search size={18} className={styles.searchIcon} />
          <input
            ref={inputRef}
            type='text'
            className={styles.searchInput}
            placeholder='Search chats...'
            value={query}
            onChange={e => {
              const value = e.target.value;
              setQuery(value);
              if (!value.trim()) {
                setSearchResults(null);
                setIsSearching(false);
              }
            }}
          />
          {query && (
            <button
              type='button'
              className={styles.clearBtn}
              onClick={() => {
                setQuery('');
                setSearchResults(null);
                setIsSearching(false);
                inputRef.current?.focus();
              }}
              aria-label='Clear search'
            >
              Clear
            </button>
          )}
          <button
            type='button'
            className={styles.closeBtn}
            onClick={handleClose}
            aria-label='Close search'
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.resultsContainer}>
          <div className={styles.sectionLabel}>
            {trimmedQuery ? 'Matching Conversations' : 'Recent Conversations'}
          </div>

          {isSearching ? (
            <div className={styles.emptyState}>Searching...</div>
          ) : displayedSessions.length === 0 ? (
            <div className={styles.emptyState}>
              {trimmedQuery
                ? `No conversations found matching "${query.trim()}".`
                : 'No recent conversations yet.'}
            </div>
          ) : (
            <div className={styles.resultsList}>
              {displayedSessions.map(session => {
                const isActive =
                  Number(activeSessionId) === Number(session.id);
                return (
                  <button
                    key={session.id}
                    type='button'
                    className={`${styles.resultItem} ${
                      isActive ? styles.activeResult : ''
                    }`}
                    onClick={() => handleSelect(session.id)}
                  >
                    <MessageSquare size={16} className={styles.itemIcon} />
                    <span className={styles.itemTitle}>{session.title}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
