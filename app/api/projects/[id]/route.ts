
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/backend/config/mongodb";
import Project from "@/backend/models/Project";
import Client from "@/backend/models/Client";
import Task from "@/backend/models/Task";
import Deliverable from "@/backend/models/Deliverable";
import Payment from "@/backend/models/Payment";
import { handleApiError } from "@/backend/lib/api-error";

// GET: Fetch one project
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID" },
        { status: 400 }
      );
    }

    const project = await Project.findById(id).populate(
      "client",
      "name company email phone"
    );

    if (!project) {
      return NextResponse.json(
        { success: false, message: "Project not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: project });
  } catch (error) {
    return handleApiError(error, "Failed to fetch project");
  }
}

// PUT: Update project
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;
    const body = await request.json();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID" },
        { status: 400 }
      );
    }

    const {
      title,
      description,
      client,
      budget,
      startDate,
      deadline,
      status,
      priority,
    } = body;

    if (
      !title?.trim() ||
      !client ||
      budget === undefined ||
      budget === "" ||
      !startDate ||
      !deadline
    ) {
      return NextResponse.json(
        { success: false, message: "Please fill all required fields" },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(client)) {
      return NextResponse.json(
        { success: false, message: "Invalid client ID" },
        { status: 400 }
      );
    }

    const numericBudget = Number(budget);
    if (!Number.isFinite(numericBudget) || numericBudget < 0) {
      return NextResponse.json(
        { success: false, message: "Invalid project budget" },
        { status: 400 }
      );
    }

    const parsedStart = new Date(startDate);
    const parsedDeadline = new Date(deadline);

    if (
      Number.isNaN(parsedStart.getTime()) ||
      Number.isNaN(parsedDeadline.getTime())
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid start date or deadline" },
        { status: 400 }
      );
    }

    if (parsedDeadline < parsedStart) {
      return NextResponse.json(
        { success: false, message: "Deadline cannot be before start date" },
        { status: 400 }
      );
    }

    const existingClient = await Client.findById(client);

    if (!existingClient) {
      return NextResponse.json(
        { success: false, message: "Selected client does not exist" },
        { status: 404 }
      );
    }

    const project = await Project.findByIdAndUpdate(
      id,
      {
        title: title.trim(),
        description: description?.trim() || "",
        client,
        budget: numericBudget,
        startDate: parsedStart,
        deadline: parsedDeadline,
        status,
        priority,
      },
      { new: true, runValidators: true }
    ).populate("client", "name company email phone");

    if (!project) {
      return NextResponse.json(
        { success: false, message: "Project not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Project updated successfully",
      data: project,
    });
  } catch (error) {
    return handleApiError(error, "Failed to update project");
  }
}

// DELETE: Safely remove project only when no linked records exist
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID" },
        { status: 400 }
      );
    }

    const [taskCount, deliverableCount, paymentCount] = await Promise.all([
      Task.countDocuments({ project: id }),
      Deliverable.countDocuments({ project: id }),
      Payment.countDocuments({ project: id }),
    ]);

    if (taskCount > 0 || deliverableCount > 0 || paymentCount > 0) {
      const parts: string[] = [];
      if (taskCount > 0) parts.push(`${taskCount} task(s)`);
      if (deliverableCount > 0) parts.push(`${deliverableCount} deliverable(s)`);
      if (paymentCount > 0) parts.push(`${paymentCount} payment(s)`);

      return NextResponse.json(
        {
          success: false,
          message: `Cannot delete project because it still has ${parts.join(", ")}. Remove those records first.`,
        },
        { status: 409 }
      );
    }

    const project = await Project.findByIdAndDelete(id);

    if (!project) {
      return NextResponse.json(
        { success: false, message: "Project not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Project deleted successfully",
    });
  } catch (error) {
    return handleApiError(error, "Failed to delete project");
  }
}
