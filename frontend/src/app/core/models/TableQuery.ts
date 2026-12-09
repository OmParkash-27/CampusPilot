
export interface TableQuery {
  page: number;
  limit: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  [key: string]: string | number | boolean | undefined;
}

export interface StudentTableQuery extends TableQuery {
  gender?: string;
  course?: string;
  courseStatus?: string;
}
