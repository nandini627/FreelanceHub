
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import connectDB from "@/backend/config/mongodb";
import Task from "@/backend/models/Task";
import Project from "@/backend/models/Project";
import { handleApiError } from "@/backend/lib/api-error";

// GET: Fetch a single task by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid task ID" },
        { status: 400 }
      );
    }

    const task = await Task.findById(id).populate("project", "title");

    if (!task) {
      return NextResponse.json(
        { success: false, message: "Task not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, data: task });
  } catch (error) {
    return handleApiError(error, "Failed to fetch task");
  }
}

// PUT: Update an existing task or milestone (supports partial updates such as status)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    // Validate task ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid task ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const {
      title,
      description,
      project,
      dueDate,
      priority,
      status,
      type,
    } = body;

    const updateFields: Record<string, unknown> = {};

    if (title !== undefined) {
      if (!String(title).trim()) {
        return NextResponse.json(
          { success: false, message: "Task title cannot be empty" },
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

    if (dueDate !== undefined) {
      const parsedDueDate = new Date(dueDate);
      if (Number.isNaN(parsedDueDate.getTime())) {
        return NextResponse.json(
          { success: false, message: "Invalid due date" },
          { status: 400 }
        );
      }
      updateFields.dueDate = parsedDueDate;
    }

    if (priority !== undefined) {
      updateFields.priority = priority;
    }

    if (status !== undefined) {
      updateFields.status = status;
    }

    if (type !== undefined) {
      updateFields.type = type;
    }

    if (Object.keys(updateFields).length === 0) {
      return NextResponse.json(
        { success: false, message: "No fields provided to update" },
        { status: 400 }
      );
    }

    // Update task in MongoDB
    const updatedTask = await Task.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    }).populate("project", "title");

    if (!updatedTask) {
      return NextResponse.json(
        { success: false, message: "Task not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Task updated successfully",
      data: updatedTask,
    });
  } catch (error) {
    return handleApiError(error, "Failed to update task");
  }
}

// DELETE: Delete a task or milestone
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    // Validate task ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid task ID" },
        { status: 400 }
      );
    }

    const deletedTask = await Task.findByIdAndDelete(id);

    if (!deletedTask) {
      return NextResponse.json(
        { success: false, message: "Task not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (error) {
    return handleApiError(error, "Failed to delete task");
  }
}
