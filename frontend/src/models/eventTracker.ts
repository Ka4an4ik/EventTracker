export type Role = 'ORGANIZER' | 'VISITOR';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
}

export interface EventInput {
  title: string;
  startsAt: string;
  venue: string;
  description: string;
}

export interface EventRecord extends EventInput {
  id: number;
  published: boolean;
}

export interface Ticket {
  id: number;
  event: EventRecord;
  visitorName: string;
  ticketCode: string;
  registeredAt: string;
  checkedInAt: string | null;
}

export interface Attendee {
  id: number;
  fullName: string;
  email: string;
  registeredAt: string;
  checkedInAt: string | null;
}

export interface ReportQuery {
  eventId?: number;
  from?: string;
  until?: string;
}

export interface AttendanceReport {
  eventCount: number;
  rows: {
    eventTitle: string;
    startsAt: string;
    visitorName: string;
    registeredAt: string;
    checkedInAt: string | null;
  }[];
}

export interface CheckInResult {
  alreadyCheckedIn: boolean;
  attendee: Attendee;
}
