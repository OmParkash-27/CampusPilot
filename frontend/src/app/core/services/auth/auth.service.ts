import { Injectable, signal, WritableSignal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, firstValueFrom, Observable, of, tap } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Request_For, API } from './auth.const';
import { User } from '../../models/User';


@Injectable({ providedIn: 'root' })
export class AuthService {
  private API_URL = environment.apiUrl;
  current_user: WritableSignal<User | null> = signal<User | null>(null);

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<any> {
    return this.http.post(`${this.API_URL + '/' + Request_For.AUTH + '/' + API.LOGIN}`, { email, password }, { withCredentials: true });
  }

  register(formData: FormData ): Observable<any> {
    return this.http.post(`${this.API_URL + '/' + Request_For.AUTH + '/' + API.REGISTER}`, formData, { withCredentials: true });
  }

  // Check whether the current browser has a valid session
  async checkSession(): Promise<boolean> {
    try {
      const response = await firstValueFrom(
        this.http.get<{ authenticated: boolean }>(
          `${this.API_URL}/${Request_For.AUTH}/${API.SESSION}`,
          { withCredentials: true }
        )
      );

      return response.authenticated;

    } catch (error) {
      this.current_user.set(null);
      return false;
    }
  }

  getProfile(): Observable<User> {
    return this.http.get<User>(`${this.API_URL + '/' + Request_For.AUTH + '/' + API.PROFILE}`, { withCredentials: true });
  }

  // load user by angular app_initilizer and convert observable(coming from getProfile) in promise using firstValueFrom, bcos app_initilizer only know promise
  async loadCurrentUser() {
    const user = await firstValueFrom(
      this.getProfile().pipe(
        tap(user => this.current_user.set(user)),
        catchError((error) => {
          this.current_user.set(null);
          return of(null);
        })
      )
    );
    return user;
  }

  changePassword(oldPassword: string, newPassword: string): Observable<any> {
    return this.http.put(`${this.API_URL}/${Request_For.AUTH}/${API.CHANGE_PASSWORD}`,
      { oldPassword, newPassword },{ withCredentials: true });
  }

  logout(): Observable<any> {
    return this.http.post(`${this.API_URL + '/' + Request_For.AUTH + '/' + API.LOGOUT}`, {}, { withCredentials: true });
  }

  getDevices() {
    return this.http.get(`${this.API_URL + '/' + Request_For.AUTH + '/' + API.DEVICES}`, { withCredentials: true });
  }

  logoutDevice(id: string) {
    return this.http.post(`${this.API_URL + '/' + Request_For.AUTH + '/' + API.LOGOUT_DEVICE}`, { deviceId: id }, { withCredentials: true });
  }

  logoutAllDevices() {
    return this.http.post(`${this.API_URL + '/' + Request_For.AUTH + '/' + API.LOGOUT_DEVICES}`, {}, { withCredentials: true });
  }
}
