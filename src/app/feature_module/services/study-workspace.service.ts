import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FocusLog,
  FocusSummary,
  PageResult,
  StudyGroupOption,
  StudyResource,
  StudySession
} from '../models/study-workspace.model';

@Injectable({ providedIn: 'root' })
export class StudyWorkspaceService {
  private readonly baseUrl = `${environment.baseUrl}/study`;

  constructor(private readonly http: HttpClient) {}

  getMyGroups(): Observable<StudyGroupOption[]> {
    return this.http.get<StudyGroupOption[]>(`${environment.baseUrl}/subGroup/mine`);
  }

  getSessions(groupId?: number): Observable<PageResult<StudySession>> {
    return this.http.get<PageResult<StudySession>>(`${this.baseUrl}/sessions`, {
      params: this.groupParams(groupId)
    });
  }

  createSession(session: {
    title: string;
    description: string;
    startsAt: string;
    endsAt: string;
    meetingUrl?: string;
    capacity?: number;
    groupId: number;
  }): Observable<StudySession> {
    return this.http.post<StudySession>(`${this.baseUrl}/sessions`, session);
  }

  joinSession(sessionId: number): Observable<StudySession> {
    return this.http.post<StudySession>(`${this.baseUrl}/sessions/${sessionId}/join`, {});
  }

  leaveSession(sessionId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/sessions/${sessionId}/join`);
  }

  cancelSession(sessionId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/sessions/${sessionId}`);
  }

  createFocusLog(log: { durationMinutes: number; subject: string; note: string }): Observable<FocusLog> {
    return this.http.post<FocusLog>(`${this.baseUrl}/focus`, log);
  }

  getFocusLogs(): Observable<PageResult<FocusLog>> {
    return this.http.get<PageResult<FocusLog>>(`${this.baseUrl}/focus`, {
      params: new HttpParams().set('page', '0').set('size', '8')
    });
  }

  getFocusSummary(): Observable<FocusSummary> {
    return this.http.get<FocusSummary>(`${this.baseUrl}/focus/summary`);
  }

  getResources(groupId?: number, savedOnly = false): Observable<PageResult<StudyResource>> {
    const url = savedOnly ? `${this.baseUrl}/resources/saved` : `${this.baseUrl}/resources`;
    return this.http.get<PageResult<StudyResource>>(url, {
      params: savedOnly
        ? new HttpParams().set('page', '0').set('size', '30')
        : this.groupParams(groupId)
    });
  }

  shareResource(resource: {
    title: string;
    url: string;
    description: string;
    type: StudyResource['type'];
    groupId: number;
  }): Observable<StudyResource> {
    return this.http.post<StudyResource>(`${this.baseUrl}/resources`, resource);
  }

  saveResource(resourceId: number): Observable<void> {
    return this.http.post<void>(`${this.baseUrl}/resources/${resourceId}/save`, {});
  }

  unsaveResource(resourceId: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/resources/${resourceId}/save`);
  }

  private groupParams(groupId?: number): HttpParams {
    let params = new HttpParams().set('page', '0').set('size', '30');
    if (groupId !== undefined) {
      params = params.set('groupId', groupId.toString());
    }
    return params;
  }
}
