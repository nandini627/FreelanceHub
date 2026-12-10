export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  exp: number;
}

export interface AuthenticatedUser {
  _id: string;
  name: string;
  email: string;
  businessName: string;
  phone: string;
  title: string;
  createdAt?: string;
}

export interface HeaderUser {
  _id: string;
  name: string;
  email: string;
  businessName?: string;
  title?: string;
}
