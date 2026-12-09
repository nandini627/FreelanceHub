import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/backend/config/mongodb";
import User from "@/backend/models/User";
import Settings from "@/backend/models/Settings";
import {
  attachSessionCookie,
  getSessionUser,
  issueSessionForUser,
} from "@/backend/lib/session";
import { hashPassword, verifyPassword } from "@/backend/lib/password";
import { handleApiError } from "@/backend/lib/api-error";

export async function GET() {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();
    let settings = await Settings.findOne({ user: sessionUser._id }).lean();

    if (!settings) {
      const created = await Settings.create({ user: sessionUser._id });
      settings = created.toObject();
    }

    return NextResponse.json({
      success: true,
      data: {
        profile: sessionUser,
        settings: {
          defaultPaymentMethod: settings.defaultPaymentMethod,
          defaultProjectPriority: settings.defaultProjectPriority,
          defaultHourlyRate: settings.defaultHourlyRate,
          taxRate: settings.taxRate,
          invoicePrefix: settings.invoicePrefix,
          overdueReminders: settings.overdueReminders,
        },
      },
    });
  } catch (error) {
    return handleApiError(error, "Failed to load settings");
  }
}

export async function PUT(request: NextRequest) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 }
      );
    }

    await connectDB();
    const body = await request.json();
    const { section } = body;

    if (section === "profile") {
      const { name, email, businessName, phone, title } = body;

      if (!name?.trim() || !email?.trim()) {
        return NextResponse.json(
          { success: false, message: "Name and email are required" },
          { status: 400 }
        );
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: sessionUser._id },
      });

      if (duplicate) {
        return NextResponse.json(
          {
            success: false,
            message: "Another account already uses this email",
          },
          { status: 409 }
        );
      }

      const updatedUser = await User.findByIdAndUpdate(
        sessionUser._id,
        {
          name: String(name).trim(),
          email: normalizedEmail,
          businessName: businessName ? String(businessName).trim() : "",
          phone: phone ? String(phone).trim() : "",
          title: title?.trim() || "Freelancer",
        },
        { new: true, runValidators: true }
      ).lean();

      if (!updatedUser) {
        return NextResponse.json(
          { success: false, message: "Account not found" },
          { status: 404 }
        );
      }

      const token = await issueSessionForUser({
        _id: updatedUser._id,
        email: updatedUser.email,
        name: updatedUser.name,
      });

      const response = NextResponse.json({
        success: true,
        message: "Profile updated successfully",
        data: {
          _id: String(updatedUser._id),
          name: updatedUser.name,
          email: updatedUser.email,
          businessName: updatedUser.businessName || "",
          phone: updatedUser.phone || "",
          title: updatedUser.title || "Freelancer",
        },
      });

      return attachSessionCookie(response, token);
    }

    if (section === "preferences") {
      const {
        defaultPaymentMethod,
        defaultProjectPriority,
        defaultHourlyRate,
        taxRate,
        invoicePrefix,
        overdueReminders,
      } = body;

      const numericRate = Number(defaultHourlyRate ?? 0);
      const numericTax = Number(taxRate ?? 0);

      if (!Number.isFinite(numericRate) || numericRate < 0) {
        return NextResponse.json(
          { success: false, message: "Default hourly rate must be 0 or higher" },
          { status: 400 }
        );
      }

      if (!Number.isFinite(numericTax) || numericTax < 0 || numericTax > 100) {
        return NextResponse.json(
          { success: false, message: "Tax rate must be between 0 and 100" },
          { status: 400 }
        );
      }

      const updatedSettings = await Settings.findOneAndUpdate(
        { user: sessionUser._id },
        {
          defaultPaymentMethod,
          defaultProjectPriority,
          defaultHourlyRate: numericRate,
          taxRate: numericTax,
          invoicePrefix: invoicePrefix ? String(invoicePrefix).trim() : "FH-",
          overdueReminders: Boolean(overdueReminders),
        },
        { new: true, upsert: true, runValidators: true }
      ).lean();

      return NextResponse.json({
        success: true,
        message: "Workspace preferences saved",
        data: {
          defaultPaymentMethod: updatedSettings.defaultPaymentMethod,
          defaultProjectPriority: updatedSettings.defaultProjectPriority,
          defaultHourlyRate: updatedSettings.defaultHourlyRate,
          taxRate: updatedSettings.taxRate,
          invoicePrefix: updatedSettings.invoicePrefix,
          overdueReminders: updatedSettings.overdueReminders,
        },
      });
    }

    if (section === "password") {
      const { currentPassword, newPassword } = body;

      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          {
            success: false,
            message: "Current password and new password are required",
          },
          { status: 400 }
        );
      }

      if (String(newPassword).length < 6) {
        return NextResponse.json(
          {
            success: false,
            message: "New password must be at least 6 characters long",
          },
          { status: 400 }
        );
      }

      const userWithPassword = await User.findById(sessionUser._id).select(
        "+passwordHash"
      );

      if (
        !userWithPassword ||
        !verifyPassword(String(currentPassword), userWithPassword.passwordHash)
      ) {
        return NextResponse.json(
          { success: false, message: "Current password is incorrect" },
          { status: 401 }
        );
      }

      userWithPassword.passwordHash = hashPassword(String(newPassword));
      await userWithPassword.save();

      return NextResponse.json({
        success: true,
        message: "Password updated successfully",
      });
    }

    return NextResponse.json(
      { success: false, message: "Unsupported settings section" },
      { status: 400 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to update settings");
  }
}
