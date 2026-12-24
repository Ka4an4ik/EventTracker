import { Alert, Button, Empty, Spin } from 'antd';
import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EventCard } from '../components/EventCard';
import { useData } from '../hooks/useData';
import type { User } from '../models/eventTracker';
import { errorMessage, eventApi, ticketApi } from '../services/api';

export function EventsPage({ user }: { user: User | null }) {
  const navigate = useNavigate();
  const [pendingId, setPendingId] = useState<number>();
  const [registrationError, setRegistrationError] = useState('');
  const visitor = user?.role === 'VISITOR';
  const load = useCallback(async (signal: AbortSignal) => {
    const [events, tickets] = await Promise.all([
      eventApi.list(signal),
      visitor ? ticketApi.list(signal) : Promise.resolve([]),
    ]);
    return { events, tickets };
  }, [visitor]);
  const { data, error, loading, reload } = useData(load);

  async function register(eventId: number) {
    setPendingId(eventId);
    setRegistrationError('');
    try {
      const ticket = await ticketApi.register(eventId);
      navigate(`/tickets/${ticket.id}`);
    } catch (reason) {
      setRegistrationError(errorMessage(reason, 'Не удалось зарегистрироваться. Попробуйте ещё раз.'));
      reload();
    } finally {
      setPendingId(undefined);
    }
  }

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Мероприятия</h1>
          <p>Выберите событие, чтобы зарегистрироваться и получить билет.</p>
        </div>
      </header>
      {registrationError && <Alert type="error" showIcon message={registrationError} />}
      {loading && <div className="loading-panel"><Spin /></div>}
      {error != null && <Alert type="error" showIcon message="Не удалось загрузить мероприятия" action={<Button onClick={reload}>Повторить</Button>} />}
      {data && (data.events.length ? (
        <div className="event-grid">
          {data.events.map(event => {
            const ticket = data.tickets.find(item => item.event.id === event.id);
            return (
              <EventCard
                key={event.id}
                event={event}
                action={ticket ? (
                  <Link className="ant-btn ant-btn-default" to={`/tickets/${ticket.id}`}>Открыть билет</Link>
                ) : visitor ? (
                  <Button type="primary" loading={pendingId === event.id} disabled={pendingId !== undefined && pendingId !== event.id} onClick={() => void register(event.id)}>
                    Зарегистрироваться
                  </Button>
                ) : (
                  <Link className="ant-btn ant-btn-default" to="/login">Войти для регистрации</Link>
                )}
              />
            );
          })}
        </div>
      ) : <div className="surface empty-panel"><Empty description="Пока нет доступных мероприятий" /></div>)}
    </>
  );
}
