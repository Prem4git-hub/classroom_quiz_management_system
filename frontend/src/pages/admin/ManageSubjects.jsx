import { useState } from 'react';
import PageTitle from '../../components/common/PageTitle.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ConfirmModal from '../../components/common/ConfirmModal.jsx';
import SubjectFormModal from '../../components/subjects/SubjectFormModal.jsx';
import SubjectTeachersModal from '../../components/subjects/SubjectTeachersModal.jsx';
import Table from '../../components/ui/Table.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getApiError } from '../../services/api.js';
import { deleteSubject, getSubjects, updateSubject } from '../../services/subjectService.js';
import { formatDate } from '../../utils/formatters.js';
import SubjectStudentsModal from '../../components/subjects/SubjectStudentsModal.jsx';

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'description', label: 'Description' },
  { key: 'status', label: 'Status' },
  { key: 'created', label: 'Created' },
  { key: 'actions', label: 'Actions', className: 'text-right' },
];

const NOTICE_STYLES = {
  success: 'border-green-200 bg-green-50 text-green-700',
  error: 'border-red-200 bg-red-50 text-red-700',
};

const CONFIRM_TEXT = {
  deactivate: (name) => ({
    title: 'Deactivate subject?',
    message: `"${name}" will be hidden from teachers. Nothing is deleted, and you can activate it again at any time.`,
    confirmLabel: 'Deactivate',
    variant: 'primary',
  }),
  delete: (name) => ({
    title: 'Delete subject?',
    message: `"${name}" will be permanently deleted, together with its teacher assignments. This cannot be undone. If you only want to hide it, deactivate it instead.`,
    confirmLabel: 'Delete',
    variant: 'danger',
  }),
};

export default function ManageSubjects() {
  const { data: subjects, error, isLoading, reload } = useApi(getSubjects);

  // null = closed; { subject: null } = add; { subject } = edit
  const [modal, setModal] = useState(null);
  // null = closed; { type: 'deactivate' | 'delete', subject }
  const [confirm, setConfirm] = useState(null);
  // null = closed; the subject whose teachers are being edited
  const [teachersFor, setTeachersFor] = useState(null);
    // null = closed; the subject whose students are being managed
  const [studentsFor, setStudentsFor] = useState(null);
  // null = hidden; { type: 'success' | 'error', text }
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const showSuccess = (text) => setNotice({ type: 'success', text });

  const handleSaved = (saved, action) => {
    setModal(null);
    showSuccess(`Subject "${saved.name}" was ${action}.`);
    reload();
  };

  const handleTeachersSaved = (subject, count) => {
    setTeachersFor(null);
    showSuccess(
      `Teachers for "${subject.name}" were updated (${count} ${count === 1 ? 'teacher' : 'teachers'} assigned).`
    );
  };

  const handleNotFound = () => {
    setModal(null);
    setConfirm(null);
    setTeachersFor(null);
    setStudentsFor(null);
    setNotice({
      type: 'error',
      text: 'That subject no longer exists. The list has been refreshed.',
    });
    reload();
  };

  const activate = async (subject) => {
    setBusyId(subject.id);
    setNotice(null);

    try {
      await updateSubject(subject.id, { isActive: true });
      showSuccess(`Subject "${subject.name}" was activated.`);
      reload();
    } catch (caught) {
      const apiError = getApiError(caught);
      if (apiError.status === 404) {
        handleNotFound();
      } else {
        setNotice({ type: 'error', text: apiError.message });
      }
    } finally {
      setBusyId(null);
    }
  };

  // Runs inside ConfirmModal. Throwing shows the message in the dialog.
  const runConfirmedAction = async () => {
    const { type, subject } = confirm;

    try {
      if (type === 'delete') {
        await deleteSubject(subject.id);
      } else {
        await updateSubject(subject.id, { isActive: false });
      }
    } catch (caught) {
      if (getApiError(caught).status === 404) {
        handleNotFound();
        return;
      }
      throw caught;
    }

    setConfirm(null);
    showSuccess(
      type === 'delete'
        ? `Subject "${subject.name}" was deleted.`
        : `Subject "${subject.name}" was deactivated.`
    );
    reload();
  };

  let subtitle = 'Manage the subjects taught in your school.';
  if (subjects) {
    subtitle = `${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'}`;
  }

  let content;

  if (error) {
    content = <ErrorMessage message={error} onRetry={reload} />;
  } else if (isLoading && !subjects) {
    content = (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" label="Loading subjects..." />
      </div>
    );
  } else if (subjects.length === 0) {
    content = (
      <EmptyState
        title="No subjects yet"
        message="Create the first subject to get started."
        action={<Button onClick={() => setModal({ subject: null })}>Add subject</Button>}
      />
    );
  } else {
    content = (
      <div className={isLoading ? 'opacity-60' : ''}>
        <Table columns={COLUMNS}>
          {subjects.map((subject) => (
            <tr key={subject.id}>
              <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                {subject.name}
              </td>
              <td
                className="max-w-xs truncate px-4 py-3 text-slate-600"
                title={subject.description || undefined}
              >
                {subject.description || '—'}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <Badge variant={subject.isActive ? 'success' : 'neutral'}>
                  {subject.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                {formatDate(subject.createdAt)}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <div className="flex justify-end gap-2">
                  <Button
                    variant="secondary"
                    aria-label={`Manage teachers for ${subject.name}`}
                    onClick={() => setTeachersFor(subject)}
                  >
                    Teachers
                  </Button>

                  <Button
                    variant="secondary"
                    aria-label={`Manage students for ${subject.name}`}
                    onClick={() => setStudentsFor(subject)}
                    >
                    Students
                  </Button>

                  <Button
                    variant="secondary"
                    aria-label={`Edit ${subject.name}`}
                    onClick={() => setModal({ subject })}
                  >
                    Edit
                  </Button>

                  {subject.isActive ? (
                    <Button
                      variant="secondary"
                      aria-label={`Deactivate ${subject.name}`}
                      onClick={() => setConfirm({ type: 'deactivate', subject })}
                    >
                      Deactivate
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      aria-label={`Activate ${subject.name}`}
                      isLoading={busyId === subject.id}
                      onClick={() => activate(subject)}
                    >
                      Activate
                    </Button>
                  )}

                  <Button
                    variant="danger"
                    aria-label={`Delete ${subject.name}`}
                    onClick={() => setConfirm({ type: 'delete', subject })}
                  >
                    Delete
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    );
  }

  return (
    <div>
      <PageTitle
        title="Subjects"
        subtitle={subtitle}
        actions={<Button onClick={() => setModal({ subject: null })}>Add subject</Button>}
      />

      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`mb-4 flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${NOTICE_STYLES[notice.type]}`}
        >
          <p>{notice.text}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
            className="font-medium hover:opacity-70"
          >
            ✕
          </button>
        </div>
      )}

      {content}

      {modal && (
        <SubjectFormModal
          key={modal.subject?.id ?? 'new'}
          subject={modal.subject}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
          onNotFound={handleNotFound}
        />
      )}

      {teachersFor && (
        <SubjectTeachersModal
          key={teachersFor.id}
          subject={teachersFor}
          onClose={() => setTeachersFor(null)}
          onSaved={handleTeachersSaved}
          onNotFound={handleNotFound}
        />
      )}

      {studentsFor && (
        <SubjectStudentsModal
          key={studentsFor.id}
          subject={studentsFor}
          onClose={() => setStudentsFor(null)}
          onNotFound={handleNotFound}
        />
      )}

      {confirm && (
        <ConfirmModal
          key={`${confirm.type}-${confirm.subject.id}`}
          {...CONFIRM_TEXT[confirm.type](confirm.subject.name)}
          onConfirm={runConfirmedAction}
          onClose={() => setConfirm(null)}
        />
      )}
    </div>
  );
}