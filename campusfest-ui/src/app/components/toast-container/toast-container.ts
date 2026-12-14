import { Component, inject } from '@angular/core';
import { Toast } from '../../core/services/toast';

@Component({
  selector: 'app-toast-container',
  templateUrl: './toast-container.html',
  styleUrl: './toast-container.css',
})
export class ToastContainer {
  readonly toast = inject(Toast);
}
