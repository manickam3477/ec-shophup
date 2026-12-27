import { Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title, Meta } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { AccordionModule } from 'primeng/accordion';
import { ButtonModule } from 'primeng/button';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { TextareaModule } from 'primeng/textarea';
import { map } from 'rxjs';
import { EMAIL_PATTERN, indianMobile } from '../../core/auth/auth.validators';
import { focusFirstInvalid } from '../../core/form.utils';
import { TopicValue } from '../../core/models/contact.models';
import { AppMessageService } from '../../core/service/app-message-service';
import { AuthService } from '../../core/service/auth.service';
import { ContactService } from '../../core/service/contact.service';
import { isOpenNow } from '../../shared/bussiness.hours';
import { CONTACT_INFO, TOPICS, QUICK_HELP, FAQS } from '../contact.config';
type Field = 'name' | 'email' | 'mobile' | 'topic' | 'orderNumber' | 'message';

const MESSAGE_MIN = 20;
const MESSAGE_MAX = 1000;
@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule,
    AccordionModule, ButtonModule, InputGroupModule, InputGroupAddonModule, InputTextModule,
    SelectModule, TagModule, TextareaModule],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
})
export class Contact {
   private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly contact = inject(ContactService);
  private readonly toast = inject(AppMessageService);
  private readonly formEl = viewChild<ElementRef<HTMLFormElement>>('formEl');
  private readonly successEl = viewChild<ElementRef<HTMLElement>>('successEl');

  readonly info = CONTACT_INFO;
  readonly topics = TOPICS;
  readonly quickHelp = QUICK_HELP;
  readonly faqs = FAQS;
  readonly messageMax = MESSAGE_MAX;

  readonly loading = signal(false);
  readonly formError = signal<string | null>(null);
  readonly sent = signal<{ ref: string; email: string } | null>(null);

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.pattern(EMAIL_PATTERN)]],
    mobile: ['', [indianMobile]],
    topic: ['', Validators.required],
    orderNumber: ['', [Validators.pattern(/^(SH-)?\d{4,8}$/i)]],
    message: ['', [Validators.required, Validators.minLength(MESSAGE_MIN), Validators.maxLength(MESSAGE_MAX)]],
    website: ['']            // honeypot: real people never see or fill this
  });

  private readonly topicValue = toSignal(this.form.controls.topic.valueChanges, { initialValue: '' });
  readonly showOrder = computed(() => TOPICS.find(t => t.value === this.topicValue())?.needsOrder === true);

  readonly messageLength = toSignal(
    this.form.controls.message.valueChanges.pipe(map(v => v.length)),
    { initialValue: 0 }
  );

  /** open/closed tag, recalculated every minute */
  readonly open = signal(isOpenNow(CONTACT_INFO.hours));

  constructor() {
    const id = setInterval(() => this.open.set(isOpenNow(CONTACT_INFO.hours)), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(id));

    inject(Title).setTitle('Contact us | ShopHub');
    inject(Meta).updateTag({
      name: 'description',
      content: 'Contact ShopHub support about orders, returns, payments or products. We reply within 24 hours.'
    });

    this.prefill();   // signed-in customers get their details filled in
  }

  private prefill(): void {
    const u = this.auth.user();
    if (u) this.form.patchValue({ name: u.name, email: u.email, mobile: u.phone });
  }

  msg(field: Field): string | null {
    const c = this.form.controls[field];
    if (!(c.touched && c.invalid)) return null;

    switch (field) {
      case 'name':        return c.hasError('required') ? 'Enter your full name.' : 'Your name is too short.';
      case 'email':       return c.hasError('required') ? 'Enter your email address.' : 'Enter a valid email address.';
      case 'mobile':       return 'Enter a valid 10-digit mobile number.';
      case 'topic':       return 'Choose a topic.';
      case 'orderNumber': return 'Enter an order number like SH-10517.';
      case 'message':
        if (c.hasError('required')) return 'Tell us how we can help.';
        if (c.hasError('minlength')) return `Please write at least ${MESSAGE_MIN} characters.`;
        return `Please keep it under ${MESSAGE_MAX} characters.`;
    }
  }

  onPhoneInput(event: Event): void {
    const el = event.target as HTMLInputElement;
    const digits = el.value.replace(/\D/g, '').slice(0, 10);
    if (digits !== el.value) {
      el.value = digits;
      this.form.controls.mobile.setValue(digits);
    }
  }

  async submit(): Promise<void> {
    this.formError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      focusFirstInvalid(this.formEl()?.nativeElement);
      return;
    }

    const v = this.form.getRawValue();

    // honeypot filled = a bot: pretend it worked, save nothing
    if (v.website) {
      this.sent.set({ ref: 'SH-T-00000', email: v.email });
      return;
    }

    this.loading.set(true);
    const result = await this.contact.send({
      name: v.name.trim(),
      email: v.email.trim(),
      phone: v.mobile,
      topic: v.topic as TopicValue,
      orderNumber: this.showOrder() ? v.orderNumber.trim() : '',
      message: v.message.trim()
    });
    this.loading.set(false);

    if (!result.ok) {
      this.formError.set(result.message);
      return;
    }

    this.sent.set({ ref: result.ref, email: v.email.trim() });
    this.toast.add({ severity: 'success', summary: 'Message sent', detail: `Reference ${result.ref}`, life: 4000 });
    setTimeout(() => this.successEl()?.nativeElement.focus());
  }

  sendAnother(): void {
    this.sent.set(null);
    this.form.reset({ name: '', email: '', mobile: '', topic: '', orderNumber: '', message: '', website: '' });
    this.prefill();
  }
}
