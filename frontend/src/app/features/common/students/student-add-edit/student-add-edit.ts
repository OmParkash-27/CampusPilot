import { Component, Input, OnInit, Output, EventEmitter, signal, effect } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { User } from '../../../../core/models/User';
import { Student, StudentDocument } from '../../../../core/models/Student';
import { StudentService } from '../student.service';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { FileUploadModule } from 'primeng/fileupload';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../admin/users/user.service';
import { extractYear, fromUTCDate, normalizeCourses, toUTCDate } from '../../../../utils/date';
import { BaseService } from '../../../../core/services/shared/base.service';
import { AuthService } from '../../../../core/services/auth/auth.service';

@Component({
  selector: 'app-student-add-edit',
  templateUrl: './student-add-edit.html',
  styleUrls: ['./student-add-edit.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CardModule,
    InputTextModule,
    ButtonModule,
    DatePickerModule,
    SelectModule,
    FileUploadModule
  ],
})
export class AddEditStudent extends BaseService<Student> implements OnInit {

  studentForm!: FormGroup;
  isEditMode = false;
  isPartialAdd = signal(false);
  previewUrl = signal<string | null>(null);

  // Legacy image-only photos from DB (photos[])
  photoPreviews: string[] = [];
  photosRemoveUrls: string[] = [];

  // Structured documents from DB (documents[])
  existingDocuments: StudentDocument[] = [];
  documentsToDelete: string[] = []; // _id strings of documents to delete

  // New files selected in the UI but not yet sent
  selectedDocuments: File[] = [];

  minDateBatch: Date = new Date(1990, 0, 1);
  maxDateBatch: Date = new Date();

  userData?: User;
  studentData?: Student;

  formEffect = effect(() => {
    if (this.isPartialAdd()) {
      this.studentForm.get('name')?.disable({ emitEvent: false });
      this.studentForm.get('email')?.disable({ emitEvent: false });
    } else {
      this.studentForm.get('name')?.enable({ emitEvent: false });
      this.studentForm.get('email')?.enable({ emitEvent: false });
    }
  });

  coursesList = [
    { label: 'MCA', value: 'MCA' },
    { label: 'MBA', value: 'MBA' },
    { label: 'BCA', value: 'BCA' },
    { label: 'BBA', value: 'BBA' }
  ];

  statusList = [
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' },
    { label: 'Graduated', value: 'graduated' }
  ];

  genderList = [
    { label: 'Male', value: 'Male' },
    { label: 'Female', value: 'Female' },
    { label: 'Other', value: 'Other' }
  ];

  constructor(
    private fb: FormBuilder,
    private route: ActivatedRoute,
    private userService: UserService,
    private studentService: StudentService,
    private router: Router,
    authService: AuthService
  ) {
    super(authService);
  }

  ngOnInit(): void {
    this.studentForm = this.fb.group({
      userId: [''],
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      profilePic: [null],
      photos: [[]],
      rollNo: ['', Validators.required],
      enrollmentNo: [''],
      dob: [null],
      gender: [''],
      phone: [''],
      address: this.fb.group({
        street: [''],
        city: [''],
        state: [''],
        zip: [''],
      }),
      guardianName: [''],
      guardianContact: [''],
      courses: this.fb.array([]),
    });

    const userId = this.route.snapshot.paramMap.get('userId');
    const studentId = this.route.snapshot.paramMap.get('studentId');

    if (studentId) {
      this.isEditMode = true;
      this.loadStudent(studentId);
    } else if (userId) {
      this.isPartialAdd.set(true);
      this.loadUser(userId);
    } else {
      this.addCourse();
    }
  }

  private loadUser(userId: string) {
    this.userService.getUserById(userId).subscribe(user => {
      this.userData = user;
      this.studentForm.patchValue({
        name: this.userData?.name,
        email: this.userData?.email
      });
      if (this.userData?.profilePic) {
        this.previewUrl.set(this.userData.profilePic);
      }
    });
    this.addCourse();
  }

  private loadStudent(studentId: string) {
    this.studentService.getStudentById(studentId).subscribe(student => {
      this.studentData = student;
      this.userData = student.user as any;

      this.studentForm.patchValue({
        userId: (this.studentData?.user as any)?._id,
        name: this.userData?.name,
        email: this.userData?.email,
        rollNo: this.studentData?.rollNo,
        enrollmentNo: this.studentData?.enrollmentNo,
        dob: this.studentData?.dob ? fromUTCDate(this.studentData?.dob) : null,
        gender: this.studentData?.gender,
        phone: this.studentData?.phone,
        address: this.studentData?.address,
        guardianName: this.studentData?.guardianName,
        guardianContact: this.studentData?.guardianContact,
      });

      this.courses.clear();
      if (this.studentData?.courses?.length) {
        this.studentData.courses.forEach(c =>
          this.addCourse(c.course, new Date(c.batchYear, 0, 1), c.status)
        );
      } else {
        this.addCourse();
      }

      if (this.studentData.user?.profilePic) {
        this.previewUrl.set(this.studentData?.user?.profilePic);
      }

      // Legacy image-only photos
      if (this.studentData?.photos?.length) {
        this.photoPreviews = [...this.studentData.photos];
      }

      // Structured documents (images + PDFs)
      if (this.studentData?.documents?.length) {
        this.existingDocuments = [...this.studentData.documents];
      }
    });
  }

  get f() { return this.studentForm.controls; }
  get address() { return (this.studentForm.get('address') as FormGroup).controls; }
  get courses(): FormArray { return this.studentForm.get('courses') as FormArray; }

  addCourse(course: string = '', batchYear: Date | null = null, status: string = 'active') {
    this.courses.push(
      this.fb.group({
        course: [course, Validators.required],
        batchYear: [batchYear, Validators.required],
        status: [status]
      })
    );
  }

  removeCourse(index: number) {
    this.courses.removeAt(index);
  }

  // ── Profile picture ──────────────────────────────────────────────────────────
  onFileSelect(event: any) {
    if (event.files[0].size > 1_000_000) {
      event.currentFiles.splice(event.currentFiles.indexOf(event.files[0]), 1);
      return;
    }
    if (event.files?.length) {
      this.studentForm.patchValue({ profilePic: event.files[0] });
      this.previewUrl.set(null);
    }
  }

  onFileDeSelect(event: any) {
    this.studentForm.patchValue({ profilePic: null });
  }

  // ── Legacy photos (images only) ──────────────────────────────────────────────
  onPhotosSelect(event: any) {
    const maxSize = 1_000_000;
    const validFiles: File[] = [];
    if (event.files?.length) {
      (Array.from(event.files) as File[]).forEach(file => {
        if (file.size <= maxSize) validFiles.push(file);
      });
      const current = this.studentForm.get('photos')?.value || [];
      this.studentForm.patchValue({ photos: [...current, ...validFiles] });
    }
  }

  onRemoveFile(event: any) {
    if (event.file) {
      const current: File[] = this.studentForm.get('photos')?.value || [];
      this.studentForm.patchValue({
        photos: current.filter(f => f !== event.file)
      });
    }
  }

  onOldPhotoRemove(photoUrl: string, index: number) {
    this.photoPreviews.splice(index, 1);
    this.photosRemoveUrls.push(photoUrl);
  }

  // ── New documents (images + PDFs, fieldname: 'documents') ───────────────────
  onDocumentsSelect(event: any) {
    const maxSize = 2_000_000; // 2 MB (matches backend limit)
    if (event.files?.length) {
      (Array.from(event.files) as File[]).forEach(file => {
        if (file.size <= maxSize) {
          this.selectedDocuments.push(file);
        }
      });
    }
  }

  onDocumentRemove(event: any) {
    if (event.file) {
      this.selectedDocuments = this.selectedDocuments.filter(f => f !== event.file);
    }
  }

  /** Mark an existing DB document for deletion. */
  onExistingDocumentRemove(doc: StudentDocument, index: number) {
    this.existingDocuments.splice(index, 1);
    if (doc._id) {
      this.documentsToDelete.push(doc._id);
    }
  }

  isPdf(doc: StudentDocument): boolean {
    return doc.mimeType === 'application/pdf' || doc.format?.toLowerCase() === 'pdf';
  }

  openDoc(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  // ── Save ─────────────────────────────────────────────────────────────────────
  saveStudent() {
    const formData = new FormData();
    const formValue = this.studentForm.value;

    if (formValue.userId) formData.append('userId', formValue.userId);
    formData.append('name',            formValue.name   ?? '');
    formData.append('email',           formValue.email  ?? '');
    formData.append('rollNo',          formValue.rollNo ?? '');
    formData.append('enrollmentNo',    formValue.enrollmentNo ?? '');
    formData.append('dob',             toUTCDate(formValue.dob) || '');
    formData.append('gender',          formValue.gender ?? '');
    formData.append('phone',           formValue.phone  ?? '');
    formData.append('guardianName',    formValue.guardianName    ?? '');
    formData.append('guardianContact', formValue.guardianContact ?? '');
    formData.append('address',  JSON.stringify(formValue.address));
    formData.append('courses',  JSON.stringify(normalizeCourses(formValue.courses)));

    if (formValue.profilePic) {
      formData.append('profilePic', formValue.profilePic);
    }

    // Legacy image-only photos (fieldname: 'photos')
    if (formValue.photos?.length) {
      formValue.photos.forEach((file: File) => formData.append('photos', file));
    }

    // New documents — images AND PDFs (fieldname: 'documents')
    if (this.selectedDocuments.length) {
      this.selectedDocuments.forEach(file => formData.append('documents', file));
    }

    if (this.isEditMode) {
      formData.append('deletePhotosUrls',  JSON.stringify(this.photosRemoveUrls));
      formData.append('deleteDocumentIds', JSON.stringify(this.documentsToDelete));

      this.studentService.updateStudent(this.studentData!._id!, formData).subscribe(() => {
        this.navigateToList();
      });
    } else {
      if (this.isPartialAdd()) formData.append('userId', this.userData?._id!);
      this.studentService.createStudent(formData).subscribe(() => {
        this.navigateToList();
      });
    }
  }

  navigateToList() {
    this.router.navigate([`${this.loggedUserRole}/common/student-list`]);
  }

  onCancel() {
    this.navigateToList();
  }
}
