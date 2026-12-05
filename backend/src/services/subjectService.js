import * as subjectRepository from '../repositories/subjectRepository.js';
import { AppError } from '../utils/AppError.js';
import { isUuid } from '../utils/isUuid.js';
import * as userRepository from '../repositories/userRepository.js';

const notFound = () => new AppError('Subject not found.', 404);
const duplicateName = () => new AppError('A subject with this name already exists.', 409);

const cleanName = (name) => String(name).trim();

const cleanDescription = (description) => {
  if (description === null || description === undefined) return null;
  const trimmed = String(description).trim();
  return trimmed === '' ? null : trimmed;
};

// Only admins may see deactivated subjects.
const canSeeInactive = (role) => role === 'admin';

export const listSubjects = async ({ role }) => {
  return subjectRepository.findAll({ activeOnly: !canSeeInactive(role) });
};

export const getSubject = async (id, { role }) => {
  if (!isUuid(id)) throw notFound();

  const subject = await subjectRepository.findById(id);

  if (!subject || (!subject.isActive && !canSeeInactive(role))) {
    throw notFound();
  }

  return subject;
};

export const createSubject = async ({ name, description }, { createdBy }) => {
  const cleanedName = cleanName(name);

  if (await subjectRepository.findByName(cleanedName)) {
    throw duplicateName();
  }

  try {
    return await subjectRepository.create({
      name: cleanedName,
      description: cleanDescription(description),
      createdBy,
    });
  } catch (error) {
    // Two admins saving the same name at the same moment: the database index wins.
    if (error.code === '23505') throw duplicateName();
    throw error;
  }
};

// Fields left out (undefined) keep their current value.
export const updateSubject = async (id, { name, description, isActive }) => {
  if (!isUuid(id)) throw notFound();

  const existing = await subjectRepository.findById(id);
  if (!existing) throw notFound();

  const nextName = name === undefined ? existing.name : cleanName(name);

  const sameNameSubject = await subjectRepository.findByName(nextName);
  if (sameNameSubject && sameNameSubject.id !== id) {
    throw duplicateName();
  }

  try {
    const updated = await subjectRepository.update(id, {
      name: nextName,
      description: description === undefined ? existing.description : cleanDescription(description),
      isActive: isActive === undefined ? existing.isActive : Boolean(isActive),
    });

    if (!updated) throw notFound(); // deleted by someone else a moment ago
    return updated;
  } catch (error) {
    if (error.code === '23505') throw duplicateName();
    throw error;
  }
};

export const deleteSubject = async (id) => {
  if (!isUuid(id)) throw notFound();

  let removed;

  try {
    removed = await subjectRepository.remove(id);
  } catch (error) {
    // 23503 = other records still point at this subject (tests, teacher assignments).
    if (error.code === '23503') {
      throw new AppError(
        'This subject is in use and cannot be deleted. Deactivate it instead.',
        409
      );
    }
    throw error;
  }

  if (!removed) throw notFound();
};


const MAX_TEACHERS_PER_SUBJECT = 200;

export const getSubjectTeachers = async (id) => {
  if (!isUuid(id)) throw notFound();

  const subject = await subjectRepository.findById(id);
  if (!subject) throw notFound();

  return subjectRepository.findTeachers(id);
};

// Replaces the subject's whole teacher list. Any problem rejects the whole request.
export const setSubjectTeachers = async (id, teacherIds) => {
  if (!isUuid(id)) throw notFound();

  const subject = await subjectRepository.findById(id);
  if (!subject) throw notFound();

  if (!Array.isArray(teacherIds) || teacherIds.length > MAX_TEACHERS_PER_SUBJECT) {
    throw new AppError('teacherIds must be a list of teacher ids.', 422);
  }

  // Lowercase and remove duplicates (the database returns lowercase ids).
  const uniqueIds = [...new Set(teacherIds.map((teacherId) => String(teacherId).toLowerCase()))];

  const users = await userRepository.findByIds(uniqueIds);
  const usersById = new Map(users.map((user) => [user.id, user]));

  const currentTeachers = await subjectRepository.findTeachers(id);
  const currentIds = new Set(currentTeachers.map((teacher) => teacher.id));

  const problems = [];
  for (const teacherId of uniqueIds) {
    const user = usersById.get(teacherId);

    if (!user) {
      problems.push(`No user found with id ${teacherId}.`);
    } else if (user.role !== 'teacher') {
      problems.push(`${user.email} is not a teacher.`);
    } else if (!user.isActive && !currentIds.has(teacherId)) {
      problems.push(`${user.email} is deactivated and cannot be newly assigned.`);
    }
  }

  if (problems.length > 0) {
    throw new AppError(
      'Some teachers could not be assigned.',
      422,
      problems.map((message) => ({ field: 'teacherIds', message }))
    );
  }

  try {
    await subjectRepository.setTeachers(id, uniqueIds);
  } catch (error) {
    // The subject or a teacher was deleted by someone else a moment ago.
    if (error.code === '23503') {
      throw new AppError(
        'The subject or one of the teachers no longer exists. Please reload and try again.',
        422
      );
    }
    throw error;
  }

  return subjectRepository.findTeachers(id);
};