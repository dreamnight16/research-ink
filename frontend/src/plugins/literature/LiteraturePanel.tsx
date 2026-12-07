import React, { useState, useEffect, useRef, useCallback } from 'react';
import { get_api_token } from '../../core/api';

interface Paper {
  id?: string;
  arxiv_id?: string;
  title: string;
  authors: string;
  summary: string;
  published: string;
  link: string;
  venue?: string | { name?: string };
  citations?: number;
  year?: string;
  doi?: string;
}

interface Gap {
  direction: string;
  confidence: string;
  reason: string;
}

interface Graph {
  nodes: { id: string; name: string; symbolSize: number }[];
  edges: { source: string; target: string; weight: number; shared_keywords: string[] }[];
  total_nodes: number;
  total_edges: number;
}

const API = 'http://127.0.0.1:8000';
const paperKey = (p: Paper): string => p.id || p.arxiv_id || p.title;
const paperLink = (p: Paper): string =>
  p.link || (p.doi ? 'https://doi.org/' + p.doi : '#');
const venueName = (p: Paper): string => {
  if (!p.venue) return '';
  if (typeof p.venue === 'string') return p.venue;
  return p.venue.name || '';
};

/** 相对时间按本机当前时间计算，来源是论文自身的发表日期 */
const timeAgo = (dateStr: string): string => {
  if (!dateStr) return '';
  const pub = new Date(dateStr);
  if (Number.isNaN(pub.getTime())) return '';
  const days = Math.floor((Date.now() - pub.getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 0) return '今天';
  if (days === 1) return '昨天';
  if (days < 7) return days + ' 天前';
  if (days < 30) return Math.floor(days / 7) + ' 周前';
  return pub.toLocaleDateString('zh-CN');
};

const confidenceLabel: Record<string, string> = {
  high: '高置信度',
  medium: '中等置信度',
  low: '低置信度',
};

async function requestJson(url: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const token = await get_api_token();
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = typeof data.detail === 'string' ? data.detail : 'HTTP ' + res.status;
    throw new Error(detail);
  }
  return data as Record<string, unknown>;
}

const postJson = (path: string, body?: unknown): Promise<Record<string, unknown>> =>
  requestJson(API + path, {
    method: 'POST',
    ...(body === undefined
      ? {}
      : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });

export const LiteraturePanel: React.FC = () => {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [newInterest, setNewInterest] = useState('');
  const [loading, setLoading] = useState(false);
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [gaps, setGaps] = useState<Gap[]>([]);
  const [showGaps, setShowGaps] = useState(false);
  const [graph, setGraph] = useState<Graph | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  /** 动作失败时明确说明原因，界面不静默失败 */
  const [actionError, setActionError] = useState<string | null>(null);

  const selectedPaper = papers.find((p) => paperKey(p) === selectedKey) ?? null;

  // Keep a stable reading target when the feed refreshes: keep the same paper,
  // otherwise fall back to the first item on wide screens. On narrow screens the
  // reader is a full-screen layer, so opening it without a tap would hide the list.
  useEffect(() => {
    if (papers.length === 0) {
      if (selectedKey !== null) setSelectedKey(null);
      return;
    }
    const wide = window.matchMedia('(min-width: 981px)').matches;
    if (wide && (!selectedKey || !papers.some((p) => paperKey(p) === selectedKey))) {
      setSelectedKey(paperKey(papers[0]));
    }
  }, [papers, selectedKey]);

  const readerBackRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (selectedKey && window.matchMedia('(max-width: 980px)').matches) {
      readerBackRef.current?.focus();
    }
  }, [selectedKey]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && window.matchMedia('(max-width: 980px)').matches) {
        setSelectedKey(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const data = await postJson('/api/literature/feed');
      setPapers(Array.isArray(data.papers) ? (data.papers as Paper[]) : []);
      if (Array.isArray(data.interests) && data.interests.length) {
        setInterests(data.interests as string[]);
      }
      setActionError(null);
    } catch (e: unknown) {
      // 后端不可达时给出明确说明，而不是显示成「没有论文」
      setPapers([]);
      setActionError(
        '无法读取本机后端 127.0.0.1:8000 的论文订阅。下面的空列表是读取失败，不是没有论文。' +
          (e instanceof Error ? '（' + e.message + '）' : ''),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadInterests = async () => {
    try {
      const data = await requestJson(API + '/api/literature/interests');
      if (Array.isArray(data.keywords) && data.keywords.length) {
        setInterests(data.keywords as string[]);
      }
    } catch {
      // 关键词读取失败由论文列表的失败态覆盖，不重复提示。
    }
  };

  useEffect(() => {
    loadInterests();
    loadFeed();
  }, [loadFeed]);

  const findGaps = async () => {
    if (papers.length === 0) return;
    try {
      const data = await postJson('/api/evaluator/gap-analysis', { papers: papers.slice(0, 10) });
      setGaps(Array.isArray(data.gaps) ? (data.gaps as Gap[]) : []);
      setShowGaps(true);
      setActionError(null);
    } catch (e: unknown) {
      setActionError('研究空白分析失败：' + (e instanceof Error ? e.message : '未知错误'));
    }
  };

  const buildGraph = async () => {
    if (papers.length < 2) return;
    try {
      const data = await postJson('/api/literature/citation-graph', { papers: papers.slice(0, 20) });
      setGraph(data as unknown as Graph);
      setActionError(null);
    } catch (e: unknown) {
      setActionError('引用关系分析失败：' + (e instanceof Error ? e.message : '未知错误'));
    }
  };

  const saveInterests = async (updated: string[]) => {
    const previous = interests;
    setInterests(updated);
    try {
      await requestJson(API + '/api/literature/interests', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keywords: updated }),
      });
      setActionError(null);
    } catch (e: unknown) {
      setInterests(previous);
      setActionError('关键词没有写入后端：' + (e instanceof Error ? e.message : '未知错误'));
    }
  };

  const addInterest = () => {
    const kw = newInterest.trim();
    if (!kw || interests.includes(kw)) return;
    saveInterests([...interests, kw]);
    setNewInterest('');
  };

  const removeInterest = (kw: string) => {
    saveInterests(interests.filter((k) => k !== kw));
  };

  const doSearch = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const data = await postJson('/api/literature/fetch', {
        query: searchQuery,
        max_results: 10,
      });
      setPapers(Array.isArray(data.papers) ? (data.papers as Paper[]) : []);
      setActionError(null);
    } catch (e: unknown) {
      setActionError('搜索失败：' + (e instanceof Error ? e.message : '未知错误'));
    } finally {
      setLoading(false);
    }
  };

  const summarizePaper = async (paper: Paper) => {
    if (summaries[paperKey(paper)]) return;
    try {
      const data = await postJson('/api/literature/summarize', paper);
      setSummaries((prev) => ({ ...prev, [paperKey(paper)]: String(data.summary ?? '') }));
      setActionError(null);
    } catch (e: unknown) {
      setActionError('摘要失败：' + (e instanceof Error ? e.message : '未知错误'));
    }
  };

  const isNew = (paper: Paper): boolean =>
    !!paper.published &&
    new Date(paper.published).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000;

  return (
    <div className="ink-stack" style={{ gap: 26 }}>
      <section className="ink-section" aria-labelledby="literature-fields">
        <div className="ink-section__head">
          <div>
            <p className="ink-kicker">Fields</p>
            <h2 className="ink-h2 ink-section__title" id="literature-fields">
              研究方向
            </h2>
          </div>
          <p className="ink-note ink-note--sm">关键词决定订阅抓取范围。点标签移除，回车添加。</p>
        </div>

        <div className="ink-row" style={{ marginBottom: 12 }}>
          {interests.length === 0 && <span className="ink-note">还没有关键词，先添加一个再刷新订阅。</span>}
          {interests.map((kw) => (
            <button
              key={kw}
              type="button"
              className="ink-tag ink-tag--field"
              onClick={() => removeInterest(kw)}
              aria-label={'移除关键词 ' + kw}
            >
              {kw}
              <span className="ink-tag__x" aria-hidden="true">
                ×
              </span>
            </button>
          ))}
        </div>

        <div className="ink-row">
          <label className="ink-field" style={{ flex: '1 1 240px', maxWidth: 360 }}>
            <span className="ink-label">新增关键词</span>
            <input
              className="ink-input"
              value={newInterest}
              onChange={(e) => setNewInterest(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addInterest()}
              placeholder="例如：sparse attention"
            />
          </label>
          <button
            type="button"
            className="ink-btn"
            onClick={addInterest}
            disabled={!newInterest.trim()}
            style={{ alignSelf: 'flex-end' }}
          >
            添加
          </button>
        </div>
      </section>

      <section className="ink-section" aria-labelledby="literature-library">
        <div className="ink-section__head">
          <div>
            <p className="ink-kicker">Library</p>
            <h2 className="ink-h2 ink-section__title" id="literature-library">
              论文库
            </h2>
          </div>
          <p className="ink-note ink-note--sm" aria-live="polite">
            {loading
              ? '正在读取订阅…'
              : papers.length > 0
                ? papers.length + ' 篇 · 选自本机后端'
                : '尚无论文'}
          </p>
        </div>

        <div className="ink-actionbar">
          <button
            type="button"
            className="ink-btn ink-btn--primary"
            onClick={loadFeed}
            disabled={loading}
          >
            {loading ? '抓取中…' : '刷新订阅'}
          </button>
          <button
            type="button"
            className="ink-btn"
            aria-expanded={showSearch}
            onClick={() => setShowSearch(!showSearch)}
          >
            {showSearch ? '收起搜索' : '按关键词搜索'}
          </button>
          <button type="button" className="ink-btn" onClick={findGaps} disabled={papers.length === 0}>
            找研究空白
          </button>
          <button type="button" className="ink-btn" onClick={buildGraph} disabled={papers.length < 2}>
            看引用关系
          </button>
        </div>

        {showSearch && (
          <div className="ink-row" style={{ marginTop: 12 }}>
            <label className="ink-field" style={{ flex: '1 1 260px' }}>
              <span className="ink-label">搜索 ArXiv</span>
              <input
                className="ink-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && doSearch()}
                placeholder="输入关键词后回车"
              />
            </label>
            <button
              type="button"
              className="ink-btn"
              onClick={doSearch}
              disabled={!searchQuery.trim()}
              style={{ alignSelf: 'flex-end' }}
            >
              搜索
            </button>
          </div>
        )}

        {actionError && (
          <div className="ink-notice" data-tone="danger" role="alert">
            <p className="ink-notice__title">这一步没有完成</p>
            <p>{actionError}</p>
          </div>
        )}

        {loading && papers.length === 0 ? (
          <div className="ink-loading" aria-busy="true" aria-live="polite">
            <p className="ink-note ink-note--sm">正在从本机后端读取论文订阅，暂不显示占位论文。</p>
            <span className="ink-skeleton" />
            <span className="ink-skeleton" />
            <span className="ink-skeleton" />
          </div>
        ) : papers.length === 0 ? (
          <div className="ink-empty">
            <p className="ink-empty__mark" aria-hidden="true">
              —
            </p>
            <p className="ink-h3">{actionError ? '读取论文失败' : '还没有论文'}</p>
            <p className="ink-note">
              {actionError
                ? '上面的提示说明了失败原因；恢复后端连接后点「刷新订阅」重试。'
                : '先添加研究关键词，再点「刷新订阅」；也可以直接用「按关键词搜索」。'}
            </p>
          </div>
        ) : (
          <div className={'ink-library' + (selectedPaper ? ' ink-library--selected' : '')}>
            <div className="ink-library__list" role="list" aria-label="论文列表">
              {papers.map((paper, index) => {
                const active = paperKey(paper) === selectedKey;
                return (
                  <div key={paperKey(paper)} role="listitem">
                    <button
                      type="button"
                      className="ink-paperitem"
                      aria-current={active}
                      onClick={() => setSelectedKey(paperKey(paper))}
                    >
                      <span className="ink-paperitem__index" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>
                        <span className="ink-paperitem__title">{paper.title}</span>
                        <span className="ink-paperitem__meta">
                          {[paper.year, venueName(paper), paper.published ? timeAgo(paper.published) : '']
                            .filter(Boolean)
                            .join(' · ')}
                          {isNew(paper) ? ' · 近 7 天' : ''}
                        </span>
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            <article className="ink-library__reader" aria-labelledby="paper-reader-title">
              {selectedPaper ? (
                <>
                  <button
                    ref={readerBackRef}
                    type="button"
                    className="ink-btn ink-btn--ghost ink-btn--sm ink-reader__back"
                    onClick={() => setSelectedKey(null)}
                  >
                    ← 返回论文列表
                  </button>
                  <header className="ink-reader__head">
                    <p className="ink-kicker">Reading</p>
                    <h3 className="ink-reader__title" id="paper-reader-title">
                      <a href={paperLink(selectedPaper)} target="_blank" rel="noopener noreferrer">
                        {selectedPaper.title}
                      </a>
                    </h3>
                    <p className="ink-list__meta ink-reader__meta">
                      {selectedPaper.authors && (
                        <span>
                          {selectedPaper.authors.split(',').slice(0, 4).join(', ')}
                          {selectedPaper.authors.split(',').length > 4 ? ' 等' : ''}
                        </span>
                      )}
                      {selectedPaper.year && <span>{selectedPaper.year}</span>}
                      {venueName(selectedPaper) && <span>{venueName(selectedPaper)}</span>}
                      {selectedPaper.published && <span>{timeAgo(selectedPaper.published)}</span>}
                      {selectedPaper.citations !== undefined && selectedPaper.citations > 0 && (
                        <span>被引 {selectedPaper.citations}</span>
                      )}
                      {selectedPaper.doi && <span>DOI {selectedPaper.doi}</span>}
                    </p>
                  </header>

                  <p className="ink-reader__label">摘要</p>
                  <p className="ink-reader__summary">
                    {selectedPaper.summary || '后端没有返回这篇论文的摘要。'}
                  </p>

                  <div className="ink-reader__actions">
                    <a
                      className="ink-btn ink-btn--sm"
                      href={paperLink(selectedPaper)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      打开原文
                    </a>
                    <button
                      type="button"
                      className="ink-btn ink-btn--sm"
                      onClick={() => summarizePaper(selectedPaper)}
                      disabled={!!summaries[paperKey(selectedPaper)]}
                    >
                      {summaries[paperKey(selectedPaper)] ? '已有本地摘要' : '用本地模型摘要'}
                    </button>
                    {isNew(selectedPaper) && (
                      <span className="ink-flag" data-tone="info">
                        <span aria-hidden="true">◆</span>
                        <span>近 7 天</span>
                      </span>
                    )}
                  </div>

                  {summaries[paperKey(selectedPaper)] && (
                    <div className="ink-reader__local">
                      <p className="ink-kicker">Local summary</p>
                      <p>{summaries[paperKey(selectedPaper)]}</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="ink-empty">
                  <p className="ink-empty__mark" aria-hidden="true">
                    —
                  </p>
                  <p className="ink-h3">未选择论文</p>
                  <p className="ink-note">从左侧列表选一篇，或点「刷新订阅」读取论文。</p>
                </div>
              )}
            </article>
          </div>
        )}

        <p className="ink-data-note">
          列表内容来自本机后端返回的论文数据，界面不生成、不补全任何论文或时间。
        </p>
      </section>

      {showGaps && gaps.length > 0 && (
        <section className="ink-section" aria-labelledby="literature-gaps">
          <div className="ink-section__head">
            <div>
              <p className="ink-kicker">Gaps</p>
              <h2 className="ink-h2 ink-section__title" id="literature-gaps">
                研究空白 · {gaps.length} 条
              </h2>
            </div>
            <button type="button" className="ink-btn ink-btn--sm" onClick={() => setShowGaps(false)}>
              关闭
            </button>
          </div>
          <div className="ink-list">
            {gaps.map((g, i) => (
              <div className="ink-list__row" key={i}>
                <div className="ink-list__main">
                  <p className="ink-h3">{g.direction}</p>
                  {g.reason && (
                    <p className="ink-note" style={{ marginTop: 4 }}>
                      {g.reason}
                    </p>
                  )}
                </div>
                <span
                  className="ink-flag"
                  data-tone={
                    g.confidence === 'high' ? 'error' : g.confidence === 'low' ? 'neutral' : 'warn'
                  }
                >
                  <span>{confidenceLabel[g.confidence] ?? g.confidence}</span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {graph && (
        <section className="ink-section" aria-labelledby="literature-graph">
          <div className="ink-section__head">
            <div>
              <p className="ink-kicker">Graph</p>
              <h2 className="ink-h2 ink-section__title" id="literature-graph">
                引用关系
              </h2>
            </div>
            <div className="ink-row">
              <span className="ink-note ink-note--sm">
                {graph.total_nodes} 个节点 · {graph.total_edges} 条连接
              </span>
              <button type="button" className="ink-btn ink-btn--sm" onClick={() => setGraph(null)}>
                关闭
              </button>
            </div>
          </div>

          {graph.edges.length === 0 ? (
            <div className="ink-empty">
              <p className="ink-empty__mark" aria-hidden="true">
                —
              </p>
              <p className="ink-h3">这些论文之间没有共享关键词</p>
              <p className="ink-note">增加更多论文或调整关键词后再试。</p>
            </div>
          ) : (
            <div className="ink-list">
              {graph.edges.slice(0, 20).map((edge, i) => {
                const src = graph.nodes.find((n) => n.id === edge.source);
                const tgt = graph.nodes.find((n) => n.id === edge.target);
                return (
                  <div className="ink-graphrow" key={i}>
                    <span className="ink-list__main" style={{ textAlign: 'right' }}>
                      {src?.name || edge.source}
                    </span>
                    <span className="ink-tag ink-tag--field">{edge.weight} 个共享关键词</span>
                    <span className="ink-list__main">{tgt?.name || edge.target}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
