import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** 8+ characters with at least one letter and one number. */
export const passwordRules: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v: string = c.value ?? '';
  if (!v) return null;
  return v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v) ? null : { rules: true };
};

/** 10 digits starting 6 to 9 (country code +91 is shown separately). */
export const indianMobile: ValidatorFn = (c: AbstractControl): ValidationErrors | null => {
  const v: string = c.value ?? '';
  if (!v) return null;
  return /^[6-9]\d{9}$/.test(v) ? null : { mobile: true };
};

/** Group validator: sets { mismatch } when the two fields differ. */
export function matchFields(a: string, b: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const x = group.get(a)?.value;
    const y = group.get(b)?.value;
    return y && x !== y ? { mismatch: true } : null;
  };
}