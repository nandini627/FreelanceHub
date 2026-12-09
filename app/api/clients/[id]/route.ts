
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/backend/config/mongodb";
import Client from "@/backend/models/Client";
import Project from "@/backend/models/Project";
import { handleApiError } from "@/backend/lib/api-error";

// PUT: Update an existing client
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid client ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { name, email, phone, company, notes, status } = body;

    if (!name?.trim() || !email?.trim() || !phone?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "Name, email, and phone are required",
        },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check whether another client already uses this email
    const existingClient = await Client.findOne({
      email: normalizedEmail,
      _id: { $ne: id },
    });

    if (existingClient) {
      return NextResponse.json(
        {
          success: false,
          message: "Another client already uses this email",
        },
        { status: 409 }
      );
    }

    const updateFields: Record<string, unknown> = {
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      company: company?.trim() || "",
    };

    if (notes !== undefined) {
      updateFields.notes = typeof notes === "string" ? notes.trim() : "";
    }

    if (status !== undefined) {
      updateFields.status = status;
    }

    // Update the client in MongoDB
    const updatedClient = await Client.findByIdAndUpdate(
      id,
      updateFields,
      { new: true, runValidators: true }
    ).lean();

    if (!updatedClient) {
      return NextResponse.json(
        { success: false, message: "Client not found" },
        { status: 404 }
      );
    }

    const projectCount = await Project.countDocuments({ client: id });

    return NextResponse.json(
      {
        success: true,
        message: "Client updated successfully",
        data: { ...updatedClient, projects: projectCount },
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to update client");
  }
}

// DELETE: Safely delete a client when no projects reference it
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid client ID" },
        { status: 400 }
      );
    }

    // Prevent leaving orphaned projects
    const linkedProjects = await Project.countDocuments({ client: id });
    if (linkedProjects > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot delete client because ${linkedProjects} project${linkedProjects === 1 ? " is" : "s are"} linked to them. Delete or reassign those projects first.`,
        },
        { status: 409 }
      );
    }

    // Find and delete the client
    const deletedClient = await Client.findByIdAndDelete(id);

    if (!deletedClient) {
      return NextResponse.json(
        { success: false, message: "Client not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Client deleted successfully",
        data: deletedClient,
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to delete client");
  }
}

// GET: Fetch one client by MongoDB ID
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const { id } = await params;

    // Validate MongoDB ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid client ID" },
        { status: 400 }
      );
    }

    // Find client in MongoDB
    const client = await Client.findById(id);

    if (!client) {
      return NextResponse.json(
        { success: false, message: "Client not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: client,
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to fetch client");
  }
}

