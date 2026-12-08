import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ToolNav } from './ToolNav';
import { ChatRail } from './ChatRail';
import { allTools } from './pluginRegistry';
import { Settings } from '../shared/Settings';
import { useDetailLayer } from '../shared/useDetailLayer';

const HEALTH_URL = 'http://127.0.0.1:8000/api/health';

type HealthState = 'checking' | 'ok' | 'down';

const HEALTH_TEXT: Record<HealthState, { label: string; detail: string }> = {
  checking: { label: '检测中', detail: '127.0.0.1:8000' },
  ok: { label: '本地后端已连接', detail: '127.0.0.1:8000' },
  down: { label: '本地后端未连接', detail: '各面板会显示为空或错误状态' },
};

/** Local clock greeting; it is not live data, only the machine's current time. */
function greetingFor(hour: number): string {
  if (hour < 7) return '夜深了，注意休息';
  if (hour < 12) return '早上好，今天也是充实的一天';
  if (hour < 14) return '中午好，别忘记吃午饭';
  if (hour < 18) return '下午好，来杯咖啡吧';
  return '晚上好，今天辛苦了';
}

export const Workbench: React.FC = () => {
  const tools = allTools();
  const [activeTool, setActiveTool] = useState(tools[0]?.name ?? '');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [health, setHealth] = useState<HealthState>('checking');
  const [greeting] = useState(() => greetingFor(new Date().getHours()));

  const stageRef = useRef<HTMLDivElement | null>(null);
  const scrollByTool = useRef<Record<string, number>>({});
  const settingsLayer = useDetailLayer(settingsOpen, () => setSettingsOpen(false));

  const checkHealth = useCallback(async () => {
    setHealth('checking');
    try {
      const res = await fetch(HEALTH_URL);
      setHealth(res.ok ? 'ok' : 'down');
    } catch {
      setHealth('down');
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  // Restore the previous scroll position when switching tools, so the workspace
  // keeps spatial continuity instead of always jumping to the top.
  useEffect(() => {
    const el = stageRef.current;
    if (el) el.scrollTop = scrollByTool.current[activeTool] ?? 0;
  }, [activeTool]);

  const rememberScroll = () => {
    const el = stageRef.current;
    if (el) scrollByTool.current[activeTool] = el.scrollTop;
  };

  const tool = tools.find((t) => t.name === activeTool);
  const ActivePanel = tool?.component;
  const healthText = HEALTH_TEXT[health];

  return (
    <div className="d3-app" data-tool={tool?.name}>
      <a className="d3-skip-link" href="#main">跳到主要内容</a>

      <aside className="d3-rail" aria-label="工作台导航">
        <span className="d3-rail__mark" aria-hidden="true">研</span>
        <span className="d3-rail__label">研墨 · RESEARCHINK</span>
        <ToolNav tools={tools} active={activeTool} onSelect={setActiveTool} variant="rail" />
        <span className="d3-rail__status" role="img" aria-label="本地运行" title="本地运行" />
      </aside>

      <div className="d3-frame ink-frame">
        <header className="d3-topbar">
          <a className="d3-topbar__brand" href="#main">
            研墨 <span>RESEARCHINK · LOCAL WORKBENCH</span>
          </a>

          <ToolNav tools={tools} active={activeTool} onSelect={setActiveTool} variant="bar" />

          <span className="d3-topbar__spacer" />

          <span className="d3-topbar__meta">{greeting}</span>
          <button
            type="button"
            className="d3-btn d3-btn--ghost d3-btn--sm"
            onClick={checkHealth}
            title={`重新检测本地后端 · ${healthText.detail}`}
          >
            <span className={`d3-status d3-status--${health === 'ok' ? 'success' : health === 'down' ? 'danger' : 'warning'}`}>{healthText.label}</span>
          </button>
          <button
            type="button"
            className="d3-btn d3-btn--ghost d3-btn--sm"
            aria-controls="ink-chat"
            aria-expanded={chatOpen}
            onClick={() => setChatOpen((value) => !value)}
          >
            对话
          </button>
          <button
            type="button"
            className="d3-btn d3-btn--ghost d3-btn--sm"
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen(true)}
          >
            设置
          </button>
          <button
            type="button"
            className="d3-btn d3-btn--ghost d3-btn--sm d3-btn--icon"
            data-theme-toggle
            data-theme-label="切换主题"
            aria-label="切换主题"
            title="切换纸面 / 终端"
          >
            ◐
          </button>
        </header>

        <main className="ink-stage" id="main" ref={stageRef} onScroll={rememberScroll}>
          <div className="d3-page">
            {tool && (
              <section className="ink-hero" aria-labelledby="tool-title">
                <div>
                  <p className="ink-kicker">{tool.kicker}</p>
                  <h1 className="ink-h1" id="tool-title">{tool.displayName}</h1>
                  <p className="ink-hero__desc">{tool.tagline}</p>
                </div>
                <div className="ink-hero__side">
                  {tool.facts.map((fact, index) => (
                    <p className="ink-fact" key={fact.label}>
                      <span className="ink-fact__index" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>
                        <b>{fact.label}</b>
                        <span>{fact.detail}</span>
                      </span>
                    </p>
                  ))}
                </div>
              </section>
            )}

            <div className="ink-body">
              {ActivePanel ? (
                <ActivePanel />
              ) : (
                <div className="ink-empty">
                  <p className="ink-empty__mark" aria-hidden="true">—</p>
                  <p className="ink-h3">工具未注册</p>
                  <p className="ink-note">该工具没有在 pluginRegistry 中注册，界面无法显示。</p>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {chatOpen && (
        <div
          className="ink-chat-scrim"
          aria-hidden="true"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setChatOpen(false);
          }}
        />
      )}
      <ChatRail open={chatOpen} onClose={() => setChatOpen(false)} />

      {settingsOpen && (
        <div
          className="ink-scrim"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSettingsOpen(false);
          }}
        >
          <div
            className="ink-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            tabIndex={-1}
            ref={settingsLayer}
          >
            <Settings onClose={() => setSettingsOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
};
