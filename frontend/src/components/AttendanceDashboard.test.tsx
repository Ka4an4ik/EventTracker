import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import type { Attendee } from '../models/eventTracker';
import { AttendanceDashboard } from './AttendanceDashboard';

function attendee(id: number, checkedInAt: string | null): Attendee {
  return {
    id,
    fullName: `Посетитель ${id}`,
    email: `visitor-${id}@example.test`,
    registeredAt: '2026-12-19T13:00:00Z',
    checkedInAt,
  };
}

test('отображает нулевую посещаемость без регистраций', () => {
  const view = renderToStaticMarkup(<AttendanceDashboard attendees={[]} />);
  expect(view).toContain('<dt>Зарегистрировались</dt><dd>0</dd>');
  expect(view).toContain('<dt>Пришли</dt><dd>0</dd>');
  expect(view).toContain('<dt>Посещаемость</dt><dd>0 %</dd>');
});

test('вычисляет процент присутствующих и округляет до целого', () => {
  const view = renderToStaticMarkup(
    <AttendanceDashboard attendees={[attendee(1, '2026-12-19T13:55:00Z'), attendee(2, null), attendee(3, null)]} />,
  );
  expect(view).toContain('<dt>Зарегистрировались</dt><dd>3</dd>');
  expect(view).toContain('<dt>Пришли</dt><dd>1</dd>');
  expect(view).toContain('<dt>Посещаемость</dt><dd>33 %</dd>');
});
