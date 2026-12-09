
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/backend/config/mongodb";
import Payment from "@/backend/models/Payment";
import Project from "@/backend/models/Project";
import "@/backend/models/Client";
import { handleApiError } from "@/backend/lib/api-error";

// GET: Fetch all payments or payments for one project
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const projectId = request.nextUrl.searchParams.get("projectId");

    const filter: Record<string, unknown> = {};

    if (projectId) {
      if (!mongoose.Types.ObjectId.isValid(projectId)) {
        return NextResponse.json(
          { success: false, message: "Invalid project ID" },
          { status: 400 }
        );
      }

      filter.project = projectId;
    }

    const payments = await Payment.find(filter)
      .populate({
        path: "project",
        select: "title budget client",
        populate: {
          path: "client",
          select: "name company",
        },
      })
      .sort({ paymentDate: -1 });

    return NextResponse.json({
      success: true,
      count: payments.length,
      data: payments,
    });
  } catch (error) {
    return handleApiError(error, "Failed to fetch payments");
  }
}

// POST: Record a new payment
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();

    const {
      project,
      amount,
      paymentDate,
      paymentMethod,
      paymentType,
      notes,
    } = body;

    if (!project || amount === undefined || amount === "" || !paymentDate || !paymentMethod) {
      return NextResponse.json(
        {
          success: false,
          message: "Project, amount, date and payment method are required",
        },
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
        { success: false, message: "Enter a valid payment amount" },
        { status: 400 }
      );
    }

    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid payment date" },
        { status: 400 }
      );
    }

    const existingProject = await Project.findById(project);

    if (!existingProject) {
      return NextResponse.json(
        { success: false, message: "Project not found" },
        { status: 404 }
      );
    }

    const payment = await Payment.create({
      project,
      amount: numericAmount,
      paymentDate: parsedDate,
      paymentMethod,
      paymentType: paymentType || "Advance",
      notes: notes?.trim() || "",
    });

    const populatedPayment = await Payment.findById(payment._id).populate({
      path: "project",
      select: "title budget client",
      populate: {
        path: "client",
        select: "name company",
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Payment recorded successfully",
        data: populatedPayment,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to record payment");
  }
}
