import type { Attendee } from '../models/eventTracker';

export function AttendanceDashboard({ attendees }: { attendees: Attendee[] }) {
  const registered = attendees.length;
  const checkedIn = attendees.filter(attendee => attendee.checkedInAt !== null).length;
  const percentage = registered ? Math.round(100 * checkedIn / registered) : 0;

  return (
    <section className="surface section-panel" aria-labelledby="attendance-title">
      <h2 id="attendance-title">Посещаемость</h2>
      <dl className="attendance-summary">
        <div><dt>Зарегистрировались</dt><dd>{registered}</dd></div>
        <div><dt>Пришли</dt><dd>{checkedIn}</dd></div>
        <div><dt>Посещаемость</dt><dd>{percentage} %</dd></div>
      </dl>
    </section>
  );
}
