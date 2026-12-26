/**
 * Example typed React + TypeScript login form using <craftcha-widget>.
 */
import { useEffect, useRef, useState } from 'react';
import '@craftcha/widget';
import '@craftcha/widget/jsx';
import type { CraftchaWidgetElement } from '@craftcha/widget';

export function LoginForm({ endpoint = '/api/craftcha' }: { endpoint?: string }) {
  const widgetRef = useRef<CraftchaWidgetElement | null>(null);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = widgetRef.current;
    if (!el) return;

    const onVerified = () => {
      setVerified(true);
      setError(null);
    };
    const onError = (ev: Event) => {
      const detail = (ev as CustomEvent<{ message?: string; error?: string }>).detail;
      setVerified(false);
      setError(detail?.message ?? detail?.error ?? 'Verification failed');
    };

    el.addEventListener('craftcha:verified', onVerified);
    el.addEventListener('craftcha:error', onError);
    return () => {
      el.removeEventListener('craftcha:verified', onVerified);
      el.removeEventListener('craftcha:error', onError);
    };
  }, []);

  return (
    <form method="POST" action="/api/login">
      <input name="email" type="email" required placeholder="you@example.com" />
      <craftcha-widget
        ref={widgetRef}
        endpoint={endpoint}
        theme="auto"
        locale="en"
      />
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={!verified}>
        Continue
      </button>
    </form>
  );
}
