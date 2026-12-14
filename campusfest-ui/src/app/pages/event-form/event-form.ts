import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { ApiError } from '../../core/services/api-error';
import { EventService } from '../../core/services/event';
import { Toast } from '../../core/services/toast';
import { EventRecord, SaveEventRequest } from '../../models/event';

const CATEGORIES = ['Tech', 'Cultural', 'Sports'] as const;

@Component({
  selector: 'app-event-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './event-form.html',
  styleUrl: './event-form.css',
})
export class EventForm implements OnInit {
  private readonly formBuilder = inject(FormBuilder).nonNullable;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventService = inject(EventService);
  private readonly apiError = inject(ApiError);
  private readonly toast = inject(Toast);

  readonly categories = CATEGORIES;
  readonly form = this.formBuilder.group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    category: ['', Validators.required],
    venue: ['', Validators.required],
    startsAt: ['', Validators.required],
    capacity: [1, [Validators.required, Validators.min(1), Validators.max(5000)]],
  });
  readonly isEdit = signal(false);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly submitted = signal(false);
  readonly loadError = signal('');
  readonly saveError = signal('');
  readonly concurrencyConflict = signal(false);
  readonly currentEvent = signal<EventRecord | null>(null);
  private rowVersion: string | null = null;
  private eventId: number | null = null;

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const idValue = params.get('id');
      if (idValue === null) return;
      const id = Number(idValue);
      if (!Number.isInteger(id) || id < 1) {
        this.loadError.set('The event ID is invalid.');
        return;
      }

      this.eventId = id;
      this.isEdit.set(true);
      this.loadEvent();
    });
  }

  isKnownCategory(category: string): boolean {
    return this.categories.some(
      (knownCategory) => knownCategory === category,
    );
  }

  loadEvent(): void {
    if (this.eventId === null) return;
    this.loading.set(true);
    this.loadError.set('');
    this.eventService.getEvent(this.eventId).subscribe({
      next: (event) => {
        this.currentEvent.set(event);
        this.rowVersion = event.rowVersion;
        this.form.setValue({
          title: event.title,
          category: event.category,
          venue: event.venue,
          startsAt: this.toLocalDateTime(event.startsAt),
          capacity: event.capacity,
        });
        this.concurrencyConflict.set(false);
        this.saveError.set('');
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loadError.set(
          this.apiError.message(error, 'The event could not be loaded.'),
        );
        this.loading.set(false);
      },
    });
  }

  submit(): void {
    this.submitted.set(true);
    this.saveError.set('');
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }

    if (this.isEdit() && !this.rowVersion) {
      this.saveError.set('This event has no row version. Reload the event before saving.');
      return;
    }

    const values = this.form.getRawValue();
    const request: SaveEventRequest = {
      title: values.title.trim(),
      category: values.category,
      venue: values.venue.trim(),
      startsAt: new Date(values.startsAt).toISOString(),
      capacity: values.capacity,
      ...(this.isEdit() ? { rowVersion: this.rowVersion } : {}),
    };

    this.saving.set(true);
    const saveRequest =
      this.isEdit() && this.eventId !== null
        ? this.eventService
            .updateEvent(this.eventId, request)
            .pipe(map(() => undefined))
        : this.eventService
            .createEvent(request)
            .pipe(map(() => undefined));
    saveRequest.subscribe({
      next: () => {
        this.toast.success(
          this.isEdit() ? 'Event changes saved.' : 'Event created successfully.',
        );
        this.saving.set(false);
        void this.router.navigate(['/admin']);
      },
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 409) {
          this.concurrencyConflict.set(true);
          this.saveError.set(
            'This event was changed by another admin. Reload the latest version before saving again.',
          );
        } else {
          this.saveError.set(
            this.apiError.message(error, 'The event could not be saved.'),
          );
        }
        this.saving.set(false);
      },
    });
  }

  private toLocalDateTime(value: string): string {
    const date = new Date(value);
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
    return localDate.toISOString().slice(0, 16);
  }
}
