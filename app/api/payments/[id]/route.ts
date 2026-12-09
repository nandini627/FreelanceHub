
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/backend/config/mongodb";
import Payment from "@/backend/models/Payment";
import Project from "@/backend/models/Project";
import "@/backend/models/Client";
import { handleApiError } from "@/backend/lib/api-error";

// GET: Fetch one payment by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid payment ID" },
        { status: 400 }
      );
    }

    const payment = await Payment.findById(id).populate({
      path: "project",
      select: "title budget client",
      populate: {
        path: "client",
        select: "name company",
      },
    });

    if (!payment) {
      return NextResponse.json(
        { success: false, message: "Payment not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: payment });
  } catch (error) {
    return handleApiError(error, "Failed to fetch payment");
  }
}

// PUT: Update an existing payment
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid payment ID" },
        { status: 400 }
      );
    }

    const {
      project,
      amount,
      paymentDate,
      paymentMethod,
      paymentType,
      notes,
    } = await request.json();

    if (!project || amount === undefined || amount === "" || !paymentDate || !paymentMethod) {
      return NextResponse.json(
        { success: false, message: "Please provide all required fields" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(project)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID" },
        { status: 400 }
      );
    }

    const numericAmount = Number(amount);
    const parsedDate = new Date(paymentDate);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { success: false, message: "Amount must be greater than zero" },
        { status: 400 }
      );
    }

    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid payment date" },
        { status: 400 }
      );
    }

    const projectExists = await Project.findById(project);

    if (!projectExists) {
      return NextResponse.json(
        { success: false, message: "Project not found" },
        { status: 404 }
      );
    }

    const updatedPayment = await Payment.findByIdAndUpdate(
      id,
      {
        project,
        amount: numericAmount,
        paymentDate: parsedDate,
        paymentMethod,
        paymentType,
        notes: notes?.trim() || "",
      },
      { new: true, runValidators: true }
    ).populate({
      path: "project",
      select: "title budget client",
      populate: {
        path: "client",
        select: "name company",
      },
    });

    if (!updatedPayment) {
      return NextResponse.json(
        { success: false, message: "Payment not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Payment updated successfully",
      data: updatedPayment,
    });
  } catch (error) {
    return handleApiError(error, "Failed to update payment");
  }
}

// DELETE: Remove a payment
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid payment ID" },
        { status: 400 }
      );
    }

    const deletedPayment = await Payment.findByIdAndDelete(id);

    if (!deletedPayment) {
      return NextResponse.json(
        { success: false, message: "Payment not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Payment deleted successfully",
    });
  } catch (error) {
    return handleApiError(error, "Failed to delete payment");
  }
}
