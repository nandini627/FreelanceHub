
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/backend/config/mongodb";
import Task from "@/backend/models/Task";
import Project from "@/backend/models/Project";
import { handleApiError } from "@/backend/lib/api-error";

// GET: Fetch all tasks or tasks belonging to a specific project
export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const projectId = request.nextUrl.searchParams.get("projectId");

    // Build query depending on whether projectId is provided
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

    const tasks = await Task.find(filter)
      .populate("project", "title")
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    return handleApiError(error, "Failed to fetch tasks");
  }
}

// POST: Create a new task or milestone
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const body = await request.json();

    const {
      title,
      description,
      project,
      type,
      dueDate,
      priority,
      status,
    } = body;

    // Validate required fields
    if (!title?.trim() || !project || !dueDate) {
      return NextResponse.json(
        {
          success: false,
          message: "Title, project and due date are required",
        },
        { status: 400 }
      );
    }

    // Validate MongoDB project ID
    if (!mongoose.Types.ObjectId.isValid(project)) {
      return NextResponse.json(
        { success: false, message: "Invalid project ID" },
        { status: 400 }
      );
    }

    const parsedDueDate = new Date(dueDate);
    if (Number.isNaN(parsedDueDate.getTime())) {
      return NextResponse.json(
        { success: false, message: "Invalid due date" },
        { status: 400 }
      );
    }

    // Check whether the selected project exists
    const existingProject = await Project.findById(project);

    if (!existingProject) {
      return NextResponse.json(
        { success: false, message: "Project not found" },
        { status: 404 }
      );
    }

    // Create task
    const task = await Task.create({
      title: title.trim(),
      description: description?.trim() || "",
      project,
      type,
      dueDate: parsedDueDate,
      priority,
      status,
    });

    // Return populated project information
    const populatedTask = await Task.findById(task._id)
      .populate("project", "title");

    return NextResponse.json(
      {
        success: true,
        message: "Task created successfully",
        data: populatedTask,
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to create task");
  }
}
