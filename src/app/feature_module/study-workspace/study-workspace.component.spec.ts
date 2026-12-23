import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { StudyWorkspaceComponent } from './study-workspace.component';
import { StudyWorkspaceService } from '../services/study-workspace.service';
import { FocusLog, StudySession, StudyResource } from '../models/study-workspace.model';

describe('StudyWorkspaceComponent', () => {
  let component: StudyWorkspaceComponent;
  let fixture: ComponentFixture<StudyWorkspaceComponent>;
  let studyService: jasmine.SpyObj<StudyWorkspaceService>;
  let toastr: jasmine.SpyObj<ToastrService>;

  beforeEach(async () => {
    studyService = jasmine.createSpyObj<StudyWorkspaceService>('StudyWorkspaceService', [
      'getMyGroups',
      'getSessions',
      'getResources',
      'getFocusSummary',
      'getFocusLogs',
      'createSession',
      'joinSession',
      'leaveSession',
      'cancelSession',
      'createFocusLog',
      'shareResource',
      'saveResource',
      'unsaveResource'
    ]);
    studyService.getMyGroups.and.returnValue(of([{ id: 7, name: 'Chemistry' }]));
    studyService.getSessions.and.returnValue(of({ content: [], totalElements: 0, last: true }));
    studyService.getResources.and.returnValue(of({ content: [], totalElements: 0, last: true }));
    studyService.getFocusSummary.and.returnValue(of({ todayMinutes: 0, weekMinutes: 0, totalMinutes: 0 }));
    studyService.getFocusLogs.and.returnValue(of({ content: [], totalElements: 0, last: true }));
    const session: StudySession = {
      id: 1,
      title: 'Review',
      description: '',
      startsAt: '2027-01-15T10:00:00Z',
      endsAt: '2027-01-15T11:00:00Z',
      attendeeCount: 1,
      joined: true,
      organizer: true,
      groupId: 7,
      groupName: 'Chemistry',
      organizerName: 'A Student'
    };
    const focusLog: FocusLog = {
      id: 1,
      durationMinutes: 25,
      subject: 'Biology',
      note: '',
      completedAt: '2027-01-15T11:00:00Z'
    };
    const resource: StudyResource = {
      id: 1,
      title: 'Notes',
      url: 'https://example.com',
      description: '',
      type: 'NOTES',
      sharedAt: '2027-01-15T10:00:00Z',
      groupId: 7,
      groupName: 'Chemistry',
      sharedBy: 'A Student',
      saved: false
    };
    studyService.createSession.and.returnValue(of(session));
    studyService.createFocusLog.and.returnValue(of(focusLog));
    studyService.shareResource.and.returnValue(of(resource));
    studyService.joinSession.and.returnValue(of(session));
    studyService.leaveSession.and.returnValue(of(void 0));
    studyService.cancelSession.and.returnValue(of(void 0));
    studyService.saveResource.and.returnValue(of(void 0));
    studyService.unsaveResource.and.returnValue(of(void 0));
    toastr = jasmine.createSpyObj<ToastrService>('ToastrService', ['success', 'warning', 'info', 'error']);

    await TestBed.configureTestingModule({
      declarations: [StudyWorkspaceComponent],
      imports: [CommonModule, FormsModule],
      providers: [
        { provide: StudyWorkspaceService, useValue: studyService },
        { provide: ToastrService, useValue: toastr }
      ]
    }).compileComponents();
    fixture = TestBed.createComponent(StudyWorkspaceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the workspace data and the signed-in user groups', () => {
    expect(studyService.getSessions).toHaveBeenCalled();
    expect(studyService.getFocusSummary).toHaveBeenCalled();
    expect(studyService.getFocusLogs).toHaveBeenCalled();
    expect(component.groups).toEqual([{ id: 7, name: 'Chemistry' }]);
  });

  it('schedules a session using ISO dates and the selected group', () => {
    component.sessionTitle = 'Exam review';
    component.sessionGroupId = 7;
    component.sessionStartsAt = '2027-01-15T10:00';
    component.sessionEndsAt = '2027-01-15T11:00';
    component.createStudySession();

    expect(studyService.createSession).toHaveBeenCalledWith(jasmine.objectContaining({
      title: 'Exam review',
      groupId: 7,
      startsAt: new Date('2027-01-15T10:00').toISOString(),
      endsAt: new Date('2027-01-15T11:00').toISOString()
    }));
    expect(toastr.success).toHaveBeenCalled();
  });

  it('shares a resource to the selected group', () => {
    component.resourceTitle = 'OpenStax Biology';
    component.resourceUrl = 'https://openstax.org/';
    component.resourceDescription = 'Free textbook';
    component.resourceType = 'BOOK';
    component.resourceGroupId = 7;
    component.shareStudyResource();

    expect(studyService.shareResource).toHaveBeenCalledWith({
      title: 'OpenStax Biology',
      url: 'https://openstax.org/',
      description: 'Free textbook',
      type: 'BOOK',
      groupId: 7
    });
    expect(toastr.success).toHaveBeenCalled();
  });

  it('updates a resource bookmark only after the save request succeeds', () => {
    const resource = {
      id: 12,
      title: 'Study notes',
      url: 'https://example.com/notes',
      description: '',
      type: 'NOTES' as const,
      sharedAt: '2027-01-01T10:00:00Z',
      groupId: 7,
      groupName: 'Chemistry',
      sharedBy: 'A Student',
      saved: false
    };

    component.toggleSaved(resource);
    expect(studyService.saveResource).toHaveBeenCalledWith(12);
    expect(resource.saved).toBeTrue();
  });

  it('saves completed focus time and refreshes the summary', () => {
    component.focusSubject = 'Cell biology';
    component.focusNote = 'Review chapter 3';
    component.focusMinutes = 25;
    component.remainingSeconds = (25 * 60) - 125;
    component.finishTimerEarly();

    expect(studyService.createFocusLog).toHaveBeenCalledWith({
      durationMinutes: 2,
      subject: 'Cell biology',
      note: 'Review chapter 3'
    });
    expect(studyService.getFocusSummary).toHaveBeenCalledTimes(2);
  });

  it('does not save focus blocks shorter than one minute', () => {
    component.focusSubject = 'Cell biology';
    component.focusMinutes = 25;
    component.remainingSeconds = 25 * 60 - 59;
    component.finishTimerEarly();

    expect(studyService.createFocusLog).not.toHaveBeenCalled();
    expect(toastr.info).toHaveBeenCalled();
  });

  it('logs a completed timer and allows retry after a save failure', fakeAsync(() => {
    studyService.createFocusLog.and.returnValues(
      throwError(() => new Error('Temporary error')),
      of({} as any)
    );
    component.focusSubject = 'Physics';
    component.focusMinutes = 1;
    component.remainingSeconds = 1;
    component.startTimer();
    tick(1000);

    expect(component.pendingFocusLog?.durationMinutes).toBe(1);
    component.retryFocusLog();
    expect(component.pendingFocusLog).toBeUndefined();
    expect(studyService.createFocusLog).toHaveBeenCalledTimes(2);
    expect(toastr.error).toHaveBeenCalled();
  }));
});
