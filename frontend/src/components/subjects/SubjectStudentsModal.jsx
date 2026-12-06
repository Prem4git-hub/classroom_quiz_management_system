import { useCallback, useState } from 'react';
import Modal from '../common/Modal.jsx';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import Pagination from '../common/Pagination.jsx';
import FormInput from '../forms/FormInput.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { getApiError } from '../../services/api.js';
import {
  enrollStudents,
  getEnrolledStudents,
  getEnrollmentCandidates,
  unenrollStudent,
} from '../../services/subjectService.js';

const PAGE_SIZE = 8;
const MAX_SELECTION = 100; // the server accepts at most 100 students per request
const MIN_TEACHER_SEARCH = 2; // teachers must type something; they cannot browse all students

const NOTICE_STYLES = {
  success: 'border-green-200 bg-green-50 text-green-700',
  error: 'border-red-200 bg-red-50 text-red-700',
};

const fullName = (student) => `${student.firstName} ${student.lastName}`.trim();

// Search text with debounce, plus a page number that resets whenever the search changes.
function useSearchPaging() {
  const [searchText, setSearchText] = useState('');
  const [pageState, setPageState] = useState({ key: '', page: 1 });

  const search = useDebounce(searchText.trim());
  const page = pageState.key === search ? pageState.page : 1;
  const goToPage = (next) => setPageState({ key: search, page: next });

  return { searchText, setSearchText, search, page, goToPage };
}

function Notice({ notice, onDismiss }) {
  if (!notice) return null;

  return (
    <div
      role={notice.type === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${NOTICE_STYLES[notice.type]}`}
    >
      <div>
        <p>{notice.text}</p>
        {notice.details?.length > 0 && (
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {notice.details.map((detail) => (
              <li key={detail}>{detail}</li>
            ))}
          </ul>
        )}
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="font-medium hover:opacity-70"
      >
        ✕
      </button>
    </div>
  );
}

function StudentInfo({ student }) {
  return (
    <span className="min-w-0">
      <span className="block truncate text-sm font-medium text-slate-900">
        {fullName(student)}
        {!student.isActive && (
          <span className="ml-2 align-middle">
            <Badge variant="warning">Deactivated</Badge>
          </span>
        )}
      </span>
      <span className="block truncate text-xs text-slate-500">{student.email}</span>
    </span>
  );
}

function EmptyMessage({ children }) {
  return (
    <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600">
      {children}
    </p>
  );
}

function EnrolledPanel({ subject, onChanged, onNotFound }) {
  const { searchText, setSearchText, search, page, goToPage } = useSearchPaging();
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const fetchStudents = useCallback(
    () => getEnrolledStudents(subject.id, { search, page, limit: PAGE_SIZE }),
    [subject.id, search, page]
  );
  const { data, error, isLoading, reload } = useApi(fetchStudents);

  const remove = async (student) => {
    setBusyId(student.id);
    setNotice(null);

    try {
      await unenrollStudent(subject.id, student.id);
      setNotice({ type: 'success', text: `${fullName(student)} was removed from this subject.` });
      onChanged();

      // Removed the only row on a later page: step back instead of showing an empty page.
      if (page > 1 && data?.students.length === 1) {
        goToPage(page - 1);
      } else {
        reload();
      }
    } catch (caught) {
      const apiError = getApiError(caught);

      if (apiError.status === 404 && apiError.message.includes('Subject')) {
        onNotFound();
        return;
      }

      if (apiError.status === 404) {
        setNotice({ type: 'error', text: `${fullName(student)} was already removed.` });
        reload();
      } else {
        setNotice({ type: 'error', text: apiError.message });
      }
    } finally {
      setBusyId(null);
    }
  };

  let content;

  if (error) {
    content = <ErrorMessage message={error} onRetry={reload} />;
  } else if (isLoading && !data) {
    content = (
      <div className="flex justify-center py-10">
        <LoadingSpinner size="lg" label="Loading students..." />
      </div>
    );
  } else if (data.students.length === 0 && page > 1) {
    content = (
      <EmptyMessage>
        This page no longer has any entries.{' '}
        <button type="button" onClick={() => goToPage(1)} className="font-medium text-indigo-600">
          Back to first page
        </button>
      </EmptyMessage>
    );
  } else if (data.students.length === 0) {
    content = (
      <EmptyMessage>
        {search
          ? 'No enrolled students match your search.'
          : 'No students are enrolled yet. Use the "Add students" tab.'}
      </EmptyMessage>
    );
  } else {
    content = (
      <>
        <ul
          className={`divide-y divide-slate-100 rounded-lg border border-slate-200 ${isLoading ? 'opacity-60' : ''}`}
        >
          {data.students.map((student) => (
            <li key={student.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <StudentInfo student={student} />
              <Button
                variant="secondary"
                aria-label={`Remove ${fullName(student)}`}
                isLoading={busyId === student.id}
                onClick={() => remove(student)}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>

        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          limit={data.pagination.limit}
          onPageChange={goToPage}
          disabled={isLoading}
        />
      </>
    );
  }

  return (
    <div className="space-y-4">
      <FormInput
        id="enrolled-search"
        label="Search enrolled students"
        type="search"
        placeholder="Name or email"
        autoComplete="off"
        autoFocus
        maxLength={100}
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
      />
      <Notice notice={notice} onDismiss={() => setNotice(null)} />
      {content}
    </div>
  );
}

function AddPanel({ subject, isTeacher, onChanged, onNotFound }) {
  const { searchText, setSearchText, search, page, goToPage } = useSearchPaging();
  const [selected, setSelected] = useState(() => new Map()); // student id -> student
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  // Teachers must type before anything is listed; no request is sent until they do.
  const waitingForSearch = isTeacher && search.length < MIN_TEACHER_SEARCH;

  const fetchCandidates = useCallback(() => {
    if (waitingForSearch) {
      return Promise.resolve({
        students: [],
        pagination: { page: 1, limit: PAGE_SIZE, total: 0, totalPages: 1 },
      });
    }
    return getEnrollmentCandidates(subject.id, { search, page, limit: PAGE_SIZE });
  }, [subject.id, search, page, waitingForSearch]);

  const { data, error, isLoading, reload } = useApi(fetchCandidates);

  const pageStudents = data?.students ?? [];
  const allOnPageSelected =
    pageStudents.length > 0 && pageStudents.every((student) => selected.has(student.id));
  const limitReached = selected.size >= MAX_SELECTION;

  const toggle = (student) => {
    setSelected((previous) => {
      const next = new Map(previous);
      if (next.has(student.id)) {
        next.delete(student.id);
      } else if (next.size < MAX_SELECTION) {
        next.set(student.id, student);
      }
      return next;
    });
    setNotice(null);
  };

  const togglePage = () => {
    setSelected((previous) => {
      const next = new Map(previous);
      if (allOnPageSelected) {
        pageStudents.forEach((student) => next.delete(student.id));
      } else {
        pageStudents.forEach((student) => {
          if (next.size < MAX_SELECTION) next.set(student.id, student);
        });
      }
      return next;
    });
    setNotice(null);
  };

  const handleAdd = async () => {
    setIsSaving(true);
    setNotice(null);

    try {
      const result = await enrollStudents(subject.id, [...selected.keys()]);
      setSelected(new Map());
      setNotice({
        type: 'success',
        text:
          result.added === 1 ? '1 student was enrolled.' : `${result.added} students were enrolled.`,
      });
      onChanged();
      reload();
    } catch (caught) {
      const apiError = getApiError(caught);

      if (apiError.status === 404) {
        onNotFound();
        return;
      }

      setNotice({
        type: 'error',
        text: apiError.message,
        details: apiError.errors.map((item) => item.message),
      });
    } finally {
      setIsSaving(false);
    }
  };

  let content;

  if (waitingForSearch) {
    content = (
      <EmptyMessage>
        Type at least {MIN_TEACHER_SEARCH} characters of a name or email to find students.
      </EmptyMessage>
    );
  } else if (error) {
    content = <ErrorMessage message={error} onRetry={reload} />;
  } else if (isLoading && !data) {
    content = (
      <div className="flex justify-center py-10">
        <LoadingSpinner size="lg" label="Loading students..." />
      </div>
    );
  } else if (data.students.length === 0 && page > 1) {
    content = (
      <EmptyMessage>
        This page no longer has any entries.{' '}
        <button type="button" onClick={() => goToPage(1)} className="font-medium text-indigo-600">
          Back to first page
        </button>
      </EmptyMessage>
    );
  } else if (data.students.length === 0) {
    content = (
      <EmptyMessage>
        {search
          ? 'No students match your search, or they are already enrolled.'
          : 'There are no students to add. Every active student is already enrolled.'}
      </EmptyMessage>
    );
  } else {
    content = (
      <>
        <div className={isLoading ? 'opacity-60' : ''}>
          <label className="flex cursor-pointer items-center gap-3 rounded-t-lg border border-b-0 border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={allOnPageSelected}
              onChange={togglePage}
              disabled={isSaving || (limitReached && !allOnPageSelected)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            Select all on this page
          </label>

          <ul className="divide-y divide-slate-100 rounded-b-lg border border-slate-200">
            {data.students.map((student) => {
              const isChecked = selected.has(student.id);

              return (
                <li key={student.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggle(student)}
                      disabled={isSaving || (limitReached && !isChecked)}
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <StudentInfo student={student} />
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        <Pagination
          page={data.pagination.page}
          totalPages={data.pagination.totalPages}
          total={data.pagination.total}
          limit={data.pagination.limit}
          onPageChange={goToPage}
          disabled={isLoading || isSaving}
        />
      </>
    );
  }

  return (
    <div className="space-y-4">
      <FormInput
        id="candidate-search"
        label="Search students to add"
        type="search"
        placeholder="Name or email"
        autoComplete="off"
        autoFocus
        maxLength={100}
        value={searchText}
        onChange={(event) => setSearchText(event.target.value)}
      />

      <Notice notice={notice} onDismiss={() => setNotice(null)} />

      {content}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-3">
        <div className="text-sm text-slate-600">
          <p>
            {selected.size} selected
            {selected.size > 0 && (
              <>
                {' · '}
                <button
                  type="button"
                  onClick={() => setSelected(new Map())}
                  disabled={isSaving}
                  className="font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Clear selection
                </button>
              </>
            )}
          </p>
          {limitReached && (
            <p className="text-xs text-amber-700">
              You can add up to {MAX_SELECTION} students at a time.
            </p>
          )}
        </div>

        <Button onClick={handleAdd} disabled={selected.size === 0} isLoading={isSaving}>
          {selected.size === 1 ? 'Add 1 student' : `Add ${selected.size} students`}
        </Button>
      </div>
    </div>
  );
}

export default function SubjectStudentsModal({ subject, onClose, onNotFound, onChanged = () => {} }) {
  const { user } = useAuth();
  const [tab, setTab] = useState('enrolled');
  const isTeacher = user?.role === 'teacher';

  const tabClass = (name) =>
    `border-b-2 px-4 py-2 text-sm font-medium ${
      tab === name
        ? 'border-indigo-600 text-indigo-700'
        : 'border-transparent text-slate-600 hover:text-slate-900'
    }`;

  return (
    <Modal title={`Students: ${subject.name}`} onClose={onClose} size="lg">
      <div role="tablist" aria-label="Student lists" className="mb-4 flex border-b border-slate-200">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'enrolled'}
          className={tabClass('enrolled')}
          onClick={() => setTab('enrolled')}
        >
          Enrolled
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'add'}
          className={tabClass('add')}
          onClick={() => setTab('add')}
        >
          Add students
        </button>
      </div>

      <div role="tabpanel">
        {tab === 'enrolled' ? (
          <EnrolledPanel
            key="enrolled"
            subject={subject}
            onChanged={onChanged}
            onNotFound={onNotFound}
          />
        ) : (
          <AddPanel
            key="add"
            subject={subject}
            isTeacher={isTeacher}
            onChanged={onChanged}
            onNotFound={onNotFound}
          />
        )}
      </div>

      <div className="mt-4 flex justify-end">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Modal>
  );
}