import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './shell/header/header';
import { Footer } from './shell/footer/footer';
import { MessageService } from 'primeng/api';
import { AppMessageService } from './core/service/app-message-service';
import { ToastModule } from 'primeng/toast';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet,ToastModule],
   providers: [{ provide: MessageService, useExisting: AppMessageService }],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal('ecommerce-app');
}
