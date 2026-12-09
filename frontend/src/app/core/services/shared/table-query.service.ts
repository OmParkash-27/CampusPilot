
import { Injectable } from '@angular/core';
import { HttpParams } from '@angular/common/http';
import { TableQuery } from '../../models/TableQuery';

@Injectable({
  providedIn: 'root'
})
export class TableQueryService {
  // Converts table state into API query parameters.
  toHttpParams(query: TableQuery): HttpParams {
    return Object.entries(query).reduce((params, [key, value]) => {
      if (value === undefined || value === null || value === '') {
        return params;
      }

      return params.set(key, String(value));
    }, new HttpParams());
  }
}
