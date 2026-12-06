import * as subjectService from '../services/subjectService.js';
import { sendSuccess } from '../utils/responseHelper.js';

export const listSubjects = async (req, res) => {
  const subjects = await subjectService.listSubjects({ role: req.user.role });

  return sendSuccess(res, {
    message: 'Subjects retrieved successfully',
    data: { subjects },
  });
};

export const getSubject = async (req, res) => {
  const subject = await subjectService.getSubject(req.params.id, { role: req.user.role });

  return sendSuccess(res, {
    message: 'Subject retrieved successfully',
    data: { subject },
  });
};

export const createSubject = async (req, res) => {
  const { name, description } = req.body;

  const subject = await subjectService.createSubject(
    { name, description },
    { createdBy: req.user.userId }
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Subject created successfully',
    data: { subject },
  });
};

export const updateSubject = async (req, res) => {
  const { name, description, isActive } = req.body;

  const subject = await subjectService.updateSubject(req.params.id, {
    name,
    description,
    isActive,
  });

  return sendSuccess(res, {
    message: 'Subject updated successfully',
    data: { subject },
  });
};

export const deleteSubject = async (req, res) => {
  await subjectService.deleteSubject(req.params.id);

  return sendSuccess(res, { message: 'Subject deleted successfully' });
};


export const getSubjectTeachers = async (req, res) => {
  const teachers = await subjectService.getSubjectTeachers(req.params.id);

  return sendSuccess(res, {
    message: 'Subject teachers retrieved successfully',
    data: { teachers },
  });
};

export const setSubjectTeachers = async (req, res) => {
  const teachers = await subjectService.setSubjectTeachers(req.params.id, req.body.teacherIds);

  return sendSuccess(res, {
    message: 'Subject teachers updated successfully',
    data: { teachers },
  });
};

// ---- Phase 3b: student enrolment ----

const actorOf = (req) => ({ userId: req.user.userId, role: req.user.role });
const toNumber = (value) => (value === undefined ? undefined : Number(value));

export const listMySubjects = async (req, res) => {
  const subjects = await subjectService.listMySubjects(actorOf(req));

  return sendSuccess(res, {
    message: 'Your subjects retrieved successfully',
    data: { subjects },
  });
};

export const listEnrolledStudents = async (req, res) => {
  const { search, page, limit } = req.query;

  const result = await subjectService.listEnrolledStudents(req.params.id, actorOf(req), {
    search,
    page: toNumber(page),
    limit: toNumber(limit),
  });

  return sendSuccess(res, {
    message: 'Enrolled students retrieved successfully',
    data: result, // { students, pagination }
  });
};

export const listEnrollmentCandidates = async (req, res) => {
  const { search, page, limit } = req.query;

  const result = await subjectService.listEnrollmentCandidates(req.params.id, actorOf(req), {
    search,
    page: toNumber(page),
    limit: toNumber(limit),
  });

  return sendSuccess(res, {
    message: 'Students available for enrolment retrieved successfully',
    data: result, // { students, pagination }
  });
};

export const enrollStudents = async (req, res) => {
  const result = await subjectService.enrollStudents(
    req.params.id,
    actorOf(req),
    req.body.studentIds
  );

  return sendSuccess(res, {
    message:
      result.added === 0
        ? 'No new students were enrolled. They are already enrolled.'
        : `${result.added} ${result.added === 1 ? 'student was' : 'students were'} enrolled.`,
    data: result, // { added, requested }
  });
};

export const unenrollStudent = async (req, res) => {
  await subjectService.unenrollStudent(req.params.id, actorOf(req), req.params.studentId);

  return sendSuccess(res, { message: 'Student removed from the subject' });
};