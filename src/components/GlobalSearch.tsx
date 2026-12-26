import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { itemSubtitle } from '../lib/catalog';
import { makeItemHash } from '../lib/router';
import { checkToyInputSafety, isToyHosted, toyInputSafetyMessage } from '../lib/toySdk';
import { useModalDialog } from '../lib/useModalDialog';
import type { CatalogItem, Kind, SeasonDataset } from '../types';
import { CardImage } from './CardImage';

const kindLabels: Record<Kind, string> = {
  hero: '英雄',
  player: '棋手',
  talent: '天赋',
  equipment: '装备',
  effect: '效果牌',
};

interface Props {
  season: SeasonDataset;
  onClose: () => void;
  onSelect: (item: CatalogItem) => void;
}

export function GlobalSearch({ season, onClose, onSelect }: Props) {
  const { allItems, meta } = season;
  const toyHosted = isToyHosted();
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [active, setActive] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const [safetyMessage, setSafetyMessage] = useState('');
  const [safetyError, setSafetyError] = useState(false);
  const [checking, setChecking] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);
  const checkingRef = useRef(false);
  const titleId = useId();
  const inputId = useId();
  const listId = useId();
  const safetyId = useId();

  const { dialogRef, requestClose, closedByProps } = useModalDialog(true, onClose);

  const findMatches = (raw: string) => {
    const needle = raw.trim().toLocaleLowerCase();
    if (!needle) return allItems.filter((item) => item.kind === 'hero').slice(0, 7);
    return allItems.filter((item) => item.searchText.toLocaleLowerCase().includes(needle)).slice(0, 30);
  };

  const results = useMemo(
    () => findMatches(appliedQuery),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [appliedQuery, allItems],
  );

  useEffect(() => {
    setActive(0);
  }, [appliedQuery]);

  // Debounce live-region announcements so screen readers aren't spammed per keystroke
  useEffect(() => {
    if (!appliedQuery.trim()) {
      setAnnouncement('');
      return;
    }
    const timer = window.setTimeout(() => {
      setAnnouncement(
        results.length === 0
          ? '没有匹配结果'
          : `找到 ${results.length}${results.length === 30 ? ' 条以上' : ' 条'}匹配结果`,
      );
    }, 280);
    return () => window.clearTimeout(timer);
  }, [appliedQuery, results.length]);

  const move = (delta: number) => {
    setActive((current) => {
      if (!results.length) return 0;
      const next = (current + delta + results.length) % results.length;
      const node = listRef.current?.children[next] as HTMLElement | undefined;
      node?.scrollIntoView({ block: 'nearest' });
      return next;
    });
  };

  const commit = (item?: CatalogItem) => {
    if (!item) return;
    onSelect(item);
  };

  const resetSafety = () => {
    requestIdRef.current += 1;
    checkingRef.current = false;
    setChecking(false);
    setSafetyMessage('');
    setSafetyError(false);
  };

  const handleQueryChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    resetSafety();
    setQuery(value);
    if (!toyHosted) {
      setAppliedQuery(value);
    } else if (!value.trim()) {
      setAppliedQuery('');
    }
  };

  const validateAndCommit = async (item?: CatalogItem, rawText = query) => {
    const text = rawText.trim();
    if (!text) {
      if (item) commit(item);
      return;
    }
    if (checkingRef.current) return;

    const requestId = ++requestIdRef.current;
    checkingRef.current = true;
    setChecking(true);
    setSafetyError(false);
    setSafetyMessage('正在校验搜索内容…');
    setAnnouncement('正在校验搜索内容…');

    try {
      const outcome = await checkToyInputSafety(text, 'global_search');
      if (requestId !== requestIdRef.current) return;
      if (outcome.passed) {
        setSafetyMessage('');
        setSafetyError(false);
        setAppliedQuery(text);
        const candidate = item ?? findMatches(text)[0];
        if (candidate) commit(candidate);
        return;
      }
      const message = toyInputSafetyMessage(outcome) ?? '暂时无法验证搜索内容，请稍后再试。';
      setSafetyError(true);
      setSafetyMessage(message);
      setAnnouncement(message);
    } catch {
      if (requestId !== requestIdRef.current) return;
      const message = '暂时无法验证搜索内容，请稍后再试。';
      setSafetyError(true);
      setSafetyMessage(message);
      setAnnouncement(message);
    } finally {
      if (requestId === requestIdRef.current) {
        checkingRef.current = false;
        setChecking(false);
      }
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (checkingRef.current) return;
    const text = query.trim();
    if (!text) return;
    const candidate = text === appliedQuery.trim() ? results[active] : undefined;
    void validateAndCommit(candidate, text);
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // IME-safe Enter handling (includes keyCode === 229 fallback for Safari WebKit bug 165004)
    const isComposing = event.nativeEvent.isComposing || event.keyCode === 229;

    if (event.key === 'Enter') {
      if (isComposing) event.preventDefault();
      return;
    }

    if (isComposing) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    } else if (event.key === 'Home' && results.length > 0) {
      event.preventDefault();
      setActive(0);
    } else if (event.key === 'End' && results.length > 0) {
      event.preventDefault();
      setActive(results.length - 1);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="archive-dialog search-dialog"
      aria-labelledby={titleId}
      {...closedByProps}
    >
      <h1 id={titleId} className="visually-hidden">
        全站搜索
      </h1>

      <form
        className="search-form"
        role="search"
        aria-label="全站搜索"
        onSubmit={handleSubmit}
        aria-busy={checking}
      >
        <div className="search-input-row">
          <Search size={21} aria-hidden="true" />
          <label htmlFor={inputId} className="visually-hidden">
            搜索英雄、棋手、天赋、装备或效果牌
          </label>
          <input
            id={inputId}
            type="search"
            autoFocus
            value={query}
            maxLength={120}
            onChange={handleQueryChange}
            onKeyDown={onInputKeyDown}
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={results[active] ? `search-result-${results[active].id}` : undefined}
            aria-invalid={safetyError || undefined}
            aria-describedby={safetyMessage ? safetyId : undefined}
            placeholder="输入英雄、棋手、天赋、阵营或效果…"
          />
          <button type="submit" className="search-submit" disabled={checking}>
            搜索
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => void requestClose()}
            aria-label="关闭搜索"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {safetyMessage && (
          <p id={safetyId} className="search-safety">
            {safetyMessage}
          </p>
        )}
      </form>

      <div className="search-context">
        <span>
          {appliedQuery
            ? `找到 ${results.length}${results.length === 30 ? '+' : ''} 条匹配`
            : '试试“河洛”、“觉醒”或“能量”'}
        </span>
        <span className="search-keys" aria-hidden="true">
          <kbd>↑↓ 选择</kbd>
          <kbd>↵ 打开</kbd>
          <kbd>ESC 关闭</kbd>
        </span>
      </div>

      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className="search-results" id={listId} role="listbox" aria-label="搜索结果" ref={listRef}>
        {results.map((item, index) => (
          <a
            key={item.id}
            id={`search-result-${item.id}`}
            href={makeItemHash(item, meta.id)}
            role="option"
            aria-selected={index === active}
            className={`search-result-item ${index === active ? 'is-active' : ''}`}
            onMouseMove={() => setActive(index)}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
                return;
              }
              event.preventDefault();
              const text = appliedQuery.trim();
              if (!text) {
                commit(item);
                return;
              }
              void validateAndCommit(item, appliedQuery);
            }}
          >
            <CardImage item={item} decorative />
            <span className="search-result-copy">
              <strong>{item.name}</strong>
              <small>
                {kindLabels[item.kind]} · {itemSubtitle(item)}
              </small>
              <p>{item.original ?? item.skillSections?.[0]?.text}</p>
            </span>
            <ArrowUpRight className="search-result-arrow" size={18} aria-hidden="true" />
          </a>
        ))}
        {appliedQuery && results.length === 0 && (
          <div className="search-empty">没有匹配结果，换个关键词试试。</div>
        )}
      </div>

      <div className="search-footer">
        <span>搜索范围：{allItems.length} 条本地资料</span>
        <span>
          {meta.label} · {meta.currentPatch}
        </span>
      </div>
    </dialog>
  );
}
