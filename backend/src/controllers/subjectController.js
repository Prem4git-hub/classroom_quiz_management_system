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