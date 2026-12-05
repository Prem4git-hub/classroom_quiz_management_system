import { useCallback, useState } from 'react';
import PageTitle from '../common/PageTitle.jsx';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import ErrorMessage from '../common/ErrorMessage.jsx';
import EmptyState from '../common/EmptyState.jsx';
import ConfirmModal from '../common/ConfirmModal.jsx';
import Pagination from '../common/Pagination.jsx';
import FormInput from '../forms/FormInput.jsx';
import FormSelect from '../forms/FormSelect.jsx';
import UserFormModal from './UserFormModal.jsx';
import Table from '../ui/Table.jsx';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useDebounce } from '../../hooks/useDebounce.js';
import { getApiError } from '../../services/api.js';
import { deleteUser, getUsers, setUserStatus } from '../../services/userService.js';
import { formatDate } from '../../utils/formatters.js';

const PAGE_SIZE = 10;

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'status', label: 'Status' },
  { key: 'created', label: 'Created' },
  { key: 'actions', label: 'Actions', className: 'text-right' },
];

const NOTICE_STYLES = {
  success: 'border-green-200 bg-green-50 text-green-700',
  error: 'border-red-200 bg-red-50 text-red-700',
};

const fullName = (user) => `${user.firstName} ${user.lastName}`.trim();

const CONFIRM_TEXT = {
  deactivate: (name) => ({
    title: 'Deactivate account?',
    message: `"${name}" will no longer be able to log in, and any session they have open ends immediately. Nothing is deleted, and you can activate the account again at any time.`,
    confirmLabel: 'Deactivate',
    variant: 'primary',
  }),
  delete: (name) => ({
    title: 'Delete account?',
    message: `"${name}" will be permanently deleted. This cannot be undone. Accounts with related records cannot be deleted; deactivate those instead.`,
    confirmLabel: 'Delete',
    variant: 'danger',
  }),
};

export default function UsersManager({ role, title, singular, plural }) {
  const [searchText, setSearchText] = useState('');
  const [status, setStatus] = useState('all'); // all | active | inactive
  const [pageState, setPageState] = useState({ key: '', page: 1 });

  // null = closed; { user: null } = add; { user } = edit
  const [modal, setModal] = useState(null);
  // null = closed; { type: 'deactivate' | 'delete', user }
  const [confirm, setConfirm] = useState(null);
  // null = hidden; { type: 'success' | 'error', text }
  const [notice, setNotice] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const search = useDebounce(searchText.trim());

  // The page number only counts for the filters it was chosen under: new filters mean page 1.
  const filterKey = `${search}|${status}`;
  const page = pageState.key === filterKey ? pageState.page : 1;
  const goToPage = (next) => setPageState({ key: filterKey, page: next });

  const fetchUsers = useCallback(
    () =>
      getUsers({
        role,
        search,
        active: status === 'all' ? undefined : status === 'active',
        page,
        limit: PAGE_SIZE,
      }),
    [role, search, status, page]
  );

  const { data, error, isLoading, reload } = useApi(fetchUsers);

  const hasFilters = Boolean(searchText.trim()) || status !== 'all';

  const clearFilters = () => {
    setSearchText('');
    setStatus('all');
  };

  const showSuccess = (text) => setNotice({ type: 'success', text });

  const handleSaved = (saved, action) => {
    setModal(null);
    showSuccess(`Account for "${fullName(saved)}" was ${action}.`);
    reload();
  };

  const handleNotFound = () => {
    setModal(null);
    setConfirm(null);
    setNotice({
      type: 'error',
      text: `That ${singular} no longer exists. The list has been refreshed.`,
    });
    reload();
  };

  const activate = async (user) => {
    setBusyId(user.id);
    setNotice(null);

    try {
      await setUserStatus(user.id, true);
      showSuccess(`Account for "${fullName(user)}" was activated.`);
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
    const { type, user } = confirm;

    try {
      if (type === 'delete') {
        await deleteUser(user.id);
      } else {
        await setUserStatus(user.id, false);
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
        ? `Account for "${fullName(user)}" was deleted.`
        : `Account for "${fullName(user)}" was deactivated.`
    );

    // Deleted the only row on a later page: step back instead of showing an empty page.
    if (type === 'delete' && page > 1 && data?.users.length === 1) {
      goToPage(page - 1);
    } else {
      reload();
    }
  };

  const total = data?.pagination?.total;
  let subtitle = `Manage ${plural}.`;
  if (total !== undefined) {
    subtitle = `${total} ${total === 1 ? singular : plural}`;
  }

  let content;

  if (error) {
    content = <ErrorMessage message={error} onRetry={reload} />;
  } else if (isLoading && !data) {
    content = (
      <div className="flex justify-center py-16">
        <LoadingSpinner size="lg" label={`Loading ${plural}...`} />
      </div>
    );
  } else if (data.users.length === 0 && page > 1) {
    content = (
      <EmptyState
        title="No more results"
        message="This page no longer has any entries."
        action={
          <Button variant="secondary" onClick={() => goToPage(1)}>
            Back to first page
          </Button>
        }
      />
    );
  } else if (data.users.length === 0 && hasFilters) {
    content = (
      <EmptyState
        title={`No ${plural} match your search`}
        message="Try a different search or filter."
        action={
          <Button variant="secondary" onClick={clearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  } else if (data.users.length === 0) {
    content = (
      <EmptyState
        title={`No ${plural} yet`}
        message={`Add the first ${singular} to get started.`}
        action={<Button onClick={() => setModal({ user: null })}>Add {singular}</Button>}
      />
    );
  } else {
    const { pagination } = data;

    content = (
      <>
        <div className={isLoading ? 'opacity-60' : ''}>
          <Table columns={COLUMNS}>
            {data.users.map((user) => (
              <tr key={user.id}>
                <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                  {fullName(user)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{user.email}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <Badge variant={user.isActive ? 'success' : 'neutral'}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                  {formatDate(user.createdAt)}
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="secondary"
                      aria-label={`Edit ${fullName(user)}`}
                      onClick={() => setModal({ user })}
                    >
                      Edit
                    </Button>

                    {user.isActive ? (
                      <Button
                        variant="secondary"
                        aria-label={`Deactivate ${fullName(user)}`}
                        onClick={() => setConfirm({ type: 'deactivate', user })}
                      >
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        aria-label={`Activate ${fullName(user)}`}
                        isLoading={busyId === user.id}
                        onClick={() => activate(user)}
                      >
                        Activate
                      </Button>
                    )}

                    <Button
                      variant="danger"
                      aria-label={`Delete ${fullName(user)}`}
                      onClick={() => setConfirm({ type: 'delete', user })}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={goToPage}
          disabled={isLoading}
        />
      </>
    );
  }

  return (
    <div>
      <PageTitle
        title={title}
        subtitle={subtitle}
        actions={<Button onClick={() => setModal({ user: null })}>Add {singular}</Button>}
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

      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_12rem]">
        <FormInput
          id={`${role}-search`}
          label="Search"
          type="search"
          placeholder="Name or email"
          autoComplete="off"
          maxLength={100}
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
        />
        <FormSelect
          id={`${role}-status`}
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </FormSelect>
      </div>

      {content}

      {modal && (
        <UserFormModal
          key={modal.user?.id ?? 'new'}
          role={role}
          roleLabel={singular}
          user={modal.user}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
          onNotFound={handleNotFound}
        />
      )}

      {confirm && (
        <ConfirmModal
          key={`${confirm.type}-${confirm.user.id}`}
          {...CONFIRM_TEXT[confirm.type](fullName(confirm.user))}
          onConfirm={runConfirmedAction}
          onClose={() => setConfirm(null)}
        />
      )}
    </div>
  );
}