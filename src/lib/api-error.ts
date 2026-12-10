import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";

/**
 * Converts route errors into consistent JSON responses without leaking credentials.
 */
export function handleApiError(error: unknown, fallbackMessage: string) {
  unstable_rethrow(error);
  console.error(`${fallbackMessage}:`, error);

  if (error instanceof SyntaxError) {
    return NextResponse.json(
      { success: false, message: "Invalid JSON request body" },
      { status: 400 }
    );
  }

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

  const errorCode =
    typeof error === "object" && error !== null && "code" in error
      ? (error as { code?: number }).code
      : undefined;

  if (errorCode === 11000) {
    return NextResponse.json(
      { success: false, message: "A record with these details already exists" },
      { status: 409 }
    );
  }

  if (error instanceof Error) {
    const msg = error.message;
    const name = error.name;

    if (
      errorCode === 8000 ||
      msg.includes("bad auth") ||
      msg.includes("Authentication failed")
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Database authentication failed. Please verify the MongoDB username and password in MONGODB_URI.",
        },
        { status: 503 }
      );
    }

    if (
      name === "MongooseServerSelectionError" ||
      name === "MongoServerSelectionError" ||
      name === "MongoNetworkError" ||
      name === "MongoNetworkTimeoutError" ||
      msg.includes("MONGODB_URI") ||
      msg.includes("Could not connect to any servers") ||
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
            "Unable to connect to MongoDB. Please verify your database connection, network, and Atlas IP whitelist settings.",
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
