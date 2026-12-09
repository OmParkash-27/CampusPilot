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
import { TableQuery } from '../../../../core/models/TableQuery';
import { ServerTableService, ServerTableController } from '../../../../core/services/shared/server-table.service';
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

  searchText = ''
  // private searchSubject = new Subject<string>();
  private destroyRef = inject(DestroyRef);
  private readonly serverTableService = inject(ServerTableService);

  readonly table: ServerTableController<User, TableQuery> =
    this.serverTableService.create<User, TableQuery>({
      initialQuery: {
        page: 1,
        limit: 10
      },
      loadFn: (query) =>
        this.studentService.getNewRegisteredStudents(query),
      destroyRef: this.destroyRef,
      errorMessage: 'Failed to load registered students'
    });

  constructor(private mainLayoutService: MainLayoutService, public router: Router, private studentService: StudentService, authService: AuthService) {
    super(authService);
  }
  
  ngOnInit(): void {
    this.table.load();
  }

  // Reads search text and sends it through the debounce pipeline.
  onSearchInput(event: Event) {
    this.table.search((event.target as HTMLInputElement).value);
  }

  onFilterChange(value: string): void {
    this.table.updateQuery({
      // Replace this with your actual query property.
      // status: value
    });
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
