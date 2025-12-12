import { User, Announcement, AttendanceRecord, PayrollEntry, LeaveRequest, Message, Lead, Group } from '../types';
import { USERS, ANNOUNCEMENTS_MOCK, ATTENDANCE_MOCK, PAYROLL_MOCK, LEAVE_REQUESTS_MOCK, MESSAGES_MOCK, LEADS_MOCK, GROUPS_MOCK } from '../constants';

const KEYS = {
  USERS: 'app_users',
  SESSION: 'app_session',
  THEME: 'app_theme',
  COMPANY: 'app_companyName',
  ANNOUNCEMENTS: 'app_announcements',
  LEAVES: 'app_leaves',
  ATTENDANCE: 'app_attendance',
  PAYROLL: 'app_payroll',
  MESSAGES: 'app_messages',
  LEADS: 'app_leads',
  GROUPS: 'app_groups'
};

const get = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.error(`Error loading ${key} from database`, e);
    return defaultValue;
  }
};

const set = (key: string, value: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Error saving ${key} to database`, e);
  }
};

// Database Service Layer
export const db = {
  users: {
    get: () => get<User[]>(KEYS.USERS, USERS),
    set: (data: User[]) => set(KEYS.USERS, data),
  },
  session: {
    get: () => get<User | null>(KEYS.SESSION, null),
    set: (data: User | null) => {
      if (data) set(KEYS.SESSION, data);
      else localStorage.removeItem(KEYS.SESSION);
    },
  },
  config: {
    getTheme: () => get<string>(KEYS.THEME, 'indigo'),
    setTheme: (t: string) => set(KEYS.THEME, t),
    getCompanyName: () => get<string>(KEYS.COMPANY, 'Teleexpro'),
    setCompanyName: (n: string) => set(KEYS.COMPANY, n),
  },
  announcements: { get: () => get<Announcement[]>(KEYS.ANNOUNCEMENTS, ANNOUNCEMENTS_MOCK), set: (d: Announcement[]) => set(KEYS.ANNOUNCEMENTS, d) },
  leaves: { get: () => get<LeaveRequest[]>(KEYS.LEAVES, LEAVE_REQUESTS_MOCK), set: (d: LeaveRequest[]) => set(KEYS.LEAVES, d) },
  attendance: { get: () => get<AttendanceRecord[]>(KEYS.ATTENDANCE, ATTENDANCE_MOCK), set: (d: AttendanceRecord[]) => set(KEYS.ATTENDANCE, d) },
  payroll: { get: () => get<PayrollEntry[]>(KEYS.PAYROLL, PAYROLL_MOCK), set: (d: PayrollEntry[]) => set(KEYS.PAYROLL, d) },
  messages: { get: () => get<Message[]>(KEYS.MESSAGES, MESSAGES_MOCK), set: (d: Message[]) => set(KEYS.MESSAGES, d) },
  leads: { get: () => get<Lead[]>(KEYS.LEADS, LEADS_MOCK), set: (d: Lead[]) => set(KEYS.LEADS, d) },
  groups: { get: () => get<Group[]>(KEYS.GROUPS, GROUPS_MOCK), set: (d: Group[]) => set(KEYS.GROUPS, d) },
};