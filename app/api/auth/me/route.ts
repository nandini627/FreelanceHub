import { NextResponse } from "next/server";
import { getSessionUser } from "@/backend/lib/session";
import { handleApiError } from "@/backend/lib/api-error";

export async function GET() {
  try {
    const user = await getSessionUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Not authenticated" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      data: user,
    });
  } catch (error) {
    return handleApiError(error, "Failed to verify session");
  }
}
