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

// ---- Phase 3b: student enrolment ----

const MAX_STUDENTS_PER_REQUEST = 100;
const MIN_TEACHER_SEARCH_LENGTH = 2;
const DEFAULT_STUDENT_PAGE_SIZE = 10;
const NOT_ENROLLED_MESSAGE = 'That student is not enrolled in this subject.';

const buildPagination = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});

// Admins may manage any subject. Teachers only subjects assigned to them (and active).
// "actor" is { userId, role } from the verified login.
const loadSubjectForEnrollment = async (id, actor) => {
  if (actor.role !== 'admin' && actor.role !== 'teacher') {
    throw new AppError('You are not authorized to perform this action.', 403);
  }

  if (!isUuid(id)) throw notFound();

  const subject = await subjectRepository.findById(id);
  if (!subject) throw notFound();

  if (actor.role === 'teacher') {
    if (!(await subjectRepository.isTeacherAssigned(id, actor.userId))) {
      throw new AppError('You are not assigned to this subject.', 403);
    }
    if (!subject.isActive) throw notFound();
  }

  return subject;
};

export const listEnrolledStudents = async (id, actor, { search, page, limit } = {}) => {
  await loadSubjectForEnrollment(id, actor);

  const currentPage = page ?? 1;
  const pageSize = limit ?? DEFAULT_STUDENT_PAGE_SIZE;
  const cleanSearch = search?.trim() || undefined;

  const [students, total] = await Promise.all([
    subjectRepository.findEnrolledStudents(id, {
      search: cleanSearch,
      limit: pageSize,
      offset: (currentPage - 1) * pageSize,
    }),
    subjectRepository.countEnrolledStudents(id, { search: cleanSearch }),
  ]);

  return { students, pagination: buildPagination(currentPage, pageSize, total) };
};

// Active students who are not enrolled yet. Teachers must search; admins may browse.
export const listEnrollmentCandidates = async (id, actor, { search, page, limit } = {}) => {
  await loadSubjectForEnrollment(id, actor);

  const currentPage = page ?? 1;
  const pageSize = limit ?? DEFAULT_STUDENT_PAGE_SIZE;
  const cleanSearch = search?.trim() || undefined;

  if (actor.role === 'teacher' && (cleanSearch?.length ?? 0) < MIN_TEACHER_SEARCH_LENGTH) {
    return { students: [], pagination: buildPagination(currentPage, pageSize, 0) };
  }

  const [students, total] = await Promise.all([
    subjectRepository.findEnrollmentCandidates(id, {
      search: cleanSearch,
      limit: pageSize,
      offset: (currentPage - 1) * pageSize,
    }),
    subjectRepository.countEnrollmentCandidates(id, { search: cleanSearch }),
  ]);

  return { students, pagination: buildPagination(currentPage, pageSize, total) };
};

// Enrols a batch of students. Any problem rejects the whole batch.
export const enrollStudents = async (id, actor, studentIds) => {
  await loadSubjectForEnrollment(id, actor);

  if (
    !Array.isArray(studentIds) ||
    studentIds.length === 0 ||
    studentIds.length > MAX_STUDENTS_PER_REQUEST
  ) {
    throw new AppError(
      `studentIds must be a list of 1 to ${MAX_STUDENTS_PER_REQUEST} student ids.`,
      422
    );
  }

  if (!studentIds.every((studentId) => isUuid(studentId))) {
    throw new AppError('Each student id must be a valid id.', 422);
  }

  // Lowercase and remove duplicates (the database returns lowercase ids).
  const uniqueIds = [...new Set(studentIds.map((studentId) => studentId.toLowerCase()))];

  const found = await userRepository.findByIds(uniqueIds);
  const foundById = new Map(found.map((user) => [user.id, user]));

  const problems = [];
  for (const studentId of uniqueIds) {
    const user = foundById.get(studentId);

    if (!user) {
      problems.push(`No user found with id ${studentId}.`);
    } else if (user.role !== 'student') {
      problems.push(`${user.email} is not a student.`);
    } else if (!user.isActive) {
      problems.push(`${user.email} is deactivated and cannot be newly enrolled.`);
    }
  }

  if (problems.length > 0) {
    throw new AppError(
      'Some students could not be enrolled.',
      422,
      problems.map((message) => ({ field: 'studentIds', message }))
    );
  }

  try {
    const added = await subjectRepository.addStudents(id, uniqueIds);
    return { added, requested: uniqueIds.length };
  } catch (error) {
    // The subject or a student was deleted by someone else a moment ago.
    if (error.code === '23503') {
      throw new AppError(
        'The subject or one of the students no longer exists. Please reload and try again.',
        422
      );
    }
    throw error;
  }
};

export const unenrollStudent = async (id, actor, studentId) => {
  await loadSubjectForEnrollment(id, actor);

  if (!isUuid(studentId)) throw new AppError(NOT_ENROLLED_MESSAGE, 404);

  const removed = await subjectRepository.removeStudent(id, studentId.toLowerCase());
  if (!removed) throw new AppError(NOT_ENROLLED_MESSAGE, 404);
};

// A teacher's active assigned subjects, each with its number of enrolled students.
export const listMySubjects = async (actor) => {
  const assigned = await subjectRepository.findAssignedToTeacher(actor.userId, { activeOnly: true });

  return Promise.all(
    assigned.map(async (subject) => ({
      ...subject,
      studentCount: await subjectRepository.countEnrolledStudents(subject.id),
    }))
  );
};