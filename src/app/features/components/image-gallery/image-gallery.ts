import { ChangeDetectionStrategy, Component, input, linkedSignal, signal } from '@angular/core';
import { ButtonModule } from 'primeng/button';
import { GalleriaModule } from 'primeng/galleria';
@Component({
  selector: 'app-image-gallery',
  imports: [ButtonModule, GalleriaModule],
  templateUrl: './image-gallery.html',
  styleUrl: './image-gallery.scss',
})
export class ImageGallery {
   readonly images = input.required<string[]>();
  readonly alt = input('Product image');

  /** back to the first image whenever the image list changes (e.g. new color) */
  readonly active = linkedSignal<string[], number>({ source: this.images, computation: () => 0 });
  readonly fullscreen = signal(false);

  onImgError(e: Event): void {
    (e.target as HTMLImageElement).src = 'assets/products/placeholder.svg';
  }
}
