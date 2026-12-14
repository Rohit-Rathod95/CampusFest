import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of, switchMap, map } from 'rxjs';
import { API_ENDPOINTS } from '../config/api.config';
import {
  EventAvailability,
  EventRecord,
  SaveEventRequest,
} from '../../models/event';

const PAGE_SIZE = 10;

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);

  getAvailableEvents(): Observable<EventAvailability[]> {
    return this.http.get<EventAvailability[]>(API_ENDPOINTS.availableEvents);
  }

  getAllEvents(): Observable<EventRecord[]> {
    return this.getEventPage(1);
  }

  getEvent(id: number): Observable<EventRecord> {
    return this.http.get<EventRecord>(`${API_ENDPOINTS.events}/${id}`);
  }

  createEvent(event: SaveEventRequest): Observable<EventRecord> {
    return this.http.post<EventRecord>(API_ENDPOINTS.events, event);
  }

  updateEvent(id: number, event: SaveEventRequest): Observable<void> {
    return this.http.put<void>(`${API_ENDPOINTS.events}/${id}`, event);
  }

  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${API_ENDPOINTS.events}/${id}`);
  }

  private getEventPage(page: number): Observable<EventRecord[]> {
    return this.http
      .get<EventRecord[]>(API_ENDPOINTS.events, { params: { page } })
      .pipe(
        switchMap((events) =>
          events.length < PAGE_SIZE
            ? of(events)
            : this.getEventPage(page + 1).pipe(
                map((nextPage) => [...events, ...nextPage]),
              ),
        ),
      );
  }
}
