import { Component, signal, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule, ReorderableColumn } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { SelectModule } from 'primeng/select';
import { BadgeModule } from 'primeng/badge';
import { OverlayBadgeModule } from 'primeng/overlaybadge';
import { StudentService } from '../student.service';
import { AccordionModule } from 'primeng/accordion';
import { GalleriaModule } from 'primeng/galleria';
import { DialogModule } from 'primeng/dialog';
import { Student } from '../../../../core/models/Student';
import { AuthService } from '../../../../core/services/auth/auth.service';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ConfirmPopup } from "primeng/confirmpopup";
import { ConfirmationService } from 'primeng/api';
import { MultiSelectModule } from 'primeng/multiselect';
import { BaseService } from '../../../../core/services/shared/base.service';
import { MainLayoutService } from '../../../../main-layout/main-layout.service';
import { DrawerModule } from 'primeng/drawer';

import { StudentTableQuery } from '../../../../core/models/TableQuery';
import { ServerTableController, ServerTableService } from '../../../../core/services/shared/server-table.service';

@Component({
  selector: 'app-student-list',
  imports: [CommonModule, TableModule, ButtonModule, IconFieldModule, 
    InputIconModule, InputTextModule, FormsModule, RouterModule, 
    SelectModule, OverlayBadgeModule, BadgeModule, AccordionModule, 
    GalleriaModule, DialogModule, ConfirmPopup, MultiSelectModule, DrawerModule],
  templateUrl: './student-list.html',
  styleUrl: './student-list.scss'
})
export class StudentList extends BaseService<Student> {
  
  students = signal<Student[]>([]);

  showAddressDialog = false;
  selectedAddress: any = null;

  showPhotosDialog = false;
  selectedPhotos: string[] = [];

  showCoursesDialog = false;
  selectedCourses: any[] = [];

  searchText = '';
  private destroyRef = inject(DestroyRef);
  
  allColumns = [
    { field: 'profilePic', header: 'Profile', sortable: false },
    { field: 'user.name', header: 'Name', sortable: true },
    { field: 'user.email', header: 'Email', sortable: true },
    { field: 'phone', header: 'Phone', sortable: true },
    { field: 'rollNo', header: 'Roll No', sortable: true },
    { field: 'enrollmentNo', header: 'Enrollment No', sortable: true },
    { field: 'dob', header: 'DOB', sortable: true },
    { field: 'gender', header: 'Gender', sortable: true },
    { field: 'guardianName', header: 'Guardian Name', sortable: false },
    { field: 'guardianContact', header: 'Guardian Contact', sortable: false },
    { field: 'address', header: 'Address', sortable: false },
    // { field: 'photos', header: 'Docs', sortable: false },
    { field: 'courses', header: 'Courses', sortable: false },
  ];

  courseOptions = [
    { label: 'All Courses', value: '' },
    { label: 'MCA', value: 'MCA' },
    { label: 'MBA', value: 'MBA' },
    { label: 'BCA', value: 'BCA' },
    { label: 'BBA', value: 'BBA' }
  ];

  courseStatusOptions = [
    { label: 'All Statuses', value: '' },
    { label: 'Active', value: 'active' },
    { label: 'Inactive', value: 'inactive' },
    { label: 'Graduated', value: 'graduated' }
  ];

  genderOptions = [
    { label: 'All Genders', value: '' },
    { label: 'Male', value: 'Male' },
    { label: 'Female', value: 'Female' },
    { label: 'Other', value: 'Other' }
  ];

  override selectedColumns = signal([...this.allColumns]);
  

  
  table!: ServerTableController<Student, StudentTableQuery>;
  selectedCourse = '';
  selectedCourseStatus = '';
  selectedGender = '';
  private serverTableService = inject(ServerTableService);

  constructor(authService: AuthService, private mainLayoutService: MainLayoutService, public router: Router, private studentService: StudentService, private confirmService: ConfirmationService) {
    super(authService);
    this.table = this.serverTableService.create<Student, StudentTableQuery>({
      initialQuery: {
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'desc'
      },
      loadFn: query => this.studentService.getAllStudents(query),
      destroyRef: inject(DestroyRef),
      errorMessage: 'Failed to fetch students'
    });
  }
  
  ngOnInit(): void {
    this.table.load();
  }

  get visibleColumns() {
    const cols = [...this.selectedColumns()];
    if (this.loggedUserRole === 'admin') {
      cols.push({ field: 'createdBy', header: 'Created By', sortable: true });
      cols.push({ field: 'updatedBy', header: 'Updated By', sortable: true });
    }
    if (this.loggedUserRole === 'admin' || this.loggedUserRole === 'editor') {
      cols.push({ field: 'actions', header: 'Actions', sortable: false });
    }
    return cols;
  }

  get isMobile() {
    return this.mainLayoutService.isMobile;
  }

  toggleFilterMenu() {
    this.filterMenuVisible.update(v => !v);
  }

  // Reads the search value from the input.
  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.table.search(value)
  }

  // Resets pagination whenever filters change.
  onFilterChange(): void {
    this.table.updateQuery({
      course: this.selectedCourse || undefined,
      courseStatus: this.selectedCourseStatus || undefined,
      gender: this.selectedGender || undefined
    });
  }

  // Clears search and all student filters.
  clearFilters(): void {
    this.searchText = '';
    this.selectedCourse = '';
    this.selectedCourseStatus = '';
    this.selectedGender = '';

    this.table.updateQuery({
      search: undefined,
      course: undefined,
      courseStatus: undefined,
      gender: undefined
    });
  }

  viewAddress(address: any) {
    this.selectedAddress = address;
    this.showAddressDialog = true;
  }

  viewPhotos(photos: string[]) {
    this.selectedPhotos = photos;
    this.showPhotosDialog = true;
  }

  viewCourses(courses: any[]) {
    this.selectedCourses = courses;
    this.showCoursesDialog = true;
  }

  navigate(id: string) {
    this.router.navigate([`${this.loggedUserRole + '/common/student-add-edit/edit'}`,id]);
  }

  deleteStudent(id: string, event: any) {
    this.confirmService.confirm({
                key:'deleteStudent',
                target: event.currentTarget as EventTarget,
                message: 'Are you sure you want to proceed?',
                icon: 'pi pi-exclamation-triangle',
                rejectButtonProps: {
                    label: 'Cancel',
                    severity: 'secondary',
                    outlined: true
                },
                acceptButtonProps: {
                    label: 'Save'
                },
                accept: () => {
                  this.studentService.deleteStudent(id).subscribe({
                        next: () => {
                          this.table.load();
                        },
                        error: (err) => {
                          console.error('Failed to delete student', err);
                        }
                      });
                }
        })
  }
}
