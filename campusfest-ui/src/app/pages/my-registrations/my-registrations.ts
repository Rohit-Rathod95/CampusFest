import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiError } from '../../core/services/api-error';
import { RegistrationService } from '../../core/services/registration';
import { Toast } from '../../core/services/toast';
import { Registration } from '../../models/registration';

@Component({
  selector: 'app-my-registrations',
  imports: [DatePipe, RouterLink],
  templateUrl: './my-registrations.html',
  styleUrl: './my-registrations.css',
})
export class MyRegistrations implements OnInit {
  private readonly registrationService = inject(RegistrationService);
  private readonly apiError = inject(ApiError);
  private readonly toast = inject(Toast);

  readonly registrations = signal<Registration[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly cancellingId = signal<number | null>(null);

  ngOnInit(): void {
    this.loadRegistrations();
  }

  loadRegistrations(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.registrationService.getMyRegistrations().subscribe({
      next: (registrations) => {
        this.registrations.set(registrations);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loadError.set(
          this.apiError.message(error, 'Your registrations could not be loaded.'),
        );
        this.loading.set(false);
      },
    });
  }

  cancel(registration: Registration): void {
    if (
      this.cancellingId() !== null ||
      !window.confirm(`Cancel your registration for "${registration.eventTitle}"?`)
    ) {
      return;
    }

    this.cancellingId.set(registration.eventId);
    this.registrationService.cancel(registration.eventId).subscribe({
      next: () => {
        this.toast.success(`Your registration for ${registration.eventTitle} was cancelled.`);
        this.cancellingId.set(null);
        this.loadRegistrations();
      },
      error: (error: unknown) => {
        this.toast.error(
          this.apiError.message(error, 'The registration could not be cancelled.'),
        );
        this.cancellingId.set(null);
      },
    });
  }
}
