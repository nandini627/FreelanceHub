
import { NextResponse } from "next/server";
import connectDB from "@/backend/config/mongodb";
import { handleApiError } from "@/backend/lib/api-error";

export async function GET() {
  try {
    // Attempt to connect to MongoDB
    await connectDB();

    return NextResponse.json({
      success: true,
      message: "MongoDB connected successfully!",
    });
  } catch (error) {
    return handleApiError(error, "MongoDB connection failed");
  }
}
