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

import { TableLazyLoadEvent } from 'primeng/table';
import { Subject, EMPTY } from 'rxjs';
import {catchError, debounceTime, distinctUntilChanged, finalize,
  switchMap} from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { StudentTableQuery } from '../../../../core/models/TableQuery';
import { PaginationMeta } from '../../../../core/models/Pagination';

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

  query: StudentTableQuery = {
    page: 1,
    limit: 10,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  };

  pagination = signal<PaginationMeta>({
    page: 1,
    limit: 10,
    totalRecords: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false
  });

  searchText = '';
  private querySubject = new Subject<StudentTableQuery>();
  private searchSubject = new Subject<string>();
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
    { field: 'photos', header: 'Docs', sortable: false },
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
  // Override filter to specify fields
  // override globalFilter = [
  //     'user.name', 'user.email', 'user.role', 'phone', 'courses',
  //     'guardianName', 'guardianContact', 'gender', 'createdBy', 'updatedBy', 
  // ]

  constructor(authService: AuthService, private mainLayoutService: MainLayoutService, public router: Router, private studentService: StudentService, private confirmService: ConfirmationService) {
    super(authService);
  }
  
  ngOnInit(): void {
    this.setupQueryPipeline();
    this.setupSearchPipeline();
    this.fetchItems();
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

  // Loads table data and cancels outdated requests.
  private setupQueryPipeline(): void {
    this.querySubject.pipe(
      debounceTime(100),
      switchMap(query => {
        this.loading.set(true);

        return this.studentService.getAllStudents(query).pipe(
          finalize(() => this.loading.set(false)),
          catchError(error => {
            console.error('Failed to fetch students', error);
            return EMPTY;
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(response => {
      this.students.set(response.data);
      this.items.set(response.data);
      this.pagination.set(response.pagination);
    });
  }

  // Debounces search input before requesting the API.
  private setupSearchPipeline(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(search => {
      this.query = { ...this.query, search, page: 1 };
      this.fetchItems();
    });
  }

  toggleFilterMenu() {
    this.filterMenuVisible.update(v => !v);
  }

  fetchItems(): void {
    this.querySubject.next({ ...this.query });
  }

  // Reads the search value from the input.
  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchSubject.next(value.trim());
  }

  // Resets pagination whenever filters change.
  onFilterChange(): void {
    this.query = { ...this.query, page: 1 };
    this.fetchItems();
  }

  // Clears search and all active filters.
  clearFilters(): void {
    this.searchText = '';
    this.query = {
      page: 1,
      limit: this.query.limit,
      sortBy: this.query.sortBy,
      sortOrder: this.query.sortOrder
    };
    this.searchSubject.next('');
    this.fetchItems();
  } 

  // Updates pagination and sorting from PrimeNG table events.
  onLazyLoad(event: TableLazyLoadEvent): void {
    const limit = event.rows || this.query.limit;
    const first = event.first || 0;
    const page = Math.floor(first / limit) + 1;
    const sortField = Array.isArray(event.sortField) ? event.sortField[0] : event.sortField;

    this.query = {
      ...this.query,
      page,
      limit,
      sortBy: sortField || this.query.sortBy,
      sortOrder: event.sortOrder === 1 ? 'asc' : 'desc'
    };

    this.fetchItems();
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
                          this.fetchItems();
                        },
                        error: (err) => {
                          console.error('Failed to delete student', err);
                        }
                      });
                }
        })
  }
}
