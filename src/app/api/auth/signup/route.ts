import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Settings from "@/models/Settings";
import { hashPassword } from "@/lib/password";
import { attachSessionCookie, issueSessionForUser } from "@/lib/session";
import { handleApiError } from "@/lib/api-error";

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();
    const { name, email, password, businessName } = body;

    if (!name?.trim() || !email?.trim() || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Name, email, and password are required",
        },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        {
          success: false,
          message: "Password must be at least 6 characters long",
        },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          message: "An account with this email already exists",
        },
        { status: 409 }
      );
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(String(password)),
      businessName: businessName ? String(businessName).trim() : "",
    });

    await Settings.findOneAndUpdate(
      { user: user._id },
      { $setOnInsert: { user: user._id } },
      { upsert: true, new: true }
    );

    const token = await issueSessionForUser({
      _id: user._id,
      email: user.email,
      name: user.name,
    });

    const response = NextResponse.json(
      {
        success: true,
        message: "Account created successfully",
        data: {
          _id: String(user._id),
          name: user.name,
          email: user.email,
          businessName: user.businessName,
          phone: user.phone,
          title: user.title,
        },
      },
      { status: 201 }
    );

    return attachSessionCookie(response, token);
  } catch (error) {
    return handleApiError(error, "Failed to create account");
  }
}
