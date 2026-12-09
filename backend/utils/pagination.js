const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

const getPagination = (query) => {
  const page = Math.max(
    Number.parseInt(query.page, 10) || DEFAULT_PAGE, 1);

  const requestedLimit =
    Number.parseInt(query.limit, 10) || DEFAULT_LIMIT;

  const limit = Math.min(Math.max(requestedLimit, 1), MAX_LIMIT);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

const getPaginationMeta = (page, limit, totalRecords) => {
  const totalPages = Math.ceil(totalRecords / limit);

  return {
    page,
    limit,
    totalRecords,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1
  };
};

module.exports = {
  getPagination,
  getPaginationMeta
};