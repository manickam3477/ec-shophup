import { Pipe, PipeTransform } from '@angular/core';

const whole = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 });
const paise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });

@Pipe({
  name: 'money',
})
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined, alwaysPaise = false): string {
    if (value === null || value === undefined || Number.isNaN(value)) return '';
    return (alwaysPaise || !Number.isInteger(value) ? paise : whole).format(value);
  }
}
