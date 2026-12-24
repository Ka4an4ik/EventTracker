import { Alert, Button, Empty, Form, Input, Modal, Spin, Tag } from 'antd';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AttendanceDashboard } from '../components/AttendanceDashboard';
import { eventTime } from '../components/EventCard';
import { ScannerWidget } from '../components/ScannerWidget';
import { useData } from '../hooks/useData';
import type { CheckInResult, EventRecord } from '../models/eventTracker';
import { errorMessage, eventApi } from '../services/api';

function Attendees({ event }: { event: EventRecord }) {
  const load = useCallback((signal: AbortSignal) => eventApi.attendees(event.id, signal), [event.id]);
  const { data, error, loading, reload } = useData(load, 5000);
  const [form] = Form.useForm<{ code: string }>();
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');
  const [result, setResult] = useState<CheckInResult>();

  async function checkIn(code: string) {
    setChecking(true);
    setCheckError('');
    setResult(undefined);
    try {
      setResult(await eventApi.checkIn(event.id, code.trim()));
      form.resetFields();
      reload();
    } catch (reason) {
      setCheckError(errorMessage(reason, 'Не удалось отметить посетителя.'));
    } finally {
      setChecking(false);
    }
  }

  return (
    <>
      {data && <AttendanceDashboard attendees={data} />}
      {event.published && (
        <section className="surface section-panel">
          <h2>Отметка на входе</h2>
          <Form form={form} layout="vertical" requiredMark={false} onFinish={({ code }) => void checkIn(code)} className="check-in-form">
            <Form.Item name="code" label="Код билета" rules={[{ required: true, whitespace: true, message: 'Введите код билета' }]}>
              <Input maxLength={100} disabled={checking} autoComplete="off" placeholder="Вставьте код с билета" />
            </Form.Item>
            <div className="button-row">
              <Button type="primary" htmlType="submit" loading={checking}>Отметить присутствие</Button>
              <ScannerWidget disabled={checking} onScan={code => void checkIn(code)} />
            </div>
          </Form>
          {checkError && <Alert type="error" showIcon message={checkError} />}
          {result && (
            <Alert
              type={result.alreadyCheckedIn ? 'info' : 'success'}
              showIcon
              message={result.alreadyCheckedIn ? 'Билет уже отмечен' : 'Посетитель отмечен'}
              description={result.attendee.checkedInAt
                ? `${result.attendee.fullName} · ${eventTime(result.attendee.checkedInAt)}`
                : result.attendee.fullName}
            />
          )}
        </section>
      )}
      <section className="surface section-panel">
        <div className="section-title">
          <h2>Посетители{data ? ` (${data.length})` : ''}</h2>
          <div className="button-row">
            <Link className="ant-btn ant-btn-default" to={`/organizer/reports?eventId=${event.id}`}>Отчёт</Link>
            <Button onClick={reload}>Обновить</Button>
          </div>
        </div>
        {loading && <div className="loading-panel"><Spin /></div>}
        {error != null && <Alert type="error" showIcon message="Не удалось загрузить список посетителей" />}
        {data && (data.length ? (
          <div className="attendance-table-wrap">
            <table className="attendance-table">
              <thead><tr><th>Посетитель</th><th>Регистрация</th><th>Статус</th></tr></thead>
              <tbody>
                {data.map(attendee => (
                  <tr key={attendee.id}>
                    <td><strong>{attendee.fullName}</strong><span>{attendee.email}</span></td>
                    <td>{eventTime(attendee.registeredAt)}</td>
                    <td>
                      <Tag color={attendee.checkedInAt ? 'green' : 'default'}>{attendee.checkedInAt ? 'Присутствует' : 'Ожидается'}</Tag>
                      {attendee.checkedInAt && <span>{eventTime(attendee.checkedInAt)}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty description="Регистраций пока нет" />)}
      </section>
    </>
  );
}

function OrganizerEvent({ id }: { id: number }) {
  const navigate = useNavigate();
  const load = useCallback((signal: AbortSignal) => eventApi.get(id, signal), [id]);
  const { data, error, loading, reload } = useData(load);
  const [publishing, setPublishing] = useState(false);
  const [actionError, setActionError] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function publish() {
    setPublishing(true);
    setActionError('');
    try {
      await eventApi.publish(id);
      reload();
    } catch (reason) {
      setActionError(errorMessage(reason, 'Не удалось опубликовать мероприятие.'));
    } finally {
      setPublishing(false);
    }
  }

  async function remove() {
    setDeleting(true);
    setActionError('');
    try {
      await eventApi.remove(id);
      navigate('/organizer');
    } catch (reason) {
      setDeleteOpen(false);
      setActionError(errorMessage(reason, 'Не удалось удалить мероприятие.'));
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return <div className="loading-panel"><Spin /></div>;
  }
  if (!data) {
    return <Alert type="error" showIcon message={errorMessage(error, 'Мероприятие не найдено')} />;
  }
  return (
    <>
      <header className="page-heading organizer-heading">
        <div>
          <Tag color={data.published ? 'green' : 'default'}>{data.published ? 'Опубликовано' : 'Черновик'}</Tag>
          <h1>{data.title}</h1>
          <p>{eventTime(data.startsAt)} · {data.venue}</p>
        </div>
        <div className="button-row">
          {!data.published && <Button type="primary" loading={publishing} onClick={() => void publish()}>Опубликовать</Button>}
          <Link className="ant-btn ant-btn-default" to={`/organizer/${id}/edit`}>Редактировать</Link>
          <Button danger type="text" onClick={() => setDeleteOpen(true)}>Удалить</Button>
        </div>
      </header>
      <p className="organizer-description">{data.description}</p>
      {actionError && <Alert type="error" showIcon message={actionError} />}
      <Attendees key={data.id} event={data} />
      <Modal
        title="Удалить мероприятие?"
        open={deleteOpen}
        okText="Удалить"
        cancelText="Отмена"
        okButtonProps={{ danger: true }}
        confirmLoading={deleting}
        onCancel={() => setDeleteOpen(false)}
        onOk={() => void remove()}
      >
        <p>{data.title}</p>
      </Modal>
    </>
  );
}

export default function OrganizerEventPage() {
  const { eventId } = useParams();
  return (
    <>
      <Link to="/organizer" className="back-link">← Мои мероприятия</Link>
      <OrganizerEvent key={eventId} id={Number(eventId)} />
    </>
  );
}
