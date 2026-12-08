import { useCallback, useEffect, useState, type PointerEvent } from 'react';
import {
  clearDesktopAddress,
  discoverDesktop,
  getSavedDesktopAddress,
  saveDesktopAddress,
} from './core/Discovery';

const BACKEND_PORT = 8000;

const apiBase = (ip: string) => `http://${ip}:${BACKEND_PORT}/api`;

type Phase = 'searching' | 'offline' | 'ready';

/**
 * 研墨移动端伴生应用 —— 局域网内配对桌面端并显示连接状态。
 *
 * 界面遵循 DNDL 3.0：单列构图，状态以「形状 + 文字」表达，不只靠颜色。
 */
export const MobileApp: React.FC = () => {
  const [phase, setPhase] = useState<Phase>('searching');
  const [progress, setProgress] = useState<{ checked: number; total: number } | null>(null);
  const [connectedIp, setConnectedIp] = useState('');
  const [manualIp, setManualIp] = useState('');
  const [pairCode, setPairCode] = useState('');
  const [pairError, setPairError] = useState('');
  const [busy, setBusy] = useState(false);

  function pressButton(event: PointerEvent<HTMLButtonElement>) {
    window.DNDL?.motion.press(event.currentTarget);
  }

  const verify = useCallback(async (ip: string, token: string): Promise<boolean> => {
    try {
      const resp = await fetch(`${apiBase(ip)}/health`, {
        headers: token
          ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
          : { 'Content-Type': 'application/json' },
      });
      return resp.ok;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      // 1. 先试已保存的配对
      const saved = getSavedDesktopAddress();
      if (saved && (await verify(saved.ip, saved.token))) {
        if (!cancelled) {
          setConnectedIp(saved.ip);
          setPhase('ready');
        }
        return;
      }

      // 2. 局域网发现（原实现只显示"正在搜索"却从未真正搜索）
      const found = await discoverDesktop((checked, total) => {
        if (!cancelled) setProgress({ checked, total });
      });

      if (cancelled) return;
      setProgress(null);

      if (found && (await verify(found.ip, ''))) {
        saveDesktopAddress(found.ip, '');
        setConnectedIp(found.ip);
        setPhase('ready');
      } else {
        setPhase('offline');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [verify]);

  async function handlePair() {
    setPairError('');
    setBusy(true);
    try {
      const resp = await fetch(`${apiBase(manualIp)}/auth/pair`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: pairCode }),
      });
      if (!resp.ok) throw new Error('配对码无效或已过期');
      const data = (await resp.json()) as { token?: string };
      const token = data.token ?? '';
      saveDesktopAddress(manualIp, token);
      setConnectedIp(manualIp);
      setPhase('ready');
    } catch (e) {
      const message =
        e instanceof TypeError ? '无法连接桌面端，请检查 IP 与局域网' : (e as Error).message;
      setPairError(message);
    } finally {
      setBusy(false);
    }
  }

  function handleDisconnect() {
    clearDesktopAddress();
    setConnectedIp('');
    setPairCode('');
    setPhase('offline');
  }

  const statusText =
    phase === 'searching'
      ? progress
        ? `正在搜索桌面后端 ${progress.checked}/${progress.total}`
        : '正在搜索桌面后端…'
      : phase === 'ready'
        ? '已连接'
        : '尚未连接';

  const phaseTone =
    phase === 'ready'
      ? 'd3-status--success'
      : phase === 'searching'
        ? 'd3-status--warning'
        : 'd3-status--danger';

  return (
    <div className="m-shell">
      <a className="d3-skip-link" href="#main">
        跳到主要内容
      </a>

      <header className="m-top">
        <span className="m-top__brand">
          研墨 <span>YANMO · MOBILE / 02</span>
        </span>
        <span className={'d3-status ' + phaseTone + ' m-top__status'} role="status" aria-live="polite">
          {statusText}
        </span>
        <button
          type="button"
          className="d3-btn d3-btn--ghost d3-btn--sm d3-btn--icon"
          data-theme-toggle
          aria-label="切换主题"
          title="切换纸面 / 终端"
        >
          ◐
        </button>
      </header>

      <main className="m-main" id="main" tabIndex={-1}>
        <section className="m-hero" aria-labelledby="m-title">
          <p className="d3-kicker">YANMO · MOBILE / 02</p>
          <h1 className="m-title" id="m-title">
            研墨
          </h1>
          <p className="m-lede">手机与桌面端在同一局域网内配对连接。</p>
          <dl className="m-facts">
            <div>
              <dt className="d3-mono">LINK</dt>
              <dd>LAN / {BACKEND_PORT}</dd>
            </div>
            <div>
              <dt className="d3-mono">MODE</dt>
              <dd>REMOTE</dd>
            </div>
          </dl>
        </section>

        <section className="d3-panel m-panel" aria-labelledby="pair-title">
          <div className="d3-panel__head">
            <div>
              <p className="d3-kicker">PAIRING / 01</p>
              <h2 className="d3-panel__title" id="pair-title">
                {phase === 'ready' ? '已连接桌面端' : '连接桌面端'}
              </h2>
            </div>
          </div>

          <div className="d3-panel__body">
            {phase === 'ready' ? (
              <>
                <section className="m-connected" aria-labelledby="connected-title">
                  <p className="d3-kicker">CONNECTED / 已连接桌面端</p>
                  <p className="m-addr" id="connected-title">
                    {connectedIp}:{BACKEND_PORT}
                  </p>
                </section>
                <dl className="m-list">
                  <div>
                    <dt>连接方式</dt>
                    <dd>局域网直连</dd>
                  </div>
                  <div>
                    <dt>端口</dt>
                    <dd className="d3-mono">{BACKEND_PORT}</dd>
                  </div>
                  <div>
                    <dt>凭据</dt>
                    <dd>保存在本机 WebView</dd>
                  </div>
                </dl>
                <button
                  type="button"
                  className="d3-btn d3-btn--outline d3-btn--block"
                  onClick={handleDisconnect}
                  onPointerDown={pressButton}
                >
                  断开并重新配对
                </button>
              </>
            ) : (
              <div className="m-pair">
                <p className="m-hint">
                  在桌面端「设置 → 移动端配对」生成 6 位配对码。手机与电脑需处于同一局域网；
                  自动发现失败时，手动填写桌面端 IP。
                </p>

                <label className="d3-field" htmlFor="ip">
                  <span className="d3-label">桌面端 IP</span>
                  <input
                    id="ip"
                    className="d3-input"
                    inputMode="decimal"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder="192.168.1.5"
                    value={manualIp}
                    onChange={(e) => setManualIp(e.target.value)}
                  />
                </label>

                <label className="d3-field" htmlFor="code">
                  <span className="d3-label">6 位配对码</span>
                  <input
                    id="code"
                    className="d3-input m-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="000000"
                    value={pairCode}
                    onChange={(e) => setPairCode(e.target.value.replace(/[^0-9]/g, ''))}
                  />
                </label>

                {pairError && (
                  <p className="m-pair__error" role="alert">
                    {pairError}
                  </p>
                )}

                <button
                  type="button"
                  className="d3-btn d3-btn--primary d3-btn--block"
                  onClick={handlePair}
                  onPointerDown={pressButton}
                  disabled={busy || !manualIp || pairCode.length !== 6}
                >
                  {busy ? '正在连接…' : '连接'}
                </button>
              </div>
            )}
          </div>

          <div className="d3-panel__foot">
            <span className="d3-mono">LOCAL NETWORK ONLY</span>
            <span>凭据保存在本机 WebView</span>
          </div>
        </section>

        <p className="m-foot">YTTERBIA · 本地优先 · 不向第三方发送配对信息</p>
      </main>
    </div>
  );
};
