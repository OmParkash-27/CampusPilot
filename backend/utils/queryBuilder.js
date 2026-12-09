
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Creates a case-insensitive regex from user search text.
const createSearchRegex = (value) => {
  const search = String(value || '').trim();
  return search ? new RegExp(escapeRegex(search), 'i') : null;
};

// Allows sorting only by fields approved by the calling module.
const buildSortObject = (sortBy, sortOrder, allowedFields, defaultField) => {
  const field = allowedFields.includes(sortBy) ? sortBy : defaultField;
  const order = sortOrder === 'desc' ? -1 : 1;

  return { [field]: order, _id: 1 };
};

module.exports = {
  createSearchRegex,
  buildSortObject
};
