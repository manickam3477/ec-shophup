import { Injectable } from '@angular/core';
import { ContactMessage, ContactResult } from '../models/contact.models';


const MESSAGES_KEY = 'shophub.contact.v1';
const LAST_SENT_KEY = 'shophub.contact.last';
const MIN_GAP_MS = 60_000;

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** MOCK: stores messages in this browser. Replace `send` with an API call later. */
@Injectable({ providedIn: 'root' })
export class ContactService {
  async send(input: Omit<ContactMessage, 'ref' | 'sentAt'>): Promise<ContactResult> {
    await sleep(700);

    const last = Number(this.read(LAST_SENT_KEY) ?? 0);
    const wait = MIN_GAP_MS - (Date.now() - last);
    if (wait > 0) {
      return {
        ok: false,
        code: 'rate-limited',
        message: `Please wait ${Math.ceil(wait / 1000)} seconds before sending another message.`
      };
    }

    try {
      const ref = `SH-T-${Math.floor(10000 + Math.random() * 90000)}`;
      const all: ContactMessage[] = JSON.parse(this.read(MESSAGES_KEY) ?? '[]');
      all.push({ ...input, ref, sentAt: new Date().toISOString() });
      localStorage.setItem(MESSAGES_KEY, JSON.stringify(all));
      localStorage.setItem(LAST_SENT_KEY, String(Date.now()));
      return { ok: true, ref };
    } catch {
      return { ok: false, code: 'failed', message: 'We could not send your message. Please try again.' };
    }
  }

  private read(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  }
}