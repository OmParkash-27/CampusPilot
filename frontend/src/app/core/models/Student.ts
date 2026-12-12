// src/app/core/models/Student.ts
import { User } from './User';

export interface Course {
  course: 'MCA' | 'MBA' | 'BCA' | 'BBA';
  batchYear: number;
  status: 'active' | 'inactive' | 'graduated';
}

export interface Address {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
}

/** Structured document stored in the `documents` subdocument array (new uploads). */
export interface StudentDocument {
  _id?: string;
  originalName: string;
  url: string;
  publicId: string;
  mimeType: string;
  format: string;
  size: number;
  resourceType: 'image' | 'raw';
  uploadedAt?: string | Date;
}

export interface Student {
  _id?: string;
  user: User;
  rollNo: string;
  enrollmentNo?: string;
  courses: Course[];
  dob?: Date | null | string | '';
  gender?: 'Male' | 'Female' | 'Other';
  phone?: string;
  address?: Address;
  guardianName?: string;
  guardianContact?: string;
  /** Legacy image-only URLs (kept for backward compatibility). */
  photos?: string[];
  /** Structured documents: images and PDFs with metadata. */
  documents?: StudentDocument[];
}
