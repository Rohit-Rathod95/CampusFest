import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Auth } from '../../core/services/auth';
import { ApiError } from '../../core/services/api-error';
import { EventService } from '../../core/services/event';
import { RegistrationService } from '../../core/services/registration';
import { Toast } from '../../core/services/toast';
import { EventAvailability } from '../../models/event';

const CATEGORIES = ['All', 'Tech', 'Cultural', 'Sports'] as const;

@Component({
  selector: 'app-events',
  imports: [DatePipe, RouterLink],
  templateUrl: './events.html',
  styleUrl: './events.css',
})
export class Events implements OnInit {
  private readonly eventService = inject(EventService);
  private readonly registrationService = inject(RegistrationService);
  private readonly apiError = inject(ApiError);
  private readonly router = inject(Router);
  private readonly toast = inject(Toast);
  readonly auth = inject(Auth);

  readonly categories = CATEGORIES;
  readonly selectedCategory = signal<string>('All');
  readonly searchText = signal('');
  readonly events = signal<EventAvailability[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly registeringEventId = signal<number | null>(null);

  readonly filteredEvents = computed(() => {
    const category = this.selectedCategory().toLowerCase();
    const search = this.searchText().trim().toLowerCase();
    return this.events().filter((event) => {
      const matchesCategory =
        category === 'all' || event.category.toLowerCase() === category;
      const matchesSearch =
        !search ||
        [event.title, event.venue, event.category].some((value) =>
          value.toLowerCase().includes(search),
        );
      return matchesCategory && matchesSearch;
    });
  });

  ngOnInit(): void {
    this.loadEvents();
  }

  loadEvents(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.eventService.getAvailableEvents().subscribe({
      next: (events) => {
        this.events.set(events);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loadError.set(
          this.apiError.message(error, 'Events could not be loaded.'),
        );
        this.loading.set(false);
      },
    });
  }

  setCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  setSearch(value: string): void {
    this.searchText.set(value);
  }

  seatPercentage(event: EventAvailability): number {
    if (event.capacity <= 0) return 0;
    return Math.max(
      0,
      Math.min(100, (event.registeredCount / event.capacity) * 100),
    );
  }

  register(event: EventAvailability): void {
    if (!this.auth.isAuthenticated() || !this.auth.hasRole('Student')) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: '/' },
      });
      return;
    }
    if (event.seatsLeft <= 0 || this.registeringEventId() !== null) return;

    this.registeringEventId.set(event.id);
    this.registrationService.register(event.id).subscribe({
      next: () => {
        this.toast.success(`You're registered for ${event.title}.`);
        this.registeringEventId.set(null);
        this.loadEvents();
      },
      error: (error: unknown) => {
        this.toast.error(
          this.apiError.message(error, 'Registration could not be completed.'),
        );
        this.registeringEventId.set(null);
        this.loadEvents();
      },
    });
  }
}
