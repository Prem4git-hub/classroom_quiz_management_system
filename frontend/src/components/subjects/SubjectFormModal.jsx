import { useState } from 'react';
import Modal from '../common/Modal.jsx';
import FormInput from '../forms/FormInput.jsx';
import FormTextarea from '../forms/FormTextarea.jsx';
import FormError from '../forms/FormError.jsx';
import Button from '../ui/Button.jsx';
import { createSubject, updateSubject } from '../../services/subjectService.js';
import { getApiError } from '../../services/api.js';
import { validateSubjectForm } from '../../utils/validators.js';

const SERVER_FIELDS = ['name', 'description'];

export default function SubjectFormModal({ subject, onClose, onSaved, onNotFound }) {
  const isEdit = Boolean(subject);

  const [values, setValues] = useState({
    name: subject?.name ?? '',
    description: subject?.description ?? '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: '' }));
    setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateSubjectForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const name = values.name.trim();
    const description = values.description.trim();

    // On edit, send only what changed. Nothing changed means nothing to save.
    const changes = {};
    if (isEdit) {
      if (name !== subject.name) changes.name = name;
      if (description !== (subject.description ?? '')) changes.description = description;

      if (Object.keys(changes).length === 0) {
        onClose();
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const saved = isEdit
        ? await updateSubject(subject.id, changes)
        : await createSubject({ name, description });

      onSaved(saved, isEdit ? 'updated' : 'created');
    } catch (error) {
      const apiError = getApiError(error);

      if (apiError.status === 404 && isEdit) {
        onNotFound();
        return;
      }

      if (apiError.status === 409) {
        setErrors({ name: apiError.message });
      } else if (apiError.status === 422 && apiError.errors.length > 0) {
        const fieldErrors = {};
        apiError.errors.forEach(({ field, message }) => {
          if (SERVER_FIELDS.includes(field) && !fieldErrors[field]) {
            fieldErrors[field] = message;
          }
        });
        setErrors(fieldErrors);
        if (Object.keys(fieldErrors).length === 0) setFormError(apiError.message);
      } else {
        setFormError(apiError.message);
      }

      setIsSubmitting(false);
    }
  };

  return (
    <Modal title={isEdit ? 'Edit subject' : 'Add subject'} onClose={onClose} isBusy={isSubmitting}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />

        <FormInput
          id="subject-name"
          name="name"
          label="Name"
          autoFocus
          autoComplete="off"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          disabled={isSubmitting}
        />

        <FormTextarea
          id="subject-description"
          name="description"
          label="Description (optional)"
          value={values.description}
          onChange={handleChange}
          error={errors.description}
          disabled={isSubmitting}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {isEdit ? 'Save changes' : 'Create subject'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}