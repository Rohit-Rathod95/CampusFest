export interface EventAvailability {
  id: number;
  title: string;
  category: string;
  venue: string;
  startsAt: string;
  capacity: number;
  registeredCount: number;
  seatsLeft: number;
}

export interface EventRecord {
  id: number;
  title: string;
  category: string;
  venue: string;
  startsAt: string;
  capacity: number;
  rowVersion: string | null;
}

export interface SaveEventRequest {
  title: string;
  category: string;
  venue: string;
  startsAt: string;
  capacity: number;
  rowVersion?: string | null;
}
