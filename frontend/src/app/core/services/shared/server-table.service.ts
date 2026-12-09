
import { DestroyRef, Injectable, signal } from '@angular/core';
import { TableLazyLoadEvent } from 'primeng/table';

import { Observable, Subject, EMPTY } from 'rxjs';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  finalize,
  switchMap
} from 'rxjs/operators';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { TableQuery } from '../../models/TableQuery';
import {
  PaginationMeta,
  PaginatedResponse
} from '../../models/Pagination';


export interface ServerTableOptions<T, Q extends TableQuery> {
  initialQuery: Q;
  loadFn: (query: Q) => Observable<PaginatedResponse<T>>;
  destroyRef: DestroyRef;
  errorMessage: string;
}


export class ServerTableController<T, Q extends TableQuery> {

  readonly items;
  readonly loading;
  readonly query;
  readonly pagination;

  private querySubject = new Subject<Q>();
  private searchSubject = new Subject<string>();

  constructor(
    private options: ServerTableOptions<T, Q>
  ) {

    // Initialize signals after options is received.
    this.items = signal<T[]>([]);
    this.loading = signal(false);
    this.query = signal<Q>({
      ...options.initialQuery
    });

    this.pagination = signal<PaginationMeta>({
      page: options.initialQuery.page,
      limit: options.initialQuery.limit,
      totalRecords: 0,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false
    });

    this.setupQueryPipeline();
    this.setupSearchPipeline();
  }


  // Sends the current query to the backend.
  load(): void {
    this.querySubject.next({
      ...this.query()
    });
  }


  // Updates query and reloads the first page.
  updateQuery(values: Partial<Q>): void {
    this.query.update(current => ({
      ...current,
      ...values,
      page: 1
    }));

    this.load();
  }


  // Resets query to its initial values.
  resetQuery(): void {
    this.query.set({
      ...this.options.initialQuery
    });

    this.load();
  }


  // Handles search input.
  search(value: string): void {
    this.searchSubject.next(value.trim());
  }


  // Handles PrimeNG pagination and sorting.
  onLazyLoad(event: TableLazyLoadEvent): void {

    const currentQuery = this.query();

    const limit = event.rows || currentQuery.limit;
    const first = event.first || 0;

    const page = Math.floor(first / limit) + 1;

    const sortField = Array.isArray(event.sortField)
      ? event.sortField[0]
      : event.sortField;

    this.query.update(current => ({
      ...current,
      page,
      limit,
      sortBy: sortField || current.sortBy,
      sortOrder: event.sortOrder === 1 ? 'asc' : 'desc'
    }));

    this.load();
  }


  // Handles API requests.
  private setupQueryPipeline(): void {

    this.querySubject.pipe(
      debounceTime(100),

      switchMap(query => {

        this.loading.set(true);

        return this.options.loadFn(query).pipe(
          finalize(() => this.loading.set(false)),

          catchError(error => {
            console.error(
              this.options.errorMessage,
              error
            );

            return EMPTY;
          })
        );
      }),

      takeUntilDestroyed(this.options.destroyRef)

    ).subscribe(response => {

      this.items.set(response.data);
      this.pagination.set(response.pagination);

    });
  }


  // Waits until the user stops typing.
  private setupSearchPipeline(): void {

    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged(),

      takeUntilDestroyed(this.options.destroyRef)

    ).subscribe(search => {

      this.query.update(current => ({
        ...current,
        search: search || undefined,
        page: 1
      }));

      this.load();

    });
  }

}


@Injectable({
  providedIn: 'root'
})
export class ServerTableService {

  // Creates a separate controller for each table.
  create<T, Q extends TableQuery>(
    options: ServerTableOptions<T, Q>
  ): ServerTableController<T, Q> {

    return new ServerTableController<T, Q>(options);
  }

}
