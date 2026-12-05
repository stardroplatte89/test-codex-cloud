import { useEffect, useRef, useState } from 'react';
import { mountCamp } from './camp';

type Connection = 'checking' | 'online' | 'offline';

const connectionLabels: Record<Connection, string> = {
  checking: '서버 연결 확인 중',
  online: '서버 연결됨',
  offline: '서버 연결을 확인할 수 없음',
};

export function App() {
  const stage = useRef<HTMLDivElement>(null);
  const [connection, setConnection] = useState<Connection>('checking');

  useEffect(() => {
    const parent = stage.current;
    if (!parent) return;
    const game = mountCamp(parent);
    return () => game.destroy(true);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function checkHealth() {
      try {
        const response = await fetch('/api/health', { signal: controller.signal });
        const health: { status?: string } = response.ok ? await response.json() : {};
        if (!controller.signal.aborted) {
          setConnection(health?.status === 'ok' ? 'online' : 'offline');
        }
      } catch {
        if (!controller.signal.aborted) setConnection('offline');
      }
    }

    void checkHealth();
    return () => controller.abort();
  }, []);

  return (
    <main className="shell">
      <header>
        <h1>공동체 생존</h1>
        <p className="connection" data-connection={connection} role="status">
          {connectionLabels[connection]}
        </p>
      </header>
      <section className="world" aria-label="설원 기지">
        <div
          className="stage"
          ref={stage}
          role="img"
          aria-label="밤하늘 아래 모닥불이 켜진 설원 기지"
        />
      </section>
      <p className="orientation">기기를 가로로 돌려 게임 화면을 보세요.</p>
    </main>
  );
}
