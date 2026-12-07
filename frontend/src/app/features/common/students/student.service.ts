// src/app/services/student.service.ts
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Student } from '../../../core/models/Student';
import { HttpService } from '../../../core/services/common/http.service';
import { StudentTableQuery } from '../../../core/models/TableQuery';
import { PaginatedResponse } from '../../../core/models/Pagination';
import { TableQueryService } from '../../../core/services/shared/table-query.service';
import { User } from '../../../core/models/User';
import { TableQuery } from '../../../core/models/TableQuery';

@Injectable({
  providedIn: 'root'
})
export class StudentService {

  private http = inject(HttpService);
  private tableQuery = inject(TableQueryService);

  model:string = 'students';

  // Get all students
  getAllStudents(query: StudentTableQuery): Observable<PaginatedResponse<Student>> {
    const params = this.tableQuery.toHttpParams(query);
    return this.http.getAll<PaginatedResponse<Student>>(this.model, params);
  }

  getStudents() {
    return this.http.getAll(this.model);
  }

  //Get New Registered students
  getNewRegisteredStudents(query: TableQuery): Observable<PaginatedResponse<User>> {
    const params = this.tableQuery.toHttpParams(query);
    return this.http.getAll<PaginatedResponse<User>>(
      `${this.model}/new-registered`,
      params
    );
  }

  // Get single student by ID
  getStudentById(id: string): Observable<Student> {
    return this.http.getById(this.model, id);
  }

  // Create student
  createStudent(student: FormData): Observable<Student> { 
    return this.http.post(student, this.model);
  }

  // Update student
  updateStudent(id: string, student: FormData): Observable<Student> {
    return this.http.put(student, this.model, id);
  }

  // Delete student
  deleteStudent(id: string): Observable<any> {
    return this.http.deleteById(this.model, id);
  }

  // Get all newly registered users (role: student, but not yet in Student collection)
  // getNewRegisteredStudents(): Observable<User[]> {
  //   return this.http.getAll();
  // }
}
