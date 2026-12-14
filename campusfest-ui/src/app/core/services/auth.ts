import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';
import { API_ENDPOINTS } from '../config/api.config';
import { AppUser, LoginResponse } from '../../models/user';

const TOKEN_KEY = 'campusfest.jwt';
type JwtPayload = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly userState = signal<AppUser | null>(null);
  private expirationTimer: ReturnType<typeof setTimeout> | null = null;

  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => this.userState() !== null);

  constructor() {
    const storedToken = sessionStorage.getItem(TOKEN_KEY);
    if (storedToken) {
      const payload = this.decodeToken(storedToken);
      const expiresAt = payload?.['exp'];
      const role = this.readClaim(payload, [
        'role',
        'roles',
        'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
      ]);
      if (
        typeof expiresAt === 'number' &&
        expiresAt > Date.now() / 1000 &&
        role
      ) {
        this.setSession(storedToken);
      } else {
        this.clearSession();
      }
    }
  }

  login(email: string, password: string) {
    return this.http
      .post<LoginResponse>(API_ENDPOINTS.login, { email, password })
      .pipe(tap(({ token }) => this.setSession(token)));
  }

  getToken(): string | null {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) return null;

    const payload = this.decodeToken(token);
    const expiresAt = payload?.['exp'];
    if (typeof expiresAt !== 'number' || expiresAt <= Date.now() / 1000) {
      this.clearSession();
      return null;
    }
    return token;
  }

  hasRole(role: string): boolean {
    return this.userState()?.role === role;
  }

  logout(): void {
    this.clearSession();
  }

  private setSession(token: string): void {
    const payload = this.decodeToken(token);
    const expiresAt = payload?.['exp'];
    const role = this.readClaim(payload, [
      'role',
      'roles',
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
    ]);

    if (
      !payload ||
      typeof expiresAt !== 'number' ||
      expiresAt <= Date.now() / 1000 ||
      !role
    ) {
      this.clearSession();
      throw new Error('The server returned an invalid or expired login token.');
    }

    const name =
      this.readClaim(payload, [
        'unique_name',
        'name',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
      ]) ?? 'CampusFest user';
    const id =
      this.readClaim(payload, [
        'nameid',
        'sub',
        'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier',
      ]) ?? '';

    sessionStorage.setItem(TOKEN_KEY, token);
    this.userState.set({ id, name, role });
    this.scheduleExpiration(expiresAt);
  }

  private decodeToken(token: string): JwtPayload | null {
    try {
      const encodedPayload = token.split('.')[1];
      if (!encodedPayload) return null;

      const base64 = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
      const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, (character) =>
        character.charCodeAt(0),
      );
      const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));
      return typeof payload === 'object' && payload !== null
        ? (payload as JwtPayload)
        : null;
    } catch {
      return null;
    }
  }

  private readClaim(payload: JwtPayload | null, names: string[]): string | null {
    if (!payload) return null;
    for (const name of names) {
      const value = payload[name];
      if (typeof value === 'string' && value.length > 0) return value;
      if (Array.isArray(value) && typeof value[0] === 'string') {
        return value[0];
      }
    }
    return null;
  }

  private scheduleExpiration(expiresAt: number): void {
    if (this.expirationTimer) clearTimeout(this.expirationTimer);
    const delay = Math.max(0, expiresAt * 1000 - Date.now());
    this.expirationTimer = setTimeout(() => this.clearSession(), delay);
  }

  private clearSession(): void {
    if (this.expirationTimer) clearTimeout(this.expirationTimer);
    this.expirationTimer = null;
    sessionStorage.removeItem(TOKEN_KEY);
    this.userState.set(null);
  }
}
