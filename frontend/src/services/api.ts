import axios from 'axios';
import type {
  AttendanceReport, Attendee, CheckInResult, EventInput, EventRecord, ReportQuery, Role, Ticket, User,
} from '../models/eventTracker';

const client = axios.create({ baseURL: '/api', timeout: 10000 });

interface CsrfToken {
  headerName: string;
  token: string;
}

async function csrfHeaders() {
  const { data } = await client.get<CsrfToken>('/auth/csrf');
  return { [data.headerName]: data.token };
}

async function change<T>(method: 'POST' | 'PUT' | 'DELETE', url: string, data?: unknown): Promise<T> {
  const response = await client.request<T>({ method, url, data, headers: await csrfHeaders() });
  return response.data;
}

export function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ detail?: string }>(error)) {
    return error.response?.data?.detail || fallback;
  }
  return fallback;
}

export const authApi = {
  async session(signal?: AbortSignal): Promise<User | null> {
    const response = await client.get<User>('/auth/me', {
      signal,
      validateStatus: status => status === 200 || status === 401,
    });
    return response.status === 401 ? null : response.data;
  },
  async login(email: string, password: string): Promise<User> {
    await change<void>('POST', '/auth/login', new URLSearchParams({ email, password }));
    return (await client.get<User>('/auth/me')).data;
  },
  register(input: { fullName: string; email: string; password: string; role: Role }) {
    return change<User>('POST', '/auth/register', input);
  },
  logout() {
    return change<void>('POST', '/auth/logout');
  },
};

export const eventApi = {
  async list(signal: AbortSignal) {
    return (await client.get<EventRecord[]>('/events', { signal })).data;
  },
  async owned(signal: AbortSignal) {
    return (await client.get<EventRecord[]>('/organizer/events', { signal })).data;
  },
  async get(id: number, signal: AbortSignal) {
    return (await client.get<EventRecord>(`/organizer/events/${id}`, { signal })).data;
  },
  create(input: EventInput) {
    return change<EventRecord>('POST', '/organizer/events', input);
  },
  update(id: number, input: EventInput) {
    return change<EventRecord>('PUT', `/organizer/events/${id}`, input);
  },
  publish(id: number) {
    return change<EventRecord>('POST', `/organizer/events/${id}/publish`);
  },
  remove(id: number) {
    return change<void>('DELETE', `/organizer/events/${id}`);
  },
  async attendees(id: number, signal: AbortSignal) {
    return (await client.get<Attendee[]>(`/organizer/events/${id}/attendees`, { signal })).data;
  },
  checkIn(id: number, code: string) {
    return change<CheckInResult>('POST', `/organizer/events/${id}/check-in`, { code });
  },
};

const reportPath = '/organizer/reports/attendance';

export const reportApi = {
  async preview(query: ReportQuery, signal: AbortSignal) {
    return (await client.get<AttendanceReport>(reportPath, { signal, params: query })).data;
  },
  csvUrl(query: ReportQuery) {
    return client.getUri({ url: `${reportPath}/csv`, params: query });
  },
};

export const ticketApi = {
  async list(signal: AbortSignal) {
    return (await client.get<Ticket[]>('/visitor/tickets', { signal })).data;
  },
  register(eventId: number) {
    return change<Ticket>('POST', `/visitor/events/${eventId}/registration`);
  },
};
