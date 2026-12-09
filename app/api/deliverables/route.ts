
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/backend/config/mongodb";
import Deliverable from "@/backend/models/Deliverable";
import Project from "@/backend/models/Project";
import { handleApiError } from "@/backend/lib/api-error";

// GET: Fetch all deliverables or deliverables for one project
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

    const deliverables = await Deliverable.find(filter)
      .populate("project", "title")
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      count: deliverables.length,
      data: deliverables,
    });
  } catch (error) {
    return handleApiError(error, "Failed to fetch deliverables");
  }
}

// POST: Create a new deliverable
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();

    const {
      title,
      description,
      project,
      submissionDate,
      fileUrl,
      status,
    } = body;

    // Validate required fields
    if (!title?.trim() || !project || !submissionDate) {
      return NextResponse.json(
        {
          success: false,
          message: "Title, project and submission date are required",
        },
        { status: 400 }
      );
    }

    // Validate project ID
    if (!mongoose.Types.ObjectId.isValid(project)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID" },
        { status: 400 }
      );
    }

    const parsedDate = new Date(submissionDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid submission date" },
        { status: 400 }
      );
    }

    // Confirm that the project exists
    const existingProject = await Project.findById(project);

    if (!existingProject) {
      return NextResponse.json(
        { success: false, message: "Project not found" },
        { status: 404 }
      );
    }

    // Create deliverable
    const deliverable = await Deliverable.create({
      title: title.trim(),
      description: description?.trim() || "",
      project,
      submissionDate: parsedDate,
      fileUrl: fileUrl?.trim() || "",
      status,
    });

    // Populate project information
    const populatedDeliverable = await Deliverable.findById(
      deliverable._id
    ).populate("project", "title");

    return NextResponse.json(
      {
        success: true,
        message: "Deliverable created successfully",
        data: populatedDeliverable,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to create deliverable");
  }
}
