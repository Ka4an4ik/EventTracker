import { Tag } from 'antd';
import type { ReactNode } from 'react';
import type { EventRecord } from '../models/eventTracker';

const day = new Intl.DateTimeFormat('ru-RU', { day: 'numeric' });
const month = new Intl.DateTimeFormat('ru-RU', { month: 'short' });
const moment = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

export function eventTime(value: string) {
  return moment.format(new Date(value));
}

interface EventCardProps {
  event: EventRecord;
  action: ReactNode;
  showPublication?: boolean;
}

export function EventCard({ event, action, showPublication }: EventCardProps) {
  const start = new Date(event.startsAt);
  return (
    <article className="event-card">
      <div className="event-card-top">
        <div className="calendar-date" aria-hidden="true">
          <strong>{day.format(start)}</strong>
          <span>{month.format(start).replace('.', '')}</span>
        </div>
        {showPublication && <Tag color={event.published ? 'green' : 'default'}>{event.published ? 'Опубликовано' : 'Черновик'}</Tag>}
      </div>
      <h2>{event.title}</h2>
      <p className="event-description">{event.description}</p>
      <dl className="event-info">
        <div><dt>Когда</dt><dd>{eventTime(event.startsAt)}</dd></div>
        <div><dt>Где</dt><dd>{event.venue}</dd></div>
      </dl>
      <footer>{action}</footer>
    </article>
  );
}
