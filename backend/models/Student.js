const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  course: {
    type: String,
    enum: ['MCA', 'MBA', 'BCA', 'BBA'],
    required: true,
    uppercase: true
  },
  batchYear: {
    type: Number,
    required: true,
    min: 1900, 
    max: new Date().getFullYear() 
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'graduated'],
    default: 'active'
  }
}, { _id: false });

const documentSchema = new mongoose.Schema({
  originalName: {
    type: String,
    required: true,
    trim: true
  },
  url: {
    type: String,
    required: true
  },
  publicId: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  format: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  resourceType: {
    type: String,
    enum: ['image', 'raw'],
    default: 'image'
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  }
});

const studentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  rollNo: {
    type: String,
    required: true,
    unique: true
  },
  enrollmentNo: {
    type: String,
    unique: true,
    sparse: true
  },
  courses: [courseSchema], // multiple courses for same student
  dob: { type: Date },
  gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male', required: true },
  phone: { type: String },
  address: {
    street: String,
    city: String,
    state: String,
    zip: String
  },
  guardianName: { type: String },
  guardianContact: { type: String },
  //we can remove photos field later, cos we're using documents field now 
  photos: [{ type: String }],
  documents: {
    type: [documentSchema],
    default: []
  },
  createdBy: {
    type: String,
    required: true
  },
  updatedBy: {
    type: String,
    required: true
  }
}, { timestamps: true });

module.exports = mongoose.model('Student', studentSchema);
