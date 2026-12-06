import { useState } from 'react';
import PageTitle from '../../components/common/PageTitle.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import ErrorMessage from '../../components/common/ErrorMessage.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import SubjectStudentsModal from '../../components/subjects/SubjectStudentsModal.jsx';
import Table from '../../components/ui/Table.jsx';
import Button from '../../components/ui/Button.jsx';
import { useApi } from '../../hooks/useApi.js';
import { getMySubjects } from '../../services/subjectService.js';

const COLUMNS = [
  { key: 'name', label: 'Subject' },
  { key: 'description', label: 'Description' },
  { key: 'students', label: 'Students' },
  { key: 'actions', label: 'Actions', className: 'text-right' },
];

export default function MySubjects() {
  const { data: subjects, error, isLoading, reload } = useApi(getMySubjects);

  const [studentsFor, setStudentsFor] = useState(null);
  const [notice, setNotice] = useState('');

  const handleNotFound = () => {
    setStudentsFor(null);
    setNotice('That subject is no longer available to you. The list has been refreshed.');
    reload();
  };

  let subtitle = 'The subjects assigned to you.';
  if (subjects) {
    subtitle = `${subjects.length} ${subjects.length === 1 ? 'subject' : 'subjects'}`;
  }

  let content;

  if (error) {
    content = <ErrorMessage message={error} onRetry={reload} />;
  } else if (isLoading && !subjects) {
    content = (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" label="Loading your subjects..." />
      </div>
    );
  } else if (subjects.length === 0) {
    content = (
      <EmptyState
        title="No subjects yet"
        message="You have no active subjects. An administrator assigns subjects to teachers."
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
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                {subject.studentCount} {subject.studentCount === 1 ? 'student' : 'students'}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <Button
                  variant="secondary"
                  aria-label={`Manage students for ${subject.name}`}
                  onClick={() => setStudentsFor(subject)}
                >
                  Students
                </Button>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    );
  }

  return (
    <div>
      <PageTitle title="My subjects" subtitle={subtitle} />

      {notice && (
        <div
          role="alert"
          className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <p>{notice}</p>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss message"
            className="font-medium hover:opacity-70"
          >
            ✕
          </button>
        </div>
      )}

      {content}

      {studentsFor && (
        <SubjectStudentsModal
          key={studentsFor.id}
          subject={studentsFor}
          onClose={() => setStudentsFor(null)}
          onNotFound={handleNotFound}
          onChanged={reload}
        />
      )}
    </div>
  );
}