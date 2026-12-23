export interface StudyGroupOption {
  id: number;
  name: string;
}

export interface StudySession {
  id: number;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  meetingUrl?: string;
  capacity?: number;
  attendeeCount: number;
  joined: boolean;
  organizer: boolean;
  groupId: number;
  groupName: string;
  organizerName: string;
}

export interface StudyResource {
  id: number;
  title: string;
  url: string;
  description: string;
  type: 'ARTICLE' | 'VIDEO' | 'BOOK' | 'NOTES' | 'OTHER';
  sharedAt: string;
  groupId: number;
  groupName: string;
  sharedBy: string;
  saved: boolean;
}

export interface FocusLog {
  id: number;
  durationMinutes: number;
  subject: string;
  note: string;
  completedAt: string;
}

export interface FocusSummary {
  todayMinutes: number;
  weekMinutes: number;
  totalMinutes: number;
}

export interface PageResult<T> {
  content: T[];
  totalElements: number;
  last: boolean;
}
