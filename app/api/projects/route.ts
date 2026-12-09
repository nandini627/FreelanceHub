
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/backend/config/mongodb";
import Project from "@/backend/models/Project";
import Client from "@/backend/models/Client";
import { handleApiError } from "@/backend/lib/api-error";

// GET: Fetch all projects (optionally filtered by clientId)
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const clientId = request.nextUrl.searchParams.get("clientId");
    const filter: Record<string, unknown> = {};

    if (clientId) {
      if (!mongoose.Types.ObjectId.isValid(clientId)) {
        return NextResponse.json(
          { success: false, message: "Invalid client ID" },
          { status: 400 }
        );
      }
      filter.client = clientId;
    }

    const projects = await Project.find(filter)
      .populate("client", "name company email")
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (error) {
    return handleApiError(error, "Failed to fetch projects");
  }
}

// POST: Create a new project
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();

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

    // Validate required fields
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

    // Check whether the selected client exists
    const existingClient = await Client.findById(client);

    if (!existingClient) {
      return NextResponse.json(
        { success: false, message: "Selected client does not exist" },
        { status: 404 }
      );
    }

    // Create project
    const project = await Project.create({
      title: title.trim(),
      description: description?.trim() || "",
      client,
      budget: numericBudget,
      startDate: parsedStart,
      deadline: parsedDeadline,
      status,
      priority,
    });

    // Return project with client details
    const populatedProject = await Project.findById(project._id).populate(
      "client",
      "name company email"
    );

    return NextResponse.json(
      {
        success: true,
        message: "Project created successfully",
        data: populatedProject,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to create project");
  }
}
