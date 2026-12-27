import { Component, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TabsModule } from 'primeng/tabs';

@Component({
  selector: 'app-auth-shell',
  imports: [TabsModule,RouterLink],
  templateUrl: './auth-shell.html',
  styleUrl: './auth-shell.scss',
})
export class AuthShell {
  /** which tab is active; null hides the tabs (forgot password) */
  readonly tab = input<'login' | 'register' | null>(null);
  readonly imageOk = signal(true);
}
