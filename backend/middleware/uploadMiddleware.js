const multer = require('multer');
const path = require('path');

const storage = multer.memoryStorage();

const IMAGE_MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

const DOCUMENT_MIME_TYPES = {
  ...IMAGE_MIME_TYPES,
  '.pdf': 'application/pdf'
};

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();

  let allowedTypes;

  // Existing profile pictures: images only
  if (file.fieldname === 'profilePic') {
    allowedTypes = IMAGE_MIME_TYPES;
  }

  // Existing photos: images only
  else if (file.fieldname === 'photos') {
    allowedTypes = IMAGE_MIME_TYPES;
  }

  // New documents: images + PDF
  else if (file.fieldname === 'documents') {
    allowedTypes = DOCUMENT_MIME_TYPES;
  }

  else {
    return cb(new Error(`Unexpected file field: ${file.fieldname}`));
  }

  if (
    allowedTypes[extension] &&
    allowedTypes[extension] === file.mimetype
  ) {
    return cb(null, true);
  }

  cb(
    new Error(
      `Invalid file: ${file.originalname}. Allowed formats: ${
        Object.keys(allowedTypes).join(', ')
      }`
    )
  );
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB per file
    files: 21,
    fields: 30, //this define the maximum count only non-file fields in multipart/form-data request. eg.rmData.append('name', 'Rahul');
    parts: 60 //this define the maximum total count for both normal fields and file fields
  }
});

module.exports = upload;
