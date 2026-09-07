import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class StorageService {
  getItem(key: string): string | null {
    return localStorage.getItem(key);
  }

  setItem(key: string, value: string): void {
    localStorage.setItem(key, value);
  }

  removeItem(key: string): void {
    localStorage.removeItem(key);
  }

  getObject<T>(key: string): T | null {
    const item = this.getItem(key);
    return item ? JSON.parse(item) : null;
  }

  setObject(key: string, value: unknown): void {
    this.setItem(key, JSON.stringify(value));
  }

  clear(): void {
    localStorage.clear();
  }
}
