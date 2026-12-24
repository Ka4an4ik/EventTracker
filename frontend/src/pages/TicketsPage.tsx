import { Alert, Button, Empty, Spin, Tag } from 'antd';
import { Link, useParams } from 'react-router-dom';
import { eventTime } from '../components/EventCard';
import { TicketQRCode } from '../components/TicketQRCode';
import { useData } from '../hooks/useData';
import { ticketApi } from '../services/api';

export default function TicketsPage() {
  const { ticketId } = useParams();
  const { data, error, loading, reload } = useData(ticketApi.list);
  const selected = data?.find(item => String(item.id) === ticketId);

  return (
    <>
      {ticketId && <Link className="back-link" to="/tickets">← Все билеты</Link>}
      <header className="page-heading">
        <div>
          <h1>{ticketId ? 'Билет на мероприятие' : 'Мои билеты'}</h1>
          {!ticketId && <p>Ваши регистрации и QR-коды для входа.</p>}
        </div>
      </header>
      {loading && <div className="loading-panel"><Spin /></div>}
      {error != null && <Alert type="error" showIcon message="Не удалось загрузить билеты" action={<Button onClick={reload}>Повторить</Button>} />}
      {selected && (
        <article className="surface ticket-layout">
          <div className="ticket-details">
            <h2>{selected.event.title}</h2>
            <dl className="details-list">
              <div><dt>Посетитель</dt><dd>{selected.visitorName}</dd></div>
              <div><dt>Дата и время</dt><dd>{eventTime(selected.event.startsAt)}</dd></div>
              <div><dt>Место проведения</dt><dd>{selected.event.venue}</dd></div>
            </dl>
          </div>
          <TicketQRCode key={selected.id} ticket={selected} />
        </article>
      )}
      {data && ticketId && !selected && <Alert type="warning" showIcon message="Билет не найден" />}
      {data && !ticketId && (data.length ? (
        <div className="surface ticket-list">
          {data.map(ticket => (
            <article key={ticket.id} className="ticket-list-item">
              <div><h2>{ticket.event.title}</h2><p>{eventTime(ticket.event.startsAt)} · {ticket.event.venue}</p></div>
              <Tag color={ticket.checkedInAt ? 'green' : 'blue'}>{ticket.checkedInAt ? 'Посещено' : 'Зарегистрирован'}</Tag>
              <Link className="ant-btn ant-btn-default" to={`/tickets/${ticket.id}`}>Открыть билет</Link>
            </article>
          ))}
        </div>
      ) : <div className="surface empty-panel"><Empty description="У вас пока нет билетов"><Link className="ant-btn ant-btn-default" to="/events">К мероприятиям</Link></Empty></div>)}
    </>
  );
}
