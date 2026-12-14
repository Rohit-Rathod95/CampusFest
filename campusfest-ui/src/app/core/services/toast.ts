import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  kind: ToastKind;
  message: string;
}

@Injectable({ providedIn: 'root' })
export class Toast {
  private nextId = 0;
  private readonly state = signal<ToastMessage[]>([]);
  readonly messages = this.state.asReadonly();

  success(message: string): void {
    this.show('success', message);
  }

  error(message: string): void {
    this.show('error', message);
  }

  info(message: string): void {
    this.show('info', message);
  }

  dismiss(id: number): void {
    this.state.update((messages) => messages.filter((item) => item.id !== id));
  }

  private show(kind: ToastKind, message: string): void {
    const id = ++this.nextId;
    this.state.update((messages) => [...messages, { id, kind, message }]);
    setTimeout(() => this.dismiss(id), 5000);
  }
}
