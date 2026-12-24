import { Alert, Button, Empty, Form, Input, Select, Spin, Tag } from 'antd';
import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useData } from '../hooks/useData';
import type { ReportQuery } from '../models/eventTracker';
import { errorMessage, eventApi, reportApi } from '../services/api';

const dateTime = new Intl.DateTimeFormat('ru-RU', {
  dateStyle: 'short',
  timeStyle: 'short',
});

function reportTime(value: string) {
  return dateTime.format(new Date(value));
}

function Reports({ eventId }: { eventId?: number }) {
  const [query, setQuery] = useState<ReportQuery>({ eventId });
  const [rangeError, setRangeError] = useState('');
  const {
    data: events, loading: eventsLoading, error: eventsError, reload: reloadEvents,
  } = useData(eventApi.owned);
  const load = useCallback((signal: AbortSignal) => reportApi.preview(query, signal), [query]);
  const { data, error, loading, reload } = useData(load);

  function apply(filters: ReportQuery) {
    const from = filters.from ? new Date(filters.from).toISOString() : undefined;
    const until = filters.until ? new Date(filters.until).toISOString() : undefined;
    if (from && until && from >= until) {
      setRangeError('Конец периода должен быть позже начала.');
      return;
    }
    setRangeError('');
    setQuery({ eventId: filters.eventId, from, until });
  }

  return (
    <>
      <header className="page-heading">
        <div>
          <h1>Отчёты о посещаемости</h1>
          <p>Период применяется к дате и времени начала мероприятия.</p>
        </div>
      </header>
      <section className="surface section-panel">
        <Form<ReportQuery> initialValues={{ eventId }} layout="vertical" requiredMark={false} onFinish={apply}>
          <div className="report-filters">
            <Form.Item name="eventId" label="Мероприятие">
              <Select
                allowClear
                placeholder="Все мероприятия"
                loading={eventsLoading}
                options={events?.map(event => ({ value: event.id, label: `${event.title} · ${reportTime(event.startsAt)}` }))}
              />
            </Form.Item>
            <Form.Item name="from" label="С даты и времени">
              <Input type="datetime-local" />
            </Form.Item>
            <Form.Item name="until" label="До даты и времени">
              <Input type="datetime-local" />
            </Form.Item>
          </div>
          <div className="button-row">
            <Button type="primary" htmlType="submit" loading={loading}>Сформировать отчёт</Button>
            {data && <a className="ant-btn ant-btn-default" href={reportApi.csvUrl(query)} download>Скачать CSV</a>}
          </div>
        </Form>
        {rangeError && <Alert type="error" showIcon message={rangeError} />}
        {eventsError != null && <Alert type="error" showIcon message="Не удалось загрузить список мероприятий" action={<Button onClick={reloadEvents}>Повторить</Button>} />}
      </section>
      {loading && <div className="loading-panel"><Spin /></div>}
      {error != null && <Alert type="error" showIcon message={errorMessage(error, 'Не удалось сформировать отчёт')} action={<Button onClick={reload}>Повторить</Button>} />}
      {data && (
        <section className="surface section-panel">
          <h2>Результаты отчёта</h2>
          <p>Мероприятий: {data.eventCount}. Регистраций: {data.rows.length}.</p>
          {data.rows.length ? (
            <div className="attendance-table-wrap">
              <table className="attendance-table">
                <thead><tr><th>Мероприятие</th><th>ФИО</th><th>Регистрация</th><th>Посещение</th></tr></thead>
                <tbody>
                  {data.rows.map((row, index) => (
                    <tr key={index}>
                      <td><strong>{row.eventTitle}</strong><span>{reportTime(row.startsAt)}</span></td>
                      <td>{row.visitorName}</td>
                      <td>{reportTime(row.registeredAt)}</td>
                      <td>
                        <Tag color={row.checkedInAt ? 'green' : 'default'}>{row.checkedInAt ? 'Присутствовал' : 'Не отмечен'}</Tag>
                        {row.checkedInAt && <span>{reportTime(row.checkedInAt)}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <Empty description="Регистраций по выбранным условиям нет" />}
        </section>
      )}
    </>
  );
}

export default function ReportsPage() {
  const [params] = useSearchParams();
  const id = Number(params.get('eventId'));
  return <Reports key={id} eventId={Number.isSafeInteger(id) && id > 0 ? id : undefined} />;
}
