import mongoose from "mongoose";
import { NextResponse } from "next/server";

/**
 * Converts route errors into consistent JSON responses without leaking credentials.
 */
export function handleApiError(error: unknown, fallbackMessage: string) {
  console.error(`${fallbackMessage}:`, error);

  if (error instanceof mongoose.Error.ValidationError) {
    const firstMessage =
      Object.values(error.errors)[0]?.message || "Validation failed";
    return NextResponse.json(
      { success: false, message: firstMessage },
      { status: 400 }
    );
  }

  if (error instanceof mongoose.Error.CastError) {
    return NextResponse.json(
      { success: false, message: "Invalid identifier or value format" },
      { status: 400 }
    );
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: number }).code === 11000
  ) {
    return NextResponse.json(
      { success: false, message: "A record with these details already exists" },
      { status: 409 }
    );
  }

  if (error instanceof Error) {
    const msg = error.message;
    if (
      msg.includes("MONGODB_URI") ||
      msg.includes("ECONNREFUSED") ||
      msg.includes("ENOTFOUND") ||
      msg.includes("ETIMEDOUT") ||
      msg.includes("Server selection timed out") ||
      msg.includes("querySrv")
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Unable to connect to MongoDB. Please verify your database connection and network settings.",
        },
        { status: 503 }
      );
    }
  }

  return NextResponse.json(
    { success: false, message: fallbackMessage },
    { status: 500 }
  );
}
