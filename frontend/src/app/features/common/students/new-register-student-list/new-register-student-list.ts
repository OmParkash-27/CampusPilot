import { Component, OnInit, signal } from '@angular/core';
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
import { AuthService } from '../../../../core/services/auth/auth.service';
import { User } from '../../../../core/models/User';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { BaseService } from '../../../../core/services/shared/base.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { MainLayoutService } from '../../../../main-layout/main-layout.service';
import { DrawerModule } from 'primeng/drawer';
import { DestroyRef, inject } from '@angular/core';
import { TableLazyLoadEvent } from 'primeng/table';
import { Subject, EMPTY } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, finalize, switchMap} from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TableQuery } from '../../../../core/models/TableQuery';
import { PaginationMeta } from '../../../../core/models/Pagination';
@Component({
  selector: 'app-new-register-student',
  imports: [CommonModule, TableModule, ButtonModule,IconFieldModule, InputIconModule, 
    InputTextModule, FormsModule, RouterModule, SelectModule, OverlayBadgeModule, 
    BadgeModule, AccordionModule, GalleriaModule, DialogModule, MultiSelectModule, DrawerModule],
  templateUrl: './new-register-student-list.html',
  styleUrl: './new-register-student-list.scss'
})
export class NewRegisterStudent extends BaseService<User> {

  allColumns = [
    { field: 'profilePic', header: 'Profile', sortable: false },
    { field: 'name', header: 'Name', sortable: true },
    { field: 'email', header: 'Email', sortable: true },
    { field: 'actions', header: 'Action', sortable: false },
  ];

  override selectedColumns = signal([...this.allColumns]);
  override globalFilter = ['name', 'email', 'status'];

  query: TableQuery = {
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

  private querySubject = new Subject<TableQuery>();
  private searchSubject = new Subject<string>();
  private destroyRef = inject(DestroyRef);

  constructor(private mainLayoutService: MainLayoutService, public router: Router, private studentService: StudentService, authService: AuthService) {
    super(authService);
  }
  
  ngOnInit(): void {
    this.setupQueryPipeline();
    this.setupSearchPipeline();
    this.fetchItems();
  }

  // Fetches paginated new registrations and cancels outdated requests.
  private setupQueryPipeline(): void {
    this.querySubject.pipe(
      debounceTime(100),
      switchMap(query => {
        this.loading.set(true);

        return this.studentService.getNewRegisteredStudents(query).pipe(
          finalize(() => this.loading.set(false)),
          catchError(error => {
            console.error('Failed to fetch new registered students', error);
            return EMPTY;
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(response => {
      this.items.set(response.data);
      this.pagination.set(response.pagination);
    });
  }

  // Debounces search input and resets pagination.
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

  // Reads search text and sends it through the debounce pipeline.
  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchSubject.next(value.trim());
  }

  // Updates pagination and sorting from PrimeNG events.
  onLazyLoad(event: TableLazyLoadEvent): void {
    const limit = event.rows || this.query.limit;
    const first = event.first || 0;
    const page = Math.floor(first / limit) + 1;

    const sortField = Array.isArray(event.sortField)
      ? event.sortField[0]
      : event.sortField;

    this.query = {
      ...this.query,
      page,
      limit,
      sortBy: sortField || this.query.sortBy,
      sortOrder: event.sortOrder === 1 ? 'asc' : 'desc'
    };

    this.fetchItems();
  }

  get visibleColumns() {
    const cols = [...this.selectedColumns()];
    return cols;
  }

  get isMobile() {
    return this.mainLayoutService.isMobile;
  }

  toggleFilterMenu() {
    this.filterMenuVisible.update(v => !v);
  }

  navigate(id: string) {
    this.router.navigate([`${this.loggedUserRole + '/common/student-add-edit/add-details'}`,id]);
  }


}
