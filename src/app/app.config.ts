import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { providePrimeNG } from 'primeng/config';
import Aura from '@primeuix/themes/aura'
import Lara from '@primeuix/themes/lara';
import { ShopHubPreset } from './theme/shophup.preset';
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    providePrimeNG({
      theme: {
    preset: ShopHubPreset,
    options: {
      darkModeSelector: '.app-dark',   // or false if you don't need dark mode
      cssLayer: { name: 'primeng', order: 'theme, base, primeng' }
    }
  },
      ripple: true,
    }),
  ]
};
