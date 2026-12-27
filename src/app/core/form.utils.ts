/** Focus the first invalid field inside a form element (works for p-password too). */
export function focusFirstInvalid(root: HTMLElement | undefined): void {
  root?.querySelector<HTMLElement>('input.ng-invalid, .ng-invalid input')?.focus();
}