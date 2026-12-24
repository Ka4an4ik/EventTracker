import { Alert, Button, Empty, Spin } from 'antd';
import { Link } from 'react-router-dom';
import { EventCard } from '../components/EventCard';
import { useData } from '../hooks/useData';
import { eventApi } from '../services/api';

export function OrganizerPage() {
  const { data, error, loading, reload } = useData(eventApi.owned);

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Мои мероприятия</h1>
          <p>Создавайте события и отмечайте посетителей на входе.</p>
        </div>
        <Link className="ant-btn ant-btn-primary" to="/organizer/new"><span aria-hidden="true">+</span> Создать мероприятие</Link>
      </header>
      {loading && <div className="loading-panel"><Spin /></div>}
      {error != null && <Alert type="error" showIcon message="Не удалось загрузить мероприятия" action={<Button onClick={reload}>Повторить</Button>} />}
      {data && (data.length ? (
        <div className="event-grid">
          {data.map(event => (
            <EventCard key={event.id} event={event} showPublication action={<Link className="ant-btn ant-btn-default" to={`/organizer/${event.id}`}>Открыть мероприятие</Link>} />
          ))}
        </div>
      ) : <div className="surface empty-panel"><Empty description="У вас пока нет мероприятий" /></div>)}
    </>
  );
}
