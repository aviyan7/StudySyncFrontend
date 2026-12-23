import { Component, OnDestroy, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import {
  FocusLog,
  FocusSummary,
  StudyGroupOption,
  StudyResource,
  StudySession
} from '../models/study-workspace.model';
import { StudyWorkspaceService } from '../services/study-workspace.service';

type WorkspaceTab = 'sessions' | 'focus' | 'resources';

@Component({
  selector: 'app-study-workspace',
  templateUrl: './study-workspace.component.html',
  styleUrls: ['./study-workspace.component.scss']
})
export class StudyWorkspaceComponent implements OnInit, OnDestroy {
  activeTab: WorkspaceTab = 'sessions';
  groups: StudyGroupOption[] = [];
  sessions: StudySession[] = [];
  resources: StudyResource[] = [];
  focusLogs: FocusLog[] = [];
  focusSummary: FocusSummary = { todayMinutes: 0, weekMinutes: 0, totalMinutes: 0 };
  selectedGroupId?: number;
  loading = true;
  savingSession = false;
  sharingResource = false;
  timerRunning = false;
  timerPaused = false;
  timerSaving = false;
  showSavedOnly = false;
  focusMinutes = 25;
  remainingSeconds = 25 * 60;
  focusSubject = '';
  focusNote = '';
  sessionTitle = '';
  sessionDescription = '';
  sessionStartsAt = '';
  sessionEndsAt = '';
  sessionMeetingUrl = '';
  sessionCapacity = '';
  sessionGroupId?: number;
  resourceTitle = '';
  resourceUrl = '';
  resourceDescription = '';
  resourceType: StudyResource['type'] = 'ARTICLE';
  resourceGroupId?: number;
  pendingFocusLog?: { durationMinutes: number; subject: string; note: string };
  private timerInterval?: ReturnType<typeof setInterval>;
  private timerDeadline = 0;

  constructor(
    private readonly studyService: StudyWorkspaceService,
    private readonly toastr: ToastrService
  ) {}

  ngOnInit(): void {
    this.setDefaultSessionTimes();
    this.loadGroups();
    this.loadFocusData();
    this.loadSessions();
    this.loadResources();
  }

  ngOnDestroy(): void {
    this.clearTimerInterval();
  }

  setTab(tab: WorkspaceTab): void {
    this.activeTab = tab;
  }

  onGroupFilterChange(): void {
    this.loadSessions();
    if (!this.showSavedOnly) {
      this.loadResources();
    }
  }

  loadGroups(): void {
    this.studyService.getMyGroups().subscribe({
      next: groups => {
        this.groups = groups;
        this.sessionGroupId = groups[0]?.id;
        this.resourceGroupId = groups[0]?.id;
      },
      error: () => this.toastr.error('Could not load your study groups.')
    });
  }

  loadSessions(): void {
    this.studyService.getSessions(this.selectedGroupId).subscribe({
      next: page => {
        this.sessions = page.content || [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.toastr.error('Could not load study sessions.');
      }
    });
  }

  loadResources(): void {
    this.studyService.getResources(this.selectedGroupId, this.showSavedOnly).subscribe({
      next: page => this.resources = page.content || [],
      error: () => this.toastr.error('Could not load study resources.')
    });
  }

  loadFocusData(): void {
    this.studyService.getFocusSummary().subscribe({
      next: summary => this.focusSummary = summary,
      error: () => this.toastr.error('Could not load your focus summary.')
    });
    this.studyService.getFocusLogs().subscribe({
      next: page => this.focusLogs = page.content || [],
      error: () => this.toastr.error('Could not load your focus history.')
    });
  }

  createStudySession(): void {
    if (this.savingSession || !this.sessionGroupId || !this.sessionTitle.trim()
      || !this.sessionStartsAt || !this.sessionEndsAt) {
      this.toastr.warning('Complete the required session details first.');
      return;
    }

    const start = new Date(this.sessionStartsAt);
    const end = new Date(this.sessionEndsAt);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      this.toastr.warning('Choose a valid end time after the start time.');
      return;
    }

    this.savingSession = true;
    this.studyService.createSession({
      title: this.sessionTitle.trim(),
      description: this.sessionDescription.trim(),
      startsAt: start.toISOString(),
      endsAt: end.toISOString(),
      meetingUrl: this.sessionMeetingUrl.trim() || undefined,
      capacity: this.sessionCapacity ? Number(this.sessionCapacity) : undefined,
      groupId: this.sessionGroupId
    }).pipe(finalize(() => this.savingSession = false)).subscribe({
      next: () => {
        this.toastr.success('Your study session is scheduled.');
        this.sessionTitle = '';
        this.sessionDescription = '';
        this.sessionMeetingUrl = '';
        this.sessionCapacity = '';
        this.setDefaultSessionTimes();
        this.loadSessions();
      },
      error: error => this.toastr.error(this.getErrorMessage(error, 'Could not schedule this session.'))
    });
  }

  joinSession(session: StudySession): void {
    this.studyService.joinSession(session.id).subscribe({
      next: () => {
        this.toastr.success('You joined the study session.');
        this.loadSessions();
      },
      error: error => this.toastr.error(this.getErrorMessage(error, 'Could not join this session.'))
    });
  }

  leaveSession(session: StudySession): void {
    this.studyService.leaveSession(session.id).subscribe({
      next: () => {
        this.toastr.info('You left the study session.');
        this.loadSessions();
      },
      error: error => this.toastr.error(this.getErrorMessage(error, 'Could not leave this session.'))
    });
  }

  cancelSession(session: StudySession): void {
    if (!window.confirm(`Cancel "${session.title}"?`)) {
      return;
    }
    this.studyService.cancelSession(session.id).subscribe({
      next: () => {
        this.toastr.success('The study session was cancelled.');
        this.loadSessions();
      },
      error: error => this.toastr.error(this.getErrorMessage(error, 'Could not cancel this session.'))
    });
  }

  startTimer(): void {
    if (!this.focusSubject.trim()) {
      this.toastr.warning('Add a subject before starting your focus timer.');
      return;
    }
    if (this.timerSaving || this.pendingFocusLog) {
      return;
    }
    if (this.remainingSeconds <= 0) {
      this.remainingSeconds = this.focusMinutes * 60;
    }
    this.timerRunning = true;
    this.timerPaused = false;
    this.timerDeadline = Date.now() + this.remainingSeconds * 1000;
    this.clearTimerInterval();
    this.timerInterval = setInterval(() => this.tickTimer(), 250);
  }

  pauseTimer(): void {
    if (!this.timerRunning) {
      return;
    }
    this.tickTimer();
    if (!this.timerRunning) {
      return;
    }
    this.timerRunning = false;
    this.timerPaused = true;
    this.clearTimerInterval();
  }

  resetTimer(): void {
    this.timerRunning = false;
    this.timerPaused = false;
    this.clearTimerInterval();
    this.remainingSeconds = this.focusMinutes * 60;
  }

  finishTimerEarly(): void {
    if (this.timerRunning) {
      this.tickTimer();
      if (!this.timerRunning) {
        return;
      }
    }
    const elapsedSeconds = this.focusMinutes * 60 - this.remainingSeconds;
    if (elapsedSeconds < 60) {
      this.toastr.info('Focus for at least one minute to save a session.');
      this.resetTimer();
      return;
    }
    this.timerRunning = false;
    this.timerPaused = false;
    this.clearTimerInterval();
    this.remainingSeconds = 0;
    this.saveFocusBlock(Math.floor(elapsedSeconds / 60));
  }

  retryFocusLog(): void {
    if (this.pendingFocusLog) {
      this.submitFocusLog();
    }
  }

  updateFocusDuration(): void {
    const minutes = Number(this.focusMinutes);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
      this.focusMinutes = 25;
    }
    if (!this.timerRunning && !this.timerPaused) {
      this.remainingSeconds = this.focusMinutes * 60;
    }
  }

  toggleSavedOnly(): void {
    this.showSavedOnly = !this.showSavedOnly;
    this.loadResources();
  }

  shareStudyResource(): void {
    if (this.sharingResource || !this.resourceGroupId || !this.resourceTitle.trim() || !this.resourceUrl.trim()) {
      this.toastr.warning('Add a title, link, and study group before sharing.');
      return;
    }
    this.sharingResource = true;
    this.studyService.shareResource({
      title: this.resourceTitle.trim(),
      url: this.resourceUrl.trim(),
      description: this.resourceDescription.trim(),
      type: this.resourceType,
      groupId: this.resourceGroupId
    }).pipe(finalize(() => this.sharingResource = false)).subscribe({
      next: () => {
        this.toastr.success('Resource shared with your group.');
        this.resourceTitle = '';
        this.resourceUrl = '';
        this.resourceDescription = '';
        this.loadResources();
      },
      error: error => this.toastr.error(this.getErrorMessage(error, 'Could not share this resource.'))
    });
  }

  toggleSaved(resource: StudyResource): void {
    const request = resource.saved
      ? this.studyService.unsaveResource(resource.id)
      : this.studyService.saveResource(resource.id);
    request.subscribe({
      next: () => {
        this.toastr.success(resource.saved ? 'Resource removed from your saves.' : 'Resource saved.');
        if (this.showSavedOnly && resource.saved) {
          this.loadResources();
        } else {
          resource.saved = !resource.saved;
        }
      },
      error: error => this.toastr.error(this.getErrorMessage(error, 'Could not update this saved resource.'))
    });
  }

  get timerDisplay(): string {
    const minutes = Math.floor(this.remainingSeconds / 60).toString().padStart(2, '0');
    const seconds = (this.remainingSeconds % 60).toString().padStart(2, '0');
    return `${minutes}:${seconds}`;
  }

  get progressPercent(): number {
    const total = this.focusMinutes * 60;
    return total > 0 ? Math.min(100, Math.max(0, ((total - this.remainingSeconds) / total) * 100)) : 0;
  }

  formatMinutes(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;
    return hours ? `${hours}h ${remaining}m` : `${remaining}m`;
  }

  private tickTimer(): void {
    this.remainingSeconds = Math.max(0, Math.ceil((this.timerDeadline - Date.now()) / 1000));
    if (this.remainingSeconds === 0 && this.timerRunning) {
      this.finishTimer();
    }
  }

  private finishTimer(): void {
    this.timerRunning = false;
    this.timerPaused = false;
    this.clearTimerInterval();
    this.saveFocusBlock(this.focusMinutes);
  }

  private saveFocusBlock(durationMinutes: number): void {
    this.pendingFocusLog = {
      durationMinutes,
      subject: this.focusSubject.trim(),
      note: this.focusNote.trim()
    };
    this.submitFocusLog();
  }

  private submitFocusLog(): void {
    if (!this.pendingFocusLog || this.timerSaving) {
      return;
    }
    this.timerSaving = true;
    this.studyService.createFocusLog(this.pendingFocusLog).pipe(
      finalize(() => this.timerSaving = false)
    ).subscribe({
      next: () => {
        this.toastr.success(`${this.pendingFocusLog?.durationMinutes} focused minutes logged. Nice work!`);
        this.pendingFocusLog = undefined;
        this.loadFocusData();
      },
      error: error => this.toastr.error(this.getErrorMessage(error, 'Your focus session could not be saved. Try again.'))
    });
  }

  private clearTimerInterval(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = undefined;
    }
  }

  private setDefaultSessionTimes(): void {
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    this.sessionStartsAt = this.toLocalDateTime(start);
    this.sessionEndsAt = this.toLocalDateTime(end);
  }

  private toLocalDateTime(date: Date): string {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 16);
  }

  private getErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse && typeof error.error?.message === 'string') {
      return error.error.message;
    }
    return fallback;
  }
}
