import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ButtonModule } from 'primeng/button';
import { CheckboxModule } from 'primeng/checkbox';
import { DialogModule } from 'primeng/dialog';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { ToastModule } from 'primeng/toast';
import { AddressService, AddressLabelType, Address } from '../../../core/service/address.service';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
];

@Component({
  selector: 'app-addresses',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ButtonModule,
    DialogModule,
    InputTextModule,
    InputGroupModule,
    InputGroupAddonModule,
    SelectModule,
    CheckboxModule,
    ToastModule,
  ],
  templateUrl: './addresses.html',
  styleUrl: './addresses.scss',
})
export class Addresses {
  readonly addressService = inject(AddressService);
  private readonly fb = inject(FormBuilder);
  private readonly toast = inject(MessageService);

  readonly labelOptions: { label: string; value: AddressLabelType }[] = [
    { label: 'Home', value: 'Home' },
    { label: 'Office', value: 'Office' },
    { label: 'Other', value: 'Other' },
  ];

  readonly stateOptions = INDIAN_STATES.map(s => ({ label: s, value: s }));

  readonly dialogVisible = signal(false);
  readonly editingId = signal<string | null>(null);
  private readonly lastRemoved = signal<{ address: Address; index: number } | null>(null);

  readonly form = this.fb.nonNullable.group({
    label: ['Home' as AddressLabelType, [Validators.required]],
    customLabel: [''],
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    phone: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    addressLine1: ['', [Validators.required]],
    addressLine2: [''],
    landmark: [''],
    city: ['', [Validators.required]],
    state: ['Tamil Nadu', [Validators.required]],
    postalCode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    isDefault: [false],
  });

  displayLabel(addr: Address): string {
    return addr.label === 'Other' && addr.customLabel?.trim()
      ? addr.customLabel.trim()
      : addr.label;
  }

  openAdd(): void {
    this.editingId.set(null);
    this.form.reset({
      label: 'Home',
      customLabel: '',
      fullName: '',
      phone: '',
      addressLine1: '',
      addressLine2: '',
      landmark: '',
      city: '',
      state: 'Tamil Nadu',
      postalCode: '',
      isDefault: this.addressService.count() === 0,
    });
    this.dialogVisible.set(true);
  }

  openEdit(addr: Address): void {
    this.editingId.set(addr.id);
    this.form.setValue({
      label: addr.label,
      customLabel: addr.customLabel ?? '',
      fullName: addr.fullName,
      phone: addr.phone,
      addressLine1: addr.addressLine1,
      addressLine2: addr.addressLine2 ?? '',
      landmark: addr.landmark ?? '',
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      isDefault: addr.isDefault,
    });
    this.dialogVisible.set(true);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    const payload: Omit<Address, 'id'> = {
      label: raw.label,
      customLabel: raw.label === 'Other' ? raw.customLabel.trim() : undefined,
      fullName: raw.fullName.trim(),
      phone: raw.phone.trim(),
      addressLine1: raw.addressLine1.trim(),
      addressLine2: raw.addressLine2.trim() || undefined,
      landmark: raw.landmark.trim() || undefined,
      city: raw.city.trim(),
      state: raw.state,
      postalCode: raw.postalCode.trim(),
      isDefault: raw.isDefault,
    };

    const id = this.editingId();
    if (id) {
      this.addressService.update(id, payload);
      this.toast.add({ severity: 'success', summary: 'Address updated', life: 2000 });
    } else {
      this.addressService.add(payload);
      this.toast.add({ severity: 'success', summary: 'Address saved', life: 2000 });
    }

    this.dialogVisible.set(false);
  }

  setDefault(addr: Address): void {
    if (addr.isDefault) return;
    this.addressService.setDefault(addr.id);
    this.toast.add({
      severity: 'info',
      summary: 'Default address updated',
      detail: `${this.displayLabel(addr)} · ${addr.city}`,
      life: 2000,
    });
  }

  onDelete(addr: Address, index: number): void {
    const removed = this.addressService.remove(addr.id);
    if (!removed) return;

    this.lastRemoved.set({ address: removed, index });
    this.toast.clear('address-toast');
    this.toast.add({
      key: 'address-toast',
      severity: 'info',
      summary: 'Address deleted',
      detail: `${this.displayLabel(removed)} · ${removed.city}`,
      life: 4000,
    });
  }

  undoRemove(): void {
    const entry = this.lastRemoved();
    if (!entry) return;
    this.addressService.restoreAt(entry.address, entry.index);
    this.lastRemoved.set(null);
    this.toast.clear('address-toast');
  }
}
