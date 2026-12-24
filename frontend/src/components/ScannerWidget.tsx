import { Alert, Button } from 'antd';
import type { Html5Qrcode } from 'html5-qrcode';
import { useEffect, useRef, useState } from 'react';

interface ScannerSession {
  reader: Html5Qrcode;
  start: Promise<null>;
}

async function closeScanner(session: ScannerSession) {
  try {
    await session.start;
    await session.reader.stop();
  } finally {
    session.reader.clear();
  }
}

export function ScannerWidget({ onScan, disabled }: { onScan: (code: string) => void; disabled: boolean }) {
  const [status, setStatus] = useState<'idle' | 'starting' | 'active' | 'closing'>('idle');
  const [error, setError] = useState('');
  const session = useRef<ScannerSession>();
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (session.current) {
        void closeScanner(session.current).catch(() => undefined);
        session.current = undefined;
      }
    };
  }, []);

  async function stop() {
    if (!session.current) {
      return;
    }
    const active = session.current;
    session.current = undefined;
    setStatus('closing');
    try {
      await closeScanner(active);
    } finally {
      if (mounted.current) {
        setStatus('idle');
      }
    }
  }

  async function start() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Камера доступна на localhost или по HTTPS. Можно ввести код вручную.');
      return;
    }
    setStatus('starting');
    try {
      const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
      if (!mounted.current) {
        return;
      }
      const reader = new Html5Qrcode('event-ticket-scanner', { formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE], verbose: false });
      const start = reader.start({ facingMode: 'environment' }, { fps: 8 }, decoded => {
        if (session.current?.reader === reader && mounted.current) {
          void stop().catch(() => undefined);
          onScan(decoded);
        }
      }, () => undefined);
      session.current = { reader, start };
      await start;
      if (session.current?.reader === reader) {
        setStatus('active');
      }
    } catch {
      const failed = session.current;
      session.current = undefined;
      if (failed) {
        void closeScanner(failed).catch(() => undefined);
      }
      if (mounted.current) {
        setStatus('idle');
        setError('Камера недоступна. Проверьте разрешение браузера или введите код вручную.');
      }
    }
  }

  return (
    <div className="scanner">
      {status === 'active' ? (
        <Button onClick={() => void stop().catch(() => setError('Не удалось завершить работу камеры.'))}>Закрыть камеру</Button>
      ) : (
        <Button disabled={disabled} loading={status !== 'idle'} onClick={() => void start()}>Сканировать камерой</Button>
      )}
      {error && <Alert showIcon type="warning" message={error} />}
      <div id="event-ticket-scanner" className="scanner-preview" />
    </div>
  );
}
