import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import connectDB from "@/backend/config/mongodb";
import User from "@/backend/models/User";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  createSessionToken,
  verifySessionToken,
} from "@/backend/lib/auth-token";

export interface AuthenticatedUser {
  _id: string;
  name: string;
  email: string;
  businessName: string;
  phone: string;
  title: string;
  createdAt?: string;
}

export function attachSessionCookie(
  response: NextResponse,
  token: string
): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function issueSessionForUser(user: {
  _id: unknown;
  email: string;
  name: string;
}): Promise<string> {
  return createSessionToken({
    userId: String(user._id),
    email: user.email,
    name: user.name,
  });
}

/**
 * Reads and verifies the current session cookie and returns the user document.
 */
export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  await connectDB();
  const user = await User.findById(payload.userId).lean();
  if (!user) return null;

  return {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    businessName: user.businessName || "",
    phone: user.phone || "",
    title: user.title || "Freelancer",
    createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : undefined,
  };
}
