import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/backend/lib/session";

export async function POST() {
  const response = NextResponse.json({
    success: true,
    message: "Signed out successfully",
  });
  return clearSessionCookie(response);
}
