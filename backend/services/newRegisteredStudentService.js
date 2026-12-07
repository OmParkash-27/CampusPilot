const Student = require('../models/Student');
const User = require('../models/User');
const { getPagination, getPaginationMeta} = require('../utils/pagination');
const {createSearchRegex, buildSortObject} = require('../utils/queryBuilder');

const NEW_REGISTERED_SORT_FIELDS = [
  'name',
  'email',
  'createdAt',
  'updatedAt'
];

const getNewRegisteredStudents = async (query) => {
  const { page, limit, skip } = getPagination(query);

  const linkedStudentUserIds = await Student.find()
    .distinct('user');

  const filter = {
    role: 'student',
    _id: { $nin: linkedStudentUserIds }
  };

  const searchRegex = createSearchRegex(query.search);

  if (searchRegex) {
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex }
    ];
  }

  const sort = buildSortObject(query.sortBy, query.sortOrder, NEW_REGISTERED_SORT_FIELDS, 'createdAt');

  const [data, totalRecords] = await Promise.all([
    User.find(filter)
      .select('-password -refreshTokens')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter)
  ]);

  return {
    data,
    pagination: getPaginationMeta( page, limit, totalRecords)
  };
};

module.exports = {
  getNewRegisteredStudents
};