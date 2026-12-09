
const {
  createSearchRegex,
  buildSortObject
} = require('./queryBuilder');

const STUDENT_SEARCH_FIELDS = [
  'rollNo',
  'enrollmentNo',
  'phone',
  'user.name',
  'user.email'
];

const STUDENT_SORT_FIELDS = [
  'rollNo',
  'enrollmentNo',
  'phone',
  'dob',
  'gender',
  'createdAt',
  'updatedAt',
  'createdBy',
  'updatedBy',
  'user.name',
  'user.email'
];

const buildStudentFilter = (query) => {
  const filter = {};
  const searchRegex = createSearchRegex(query.search);

  if (searchRegex) {
    filter.$or = STUDENT_SEARCH_FIELDS.map((field) => ({
      [field]: searchRegex
    }));
  }

  if (['Male', 'Female', 'Other'].includes(query.gender)) {
    filter.gender = query.gender;
  }

  if (query.course || query.courseStatus) {
    filter.courses = {
      $elemMatch: {
        ...(query.course && {
          course: query.course.toUpperCase()
        }),
        ...(query.courseStatus && {
          status: query.courseStatus
        })
      }
    };
  }

  return filter;
};

const buildStudentSort = (query) => {
  return buildSortObject(
    query.sortBy,
    query.sortOrder,
    STUDENT_SORT_FIELDS,
    'createdAt'
  );
};

module.exports = {
  buildStudentFilter,
  buildStudentSort
};
