import { Button, Tag } from 'antd';
import { QRCodeCanvas } from 'qrcode.react';
import { useRef, useState } from 'react';
import type { Ticket } from '../models/eventTracker';

export function TicketQRCode({ ticket }: { ticket: Ticket }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [copyLabel, setCopyLabel] = useState('Скопировать код');

  function download() {
    if (canvas.current) {
      const link = document.createElement('a');
      link.href = canvas.current.toDataURL('image/png');
      link.download = `eventtracker-ticket-${ticket.id}.png`;
      link.click();
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(ticket.ticketCode);
      setCopyLabel('Код скопирован');
    } catch {
      setCopyLabel('Выделите код вручную');
    }
  }

  return (
    <div className="ticket-qr">
      <Tag color={ticket.checkedInAt ? 'green' : 'blue'}>{ticket.checkedInAt ? 'Посещение отмечено' : 'Билет действителен'}</Tag>
      <div className="qr-frame">
        <QRCodeCanvas ref={canvas} value={ticket.ticketCode} size={208} marginSize={4} title="QR-код билета" />
      </div>
      <p>Покажите QR-код организатору на входе.</p>
      <code className="ticket-code">{ticket.ticketCode}</code>
      <div className="button-row">
        <Button type="primary" onClick={download}>Скачать QR</Button>
        <Button onClick={() => void copy()}>{copyLabel}</Button>
      </div>
    </div>
  );
}
