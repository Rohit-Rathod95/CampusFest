import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_ENDPOINTS } from '../config/api.config';
import { Registration } from '../../models/registration';

@Injectable({ providedIn: 'root' })
export class RegistrationService {
  private readonly http = inject(HttpClient);

  getMyRegistrations(): Observable<Registration[]> {
    return this.http.get<Registration[]>(API_ENDPOINTS.myRegistrations);
  }

  register(eventId: number): Observable<Registration> {
    return this.http.post<Registration>(
      API_ENDPOINTS.registrations(eventId),
      {},
    );
  }

  cancel(eventId: number): Observable<void> {
    return this.http.delete<void>(API_ENDPOINTS.registrations(eventId));
  }
}
