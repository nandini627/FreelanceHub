
import { NextResponse } from "next/server";
import connectDB from "@/backend/config/mongodb";
import Client from "@/backend/models/Client";
import Project from "@/backend/models/Project";
import { handleApiError } from "@/backend/lib/api-error";

// GET: Fetch all clients with linked project count
export async function GET() {
  try {
    await connectDB();

    const [clients, projectCounts] = await Promise.all([
      Client.find().sort({ createdAt: -1 }).lean(),
      Project.aggregate([
        {
          $group: {
            _id: "$client",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const countMap = new Map<string, number>();
    for (const item of projectCounts) {
      if (item._id) {
        countMap.set(String(item._id), item.count);
      }
    }

    const clientsWithCounts = clients.map((client) => ({
      ...client,
      projects: countMap.get(String(client._id)) ?? 0,
    }));

    return NextResponse.json(
      {
        success: true,
        count: clientsWithCounts.length,
        data: clientsWithCounts,
      },
      { status: 200 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to fetch clients");
  }
}

// POST: Add a new client
export async function POST(request: Request) {
  try {
    await connectDB();

    const body = await request.json();

    const { name, email, phone, company, notes, status } = body;

    // Validate required fields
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

    // Check whether email already exists
    const existingClient = await Client.findOne({
      email: normalizedEmail,
    });

    if (existingClient) {
      return NextResponse.json(
        {
          success: false,
          message: "A client with this email already exists",
        },
        { status: 409 }
      );
    }

    // Save client in MongoDB
    const newClient = await Client.create({
      name: name.trim(),
      email: normalizedEmail,
      phone: phone.trim(),
      company: company?.trim() || "",
      notes: notes?.trim() || "",
      ...(status ? { status } : {}),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Client added successfully",
        data: { ...newClient.toObject(), projects: 0 },
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error, "Failed to add client");
  }
}
