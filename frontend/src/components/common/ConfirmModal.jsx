import { useState } from 'react';
import Modal from './Modal.jsx';
import Button from '../ui/Button.jsx';
import FormError from '../forms/FormError.jsx';
import { getApiError } from '../../services/api.js';

// onConfirm must return a promise. If it throws, the error message is shown here.
// On success the parent is expected to close this dialog.
export default function ConfirmModal({
  title,
  message,
  confirmLabel = 'Confirm',
  variant = 'primary',
  onConfirm,
  onClose,
}) {
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setIsBusy(true);
    setError('');

    try {
      await onConfirm();
    } catch (caught) {
      setError(getApiError(caught).message);
      setIsBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose} isBusy={isBusy}>
      <div className="space-y-4">
        <p className="text-sm text-slate-700">{message}</p>

        <FormError message={error} />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isBusy} autoFocus>
            Cancel
          </Button>
          <Button variant={variant} onClick={handleConfirm} isLoading={isBusy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}