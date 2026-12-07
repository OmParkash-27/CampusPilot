const User = require('../models/User');
const { getPagination, getPaginationMeta} = require('../utils/pagination');
const {createSearchRegex, buildSortObject} = require('../utils/queryBuilder');

const USER_SORT_FIELDS = [
  'name',
  'email',
  'role',
  'status',
  'createdAt',
  'updatedAt'
];

const ALLOWED_ROLES = ['admin', 'editor', 'teacher', 'student'];
// Fetches users with pagination, search and sorting.
const getUsers = async (query) => {
  const { page, limit, skip } = getPagination(query);
  const filter = {};
  const andConditions = [];

  const searchRegex = createSearchRegex(query.search);

  if (searchRegex) {
    andConditions.push({
      $or: [
        { name: searchRegex },
        { email: searchRegex },
        { role: searchRegex }
      ]
    });
  }

  if (ALLOWED_ROLES.includes(query.role)) {
    filter.role = query.role;
  }

  if (query.status === 'active') {
    filter.status = true;
    filter.permanentlyBlocked = false;
  }

  if (query.status === 'inactive') {
    andConditions.push({
      $or: [
        { status: false },
        { permanentlyBlocked: true }
      ]
    });
  }

  if (andConditions.length) {
    filter.$and = andConditions;
  }

  const sort = buildSortObject(
    query.sortBy,
    query.sortOrder,
    USER_SORT_FIELDS,
    'createdAt'
  );

  const [data, totalRecords] = await Promise.all([
    User.find(filter)
      .select('-password -refreshTokens -permanentlyBlocked -loginAttempts -lockUntil')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter)
  ]);

  return {
    data,
    pagination: getPaginationMeta(page, limit, totalRecords)
  };
};

module.exports = { getUsers };
