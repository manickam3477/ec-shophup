
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DividerModule } from 'primeng/divider';
import { CONTACT, FOOTER_COLUMNS, PAYMENT_METHODS } from '../../data/home.mock';



@Component({
  selector: 'app-footer',
  imports: [RouterLink, DividerModule],
  templateUrl: './footer.html',
  styleUrl: './footer.scss',
})
export class Footer {
   readonly columns = FOOTER_COLUMNS;
  readonly contact = CONTACT;
  readonly payments = PAYMENT_METHODS;
  readonly year = new Date().getFullYear();
}
