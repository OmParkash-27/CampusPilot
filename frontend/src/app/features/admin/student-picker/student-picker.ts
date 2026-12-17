import { Component, DestroyRef, EventEmitter, inject, Input,
  OnInit, Output, signal} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AvatarModule } from 'primeng/avatar';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { InputTextModule } from 'primeng/inputtext';
import { SkeletonModule } from 'primeng/skeleton';
import { TagModule } from 'primeng/tag';
import { TooltipModule } from 'primeng/tooltip';
import { StudentService } from '../../common/students/student.service';
import { Student } from '../../../core/models/Student';

import { Subject, EMPTY } from 'rxjs';
import {catchError, debounceTime, distinctUntilChanged, finalize,
  switchMap} from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PaginatorModule } from 'primeng/paginator';
import { SelectModule } from 'primeng/select';
import { StudentTableQuery } from '../../../core/models/TableQuery';
import { PaginationMeta } from '../../../core/models/Pagination';

@Component({
  selector: 'app-student-picker',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AvatarModule,
    ButtonModule,
    DialogModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    SkeletonModule,
    TagModule,
    TooltipModule,
    PaginatorModule,
    SelectModule,
  ],
  templateUrl: './student-picker.html',
  styleUrl: './student-picker.scss',
})
export class StudentPicker implements OnInit {
  
  /** Two-way binding on the dialog visibility */
  @Input()  visible = false;
  @Output() visibleChange = new EventEmitter<boolean>();

  /** Emits the student the admin selected */
  @Output() studentSelected = new EventEmitter<Student>();
  
  loading = signal(false);
  error = signal<string | null>(null);
  
  students = signal<Student[]>([]);
  searchTerm = signal('');
  
  query: StudentTableQuery = {
    page: 1,
    limit: 10,
    sortBy: 'user.name',
    sortOrder: 'asc'
  };
  
  pagination = signal<PaginationMeta>({
    page: 1,
    limit: 10,
    totalRecords: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false
  });
  
  private querySubject = new Subject<StudentTableQuery>();
  private searchSubject = new Subject<string>();
  private destroyRef = inject(DestroyRef);
  private studentService = inject(StudentService);
  
  skeletons = Array(4).fill(null);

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

  ngOnInit(): void {
    this.setupQueryPipeline();
    this.setupSearchPipeline();
    this.fetchItems();
  }

  // Fetches students according to the current query.
  private setupQueryPipeline(): void {
    this.querySubject.pipe(
      debounceTime(100),
      switchMap(query => {
        this.loading.set(true);
        this.error.set(null);

        return this.studentService.getAllStudents(query).pipe(
          finalize(() => this.loading.set(false)),
          catchError(error => {
            console.error('Failed to load students', error);
            this.error.set('Failed to load students. Please try again.');
            return EMPTY;
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(response => {
      this.students.set(response.data);
      this.pagination.set(response.pagination);
    });
  }

  // Debounces search before calling the API.
  private setupSearchPipeline(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(search => {
      this.query = {
        ...this.query,
        search,
        page: 1
      };

      this.fetchItems();
    });
  }

  fetchItems(): void {
    this.querySubject.next({ ...this.query });
  }

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchTerm.set(value);
    this.searchSubject.next(value.trim());
  }

  onFilterChange(): void {
    this.query = {
      ...this.query,
      page: 1
    };

    this.fetchItems();
  }

  onPageChange(event: any): void {
    const limit = event.rows || this.query.limit;

    this.query = {
      ...this.query,
      page: Math.floor(event.first / limit) + 1,
      limit
    };

    this.fetchItems();
  }

  clearFilters(): void {
    const hadSearch = Boolean(this.query.search);
    this.searchTerm.set('');
    this.query = {
      page: 1,
      limit: this.query.limit,
      sortBy: 'user.name',
      sortOrder: 'asc'
    };
    this.searchSubject.next('');
    if(!hadSearch) this.fetchItems();
  }

  reload(): void {
    this.fetchItems();
  }

  select(student: Student): void {
    this.studentSelected.emit(student);
    this.close();
  }

  close(): void {
    this.visible = false;
    this.visibleChange.emit(false);
  }

  // getStatusSeverity(status: boolean): 'success' | 'danger' {
  //   return status ? 'success' : 'danger';
  // }

  getCourseStatusSeverity(status: string): 'success' | 'danger' {
    return status == 'active' ? 'success' : (status == 'inactive' ? 'danger' : 'success')
  }
}
