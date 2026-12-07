
const Student = require('../models/Student');
const {getPagination, getPaginationMeta} = require('../utils/pagination');
const {
  buildStudentFilter,
  buildStudentSort
} = require('../utils/studentQueryHelper');

// Fetches students with populated user data and query options.
const getStudents = async (query) => {
  const { page, limit, skip } = getPagination(query);
  const filter = buildStudentFilter(query);
  const sort = buildStudentSort(query);

  const [result] = await Student.aggregate([
    {
      $lookup: {
        from: 'users',
        localField: 'user',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    { $match: filter },
    {
      $facet: {
        metadata: [
          { $count: 'totalRecords' }
        ],
        data: [
          { $sort: sort },
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              'user.password': 0,
              'user.refreshTokens': 0
            }
          }
        ]
      }
    }
  ]).allowDiskUse(true);

  const totalRecords = result.metadata[0]?.totalRecords || 0;

  return {
    data: result.data,
    pagination: getPaginationMeta(page, limit, totalRecords)
  };
};

module.exports = {
  getStudents
};
