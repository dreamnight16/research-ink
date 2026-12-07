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
 * 界面遵循 DNDL 2.0：消费 --sys-* 角色、--type-* 字体与 --motion-* 运动 token，
 * 状态以「形状 + 文字」表达而非仅靠颜色；移动端保持独立的单列构图。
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
      setPairError((e as Error).message);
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

  return (
    <div className="screen">
      <a className="skip" href="#mobile-main">
        跳到主要内容
      </a>

      <header className="brand-field">
        <div className="brand-head">
          <span className="d-mark" aria-hidden="true">
            <i />
          </span>
          <p className="kicker">YANMO · MOBILE</p>
          <span className="brand-index" aria-hidden="true">
            02
          </span>
        </div>
        <h1>研墨</h1>
        <p className="brand-sub">手机与桌面端在同一局域网内配对连接。</p>
        <dl className="brand-meta">
          <div>
            <dt>LINK</dt>
            <dd>LAN / {BACKEND_PORT}</dd>
          </div>
          <div>
            <dt>MODE</dt>
            <dd>REMOTE</dd>
          </div>
        </dl>
      </header>

      <main className="panel" id="mobile-main" tabIndex={-1}>
        <div className="panel-head">
          <div>
            <p className="eyebrow">PAIRING / 01</p>
            <h2>{phase === 'ready' ? '已连接桌面端' : '连接桌面端'}</h2>
          </div>
          <p className={`status status--${phase}`} role="status" aria-live="polite">
            {statusText}
          </p>
        </div>

        {phase === 'ready' ? (
          <>
            <section className="connected-block" aria-labelledby="connected-title">
              <p className="label">CONNECTED / 已连接桌面端</p>
              <p className="addr" id="connected-title">
                {connectedIp}:{BACKEND_PORT}
              </p>
            </section>
            <ul className="facts">
              <li>
                <span className="k">连接方式</span>
                <span>局域网直连</span>
              </li>
              <li>
                <span className="k">端口</span>
                <span>{BACKEND_PORT}</span>
              </li>
              <li>
                <span className="k">凭据</span>
                <span>保存在本机 WebView</span>
              </li>
            </ul>
            <button
              type="button"
              className="btn btn--quiet"
              onClick={handleDisconnect}
              onPointerDown={pressButton}
            >
              断开并重新配对
            </button>
          </>
        ) : (
          <section className="pair-card" aria-labelledby="pair-title">
            <div className="card-head">
              <span className="card-index" aria-hidden="true">
                01
              </span>
              <div>
                <h3 id="pair-title">桌面端配对</h3>
                <p>在桌面端「设置 → 移动端配对」生成 6 位配对码。</p>
              </div>
            </div>

            <p className="hint">
              手机与电脑需处于同一局域网。自动发现失败时，手动填写桌面端 IP。
            </p>

            <div className="field">
              <label htmlFor="ip">桌面端 IP</label>
              <input
                id="ip"
                inputMode="decimal"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="192.168.1.5"
                value={manualIp}
                onChange={(e) => setManualIp(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor="code">6 位配对码</label>
              <input
                id="code"
                className="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                value={pairCode}
                onChange={(e) => setPairCode(e.target.value.replace(/\D/g, ''))}
              />
            </div>

            {pairError && (
              <p className="error" role="alert">
                {pairError}
              </p>
            )}

            <button
              type="button"
              className="btn"
              onClick={handlePair}
              onPointerDown={pressButton}
              disabled={busy || !manualIp || pairCode.length !== 6}
            >
              {busy ? '正在连接…' : '连接'}
            </button>
          </section>
        )}

        <p className="foot">LOCAL NETWORK ONLY · 凭据保存在本机 WebView</p>
      </main>
    </div>
  );
};
