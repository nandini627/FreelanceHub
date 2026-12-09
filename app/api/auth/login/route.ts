import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/backend/config/mongodb";
import User from "@/backend/models/User";
import { verifyPassword } from "@/backend/lib/password";
import { attachSessionCookie, issueSessionForUser } from "@/backend/lib/session";
import { handleApiError } from "@/backend/lib/api-error";

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { email, password } = body;

    if (!email?.trim() || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email and password are required",
        },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      "+passwordHash"
    );

    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid email or password",
        },
        { status: 401 }
      );
    }

    const token = await issueSessionForUser({
      _id: user._id,
      email: user.email,
      name: user.name,
    });

    const response = NextResponse.json({
      success: true,
      message: "Signed in successfully",
      data: {
        _id: String(user._id),
        name: user.name,
        email: user.email,
        businessName: user.businessName,
        phone: user.phone,
        title: user.title,
      },
    });

    return attachSessionCookie(response, token);
  } catch (error) {
    return handleApiError(error, "Failed to sign in");
  }
}
