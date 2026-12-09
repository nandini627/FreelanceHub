
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/backend/config/mongodb";
import Deliverable from "@/backend/models/Deliverable";
import Project from "@/backend/models/Project";
import { handleApiError } from "@/backend/lib/api-error";

// GET: Fetch one deliverable
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid deliverable ID" },
        { status: 400 }
      );
    }

    const deliverable = await Deliverable.findById(id).populate(
      "project",
      "title"
    );

    if (!deliverable) {
      return NextResponse.json(
        { success: false, message: "Deliverable not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: deliverable,
    });
  } catch (error) {
    return handleApiError(error, "Failed to fetch deliverable");
  }
}

// PUT: Update a deliverable (supports partial updates such as status)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid deliverable ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const {
      title,
      description,
      project,
      submissionDate,
      fileUrl,
      status,
    } = body;

    const updateFields: Record<string, unknown> = {};

    if (title !== undefined) {
      if (!String(title).trim()) {
        return NextResponse.json(
          { success: false, message: "Deliverable title cannot be empty" },
          { status: 400 }
        );
      }
      updateFields.title = String(title).trim();
    }

    if (description !== undefined) {
      updateFields.description = String(description).trim();
    }

    if (project !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(project)) {
        return NextResponse.json(
          { success: false, message: "Invalid project ID" },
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
      updateFields.project = project;
    }

    if (submissionDate !== undefined) {
      const parsedDate = new Date(submissionDate);
      if (Number.isNaN(parsedDate.getTime())) {
        return NextResponse.json(
          { success: false, message: "Invalid submission date" },
          { status: 400 }
        );
      }
      updateFields.submissionDate = parsedDate;
    }

    if (fileUrl !== undefined) {
      updateFields.fileUrl = String(fileUrl).trim();
    }

    if (status !== undefined) {
      updateFields.status = status;
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { success: false, message: "No fields provided to update" },
        { status: 400 }
      );
    }

    const updatedDeliverable = await Deliverable.findByIdAndUpdate(
      id,
      updateFields,
      {
        new: true,
        runValidators: true,
      }
    ).populate("project", "title");

    if (!updatedDeliverable) {
      return NextResponse.json(
        { success: false, message: "Deliverable not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Deliverable updated successfully",
      data: updatedDeliverable,
    });
  } catch (error) {
    return handleApiError(error, "Failed to update deliverable");
  }
}

// DELETE: Delete a deliverable
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid deliverable ID" },
        { status: 400 }
      );
    }

    const deletedDeliverable = await Deliverable.findByIdAndDelete(id);

    if (!deletedDeliverable) {
      return NextResponse.json(
        { success: false, message: "Deliverable not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Deliverable deleted successfully",
    });
  } catch (error) {
    return handleApiError(error, "Failed to delete deliverable");
  }
}
