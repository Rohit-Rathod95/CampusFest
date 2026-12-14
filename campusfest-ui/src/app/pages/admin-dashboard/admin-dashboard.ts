import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ApiError } from '../../core/services/api-error';
import { EventService } from '../../core/services/event';
import { Toast } from '../../core/services/toast';
import { EventAvailability, EventRecord } from '../../models/event';

const CATEGORIES = ['All', 'Tech', 'Cultural', 'Sports'] as const;

@Component({
  selector: 'app-admin-dashboard',
  imports: [DatePipe, RouterLink],
  templateUrl: './admin-dashboard.html',
  styleUrl: './admin-dashboard.css',
})
export class AdminDashboard implements OnInit {
  private readonly eventService = inject(EventService);
  private readonly apiError = inject(ApiError);
  private readonly toast = inject(Toast);

  readonly categories = CATEGORIES;
  readonly events = signal<EventRecord[]>([]);
  readonly availability = signal<EventAvailability[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal('');
  readonly searchText = signal('');
  readonly selectedCategory = signal<string>('All');
  readonly deletingId = signal<number | null>(null);

  readonly filteredEvents = computed(() => {
    const category = this.selectedCategory().toLowerCase();
    const search = this.searchText().trim().toLowerCase();
    return this.events().filter((event) => {
      const matchesCategory =
        category === 'all' || event.category.toLowerCase() === category;
      const matchesSearch = [event.title, event.venue, event.category].some(
        (value) => value.toLowerCase().includes(search),
      );
      return matchesCategory && matchesSearch;
    });
  });

  readonly totalRegistrations = computed(() =>
    this.availability().reduce((total, event) => total + event.registeredCount, 0),
  );
  readonly availableSeats = computed(() =>
    this.availability().reduce((total, event) => total + event.seatsLeft, 0),
  );
  readonly fullEvents = computed(
    () => this.availability().filter((event) => event.seatsLeft <= 0).length,
  );
  readonly categoryStats = computed(() =>
    CATEGORIES.slice(1).map((category) => {
      const events = this.availability().filter(
        (event) => event.category.toLowerCase() === category.toLowerCase(),
      );
      return {
        category,
        eventCount: events.length,
        registrations: events.reduce((sum, event) => sum + event.registeredCount, 0),
      };
    }),
  );
  readonly availabilityById = computed(
    () => new Map(this.availability().map((event) => [event.id, event])),
  );

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.loading.set(true);
    this.loadError.set('');
    forkJoin({
      events: this.eventService.getAllEvents(),
      availability: this.eventService.getAvailableEvents(),
    }).subscribe({
      next: (result) => {
        this.events.set(result.events);
        this.availability.set(result.availability);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loadError.set(
          this.apiError.message(error, 'The dashboard could not be loaded.'),
        );
        this.loading.set(false);
      },
    });
  }

  setSearch(value: string): void {
    this.searchText.set(value);
  }

  setCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  deleteEvent(event: EventRecord): void {
    if (
      this.deletingId() !== null ||
      !window.confirm(`Delete "${event.title}"? This action cannot be undone.`)
    ) {
      return;
    }

    this.deletingId.set(event.id);
    this.eventService.deleteEvent(event.id).subscribe({
      next: () => {
        this.toast.success(`"${event.title}" was deleted.`);
        this.deletingId.set(null);
        this.loadDashboard();
      },
      error: (error: unknown) => {
        this.toast.error(this.apiError.message(error, 'The event could not be deleted.'));
        this.deletingId.set(null);
      },
    });
  }
}
