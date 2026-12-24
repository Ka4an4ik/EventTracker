import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import { EventCard } from './components/EventCard';

test('карточка организатора показывает статус публикации', () => {
  const markup = renderToStaticMarkup(
    <EventCard
      event={{
        id: 1,
        title: 'Встреча сообщества',
        startsAt: '2026-12-20T14:00:00Z',
        venue: 'Зал 2',
        description: 'Встреча участников',
        published: false,
      }}
      showPublication
      action={<button>Открыть мероприятие</button>}
    />,
  );
  expect(markup).toContain('Черновик');
  expect(markup).toContain('Встреча сообщества');
  expect(markup).toContain('Зал 2');
});
