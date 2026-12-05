import { useCallback, useState } from 'react';
import Modal from '../common/Modal.jsx';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getApiError } from '../../services/api.js';
import { listTeachers } from '../../services/userService.js';
import { getSubjectTeachers, setSubjectTeachers } from '../../services/subjectService.js';

const fullName = (person) => `${person.firstName} ${person.lastName}`.trim();

// Active teachers, plus any deactivated teacher who is already assigned (so they can be removed).
const buildOptions = (allTeachers, assignedTeachers) => {
  const assignedIds = new Set(assignedTeachers.map((teacher) => teacher.id));
  const byId = new Map();

  allTeachers.forEach((teacher) => {
    if (teacher.isActive || assignedIds.has(teacher.id)) byId.set(teacher.id, teacher);
  });

  // Safety net: an assigned person who is somehow missing from the teacher list.
  assignedTeachers.forEach((teacher) => {
    if (!byId.has(teacher.id)) byId.set(teacher.id, teacher);
  });

  return [...byId.values()].sort((a, b) => fullName(a).localeCompare(fullName(b)));
};

function TeacherChecklist({ subject, options, assignedIds, onClose, onSaved, onNotFound, onSavingChange }) {
  const [initial] = useState(() => new Set(assignedIds));
  const [selected, setSelected] = useState(() => new Set(assignedIds));
  const [error, setError] = useState('');
  const [problems, setProblems] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  const toggle = (id) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
    setError('');
    setProblems([]);
  };

  const hasChanges =
    selected.size !== initial.size || [...selected].some((id) => !initial.has(id));

  const handleSave = async () => {
    if (!hasChanges) {
      onClose();
      return;
    }

    setIsSaving(true);
    onSavingChange(true);
    setError('');
    setProblems([]);

    try {
      await setSubjectTeachers(subject.id, [...selected]);
      onSaved(subject, selected.size);
    } catch (caught) {
      const apiError = getApiError(caught);

      if (apiError.status === 404) {
        onNotFound();
        return;
      }

      setError(apiError.message);
      setProblems(apiError.errors.map((item) => item.message));
      setIsSaving(false);
      onSavingChange(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Choose the teachers who teach this subject. {selected.size} selected.
      </p>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p>{error}</p>
          {problems.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {options.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-sm text-slate-600">
          There are no teachers yet. Create teacher accounts first, then assign them here.
        </p>
      ) : (
        <fieldset>
          <legend className="sr-only">Teachers</legend>
          <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
            {options.map((teacher) => (
              <li key={teacher.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={selected.has(teacher.id)}
                    onChange={() => toggle(teacher.id)}
                    disabled={isSaving}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-slate-900">
                      {fullName(teacher)}
                      {!teacher.isActive && (
                        <span className="ml-2 align-middle">
                          <Badge variant="warning">Deactivated</Badge>
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-slate-500">{teacher.email}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose} disabled={isSaving}>
          Cancel
        </Button>
        <Button onClick={handleSave} isLoading={isSaving}>
          Save
        </Button>
      </div>
    </div>
  );
}

export default function SubjectTeachersModal({ subject, onClose, onSaved, onNotFound }) {
  const [isSaving, setIsSaving] = useState(false);

  const fetchData = useCallback(
    () => Promise.all([listTeachers(), getSubjectTeachers(subject.id)]),
    [subject.id]
  );
  const { data, error, isLoading, reload } = useApi(fetchData);

  let body;

  if (error) {
    body = (
      <div className="space-y-4">
        <ErrorMessage message={error} onRetry={reload} />
        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    );
  } else if (isLoading || !data) {
    body = (
      <div className="flex justify-center py-10">
        <LoadingSpinner size="lg" label="Loading teachers..." />
      </div>
    );
  } else {
    const [allTeachers, assignedTeachers] = data;

    body = (
      <TeacherChecklist
        subject={subject}
        options={buildOptions(allTeachers, assignedTeachers)}
        assignedIds={assignedTeachers.map((teacher) => teacher.id)}
        onClose={onClose}
        onSaved={onSaved}
        onNotFound={onNotFound}
        onSavingChange={setIsSaving}
      />
    );
  }

  return (
    <Modal title={`Teachers: ${subject.name}`} onClose={onClose} isBusy={isSaving}>
      {body}
    </Modal>
  );
}