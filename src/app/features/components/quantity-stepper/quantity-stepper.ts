import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputNumberModule } from 'primeng/inputnumber';

@Component({
  selector: 'app-quantity-stepper',
  imports: [FormsModule, InputNumberModule],
  templateUrl: './quantity-stepper.html',
  styleUrl: './quantity-stepper.scss',
})
export class QuantityStepper {
  readonly value = model(1);
  readonly min = input(1);
  readonly max = input(10);
}
