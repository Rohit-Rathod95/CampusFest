export interface AppUser {
  id: string;
  name: string;
  role: string;
}

export interface LoginResponse {
  token: string;
}
