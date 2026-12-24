import { Alert, Button, Form, Input, Spin } from 'antd';
import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useData } from '../hooks/useData';
import type { EventInput, EventRecord } from '../models/eventTracker';
import { errorMessage, eventApi } from '../services/api';

function localDateTime(iso: string) {
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function EventForm({ event }: { event?: EventRecord }) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(values: EventInput) {
    setError('');
    const startsAt = new Date(values.startsAt);
    if (Number.isNaN(startsAt.getTime())) {
      setError('Укажите корректные дату и время.');
      return;
    }
    setSaving(true);
    try {
      const startsAtIso = event && values.startsAt === localDateTime(event.startsAt) ? event.startsAt : startsAt.toISOString();
      const input = {
        title: values.title.trim(), startsAt: startsAtIso,
        venue: values.venue.trim(), description: values.description.trim(),
      };
      const updated = event ? await eventApi.update(event.id, input) : await eventApi.create(input);
      navigate(`/organizer/${updated.id}`);
    } catch (reason) {
      setError(errorMessage(reason, 'Не удалось сохранить мероприятие.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="surface event-form">
      <h1>{event ? 'Редактировать мероприятие' : 'Новое мероприятие'}</h1>
      {error && <Alert type="error" showIcon message={error} />}
      <Form<EventInput>
        layout="vertical"
        requiredMark={false}
        initialValues={event ? { ...event, startsAt: localDateTime(event.startsAt) } : undefined}
        onFinish={save}
      >
        <Form.Item<EventInput> name="title" label="Название" rules={[{ required: true, whitespace: true, message: 'Введите название' }]}>
          <Input maxLength={120} />
        </Form.Item>
        <Form.Item<EventInput> name="startsAt" label="Дата и время" rules={[{ required: true, message: 'Укажите дату и время' }]}>
          <Input type="datetime-local" />
        </Form.Item>
        <Form.Item<EventInput> name="venue" label="Место проведения" rules={[{ required: true, whitespace: true, message: 'Укажите место проведения' }]}>
          <Input maxLength={160} />
        </Form.Item>
        <Form.Item<EventInput> name="description" label="Описание" rules={[{ required: true, whitespace: true, message: 'Добавьте описание' }]}>
          <Input.TextArea rows={4} maxLength={1500} showCount />
        </Form.Item>
        <div className="button-row">
          <Button type="primary" htmlType="submit" loading={saving}>{event ? 'Сохранить изменения' : 'Сохранить черновик'}</Button>
          <Link className="ant-btn ant-btn-default" to={event ? `/organizer/${event.id}` : '/organizer'}>Отмена</Link>
        </div>
      </Form>
    </section>
  );
}

function EditEvent({ id }: { id: number }) {
  const load = useCallback((signal: AbortSignal) => eventApi.get(id, signal), [id]);
  const { data, error, loading } = useData(load);
  if (loading) {
    return <div className="loading-panel"><Spin /></div>;
  }
  return data ? <EventForm key={id} event={data} /> : <Alert type="error" showIcon message={errorMessage(error, 'Мероприятие не найдено')} />;
}

export default function EventFormPage() {
  const { eventId } = useParams();
  return (
    <>
      <Link className="back-link" to="/organizer">← Мои мероприятия</Link>
      {eventId ? <EditEvent id={Number(eventId)} /> : <EventForm />}
    </>
  );
}
