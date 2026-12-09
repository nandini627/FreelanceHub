
import { NextResponse } from "next/server";

import connectDB from "@/backend/config/mongodb";
import Client from "@/backend/models/Client";
import Project from "@/backend/models/Project";
import Payment from "@/backend/models/Payment";
import Task from "@/backend/models/Task";
import Deliverable from "@/backend/models/Deliverable";
import { handleApiError } from "@/backend/lib/api-error";

export interface ActivityItem {
  id: string;
  kind: "client" | "project" | "task" | "deliverable" | "payment";
  title: string;
  description: string;
  timestamp: string;
  href?: string;
}

export async function GET() {
  try {
    await connectDB();

    const [
      totalClients,
      projects,
      paymentTotalsByProject,
      totalPaymentAgg,
      recentClients,
      recentProjects,
      recentTasks,
      recentDeliverables,
      recentPayments,
    ] = await Promise.all([
      Client.countDocuments(),
      Project.find({}, "_id title budget status createdAt updatedAt")
        .populate("client", "name")
        .lean(),
      Payment.aggregate([
        {
          $group: {
            _id: "$project",
            totalPaid: { $sum: "$amount" },
          },
        },
      ]),
      Payment.aggregate([
        {
          $group: {
            _id: null,
            totalReceived: { $sum: "$amount" },
          },
        },
      ]),
      Client.find({}, "name company createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Project.find({}, "title status createdAt updatedAt")
        .populate("client", "name")
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),
      Task.find({}, "title status createdAt updatedAt project")
        .populate("project", "title")
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),
      Deliverable.find({}, "title status createdAt updatedAt project")
        .populate("project", "title")
        .sort({ updatedAt: -1 })
        .limit(5)
        .lean(),
      Payment.find({}, "amount paymentDate createdAt project")
        .populate("project", "title")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const paidByProject = new Map<string, number>();
    for (const entry of paymentTotalsByProject) {
      if (entry._id) {
        paidByProject.set(String(entry._id), Number(entry.totalPaid) || 0);
      }
    }

    let totalBudget = 0;
    let outstanding = 0;
    let activeProjects = 0;
    let completedProjects = 0;

    for (const project of projects) {
      const budget = Number(project.budget) || 0;
      totalBudget += budget;

      if (project.status === "In Progress") activeProjects += 1;
      if (project.status === "Completed") completedProjects += 1;

      const paid = paidByProject.get(String(project._id)) ?? 0;
      outstanding += Math.max(0, budget - paid);
    }

    const totalReceived = Number(totalPaymentAgg[0]?.totalReceived) || 0;

    // Assemble real recent activity sorted by timestamp descending
    const activities: ActivityItem[] = [];

    for (const c of recentClients) {
      const createdAt = (c as { createdAt?: Date }).createdAt;
      if (createdAt) {
        activities.push({
          id: `client-${c._id}`,
          kind: "client",
          title: "New client added",
          description: c.company ? `${c.name} (${c.company})` : c.name,
          timestamp: new Date(createdAt).toISOString(),
          href: `/clients/${c._id}`,
        });
      }
    }

    for (const p of recentProjects) {
      const createdAt = (p as { createdAt?: Date }).createdAt;
      const updatedAt = (p as { updatedAt?: Date }).updatedAt;
      const ts = updatedAt || createdAt;
      if (ts) {
        const isUpdated =
          createdAt &&
          updatedAt &&
          new Date(updatedAt).getTime() - new Date(createdAt).getTime() > 5000;
        const clientObj = p.client as unknown as { name?: string } | null;
        activities.push({
          id: `project-${p._id}`,
          kind: "project",
          title: isUpdated ? "Project updated" : "New project created",
          description: clientObj?.name
            ? `${p.title} • ${clientObj.name} (${p.status})`
            : `${p.title} (${p.status})`,
          timestamp: new Date(ts).toISOString(),
          href: `/projects/${p._id}`,
        });
      }
    }

    for (const t of recentTasks) {
      const createdAt = (t as { createdAt?: Date }).createdAt;
      const updatedAt = (t as { updatedAt?: Date }).updatedAt;
      const ts = updatedAt || createdAt;
      if (ts) {
        const projObj = t.project as unknown as { _id?: string; title?: string } | null;
        activities.push({
          id: `task-${t._id}`,
          kind: "task",
          title: t.status === "Completed" ? "Task completed" : "Task updated",
          description: projObj?.title ? `${t.title} • ${projObj.title}` : t.title,
          timestamp: new Date(ts).toISOString(),
          href: projObj?._id ? `/projects/${projObj._id}` : "/tasks",
        });
      }
    }

    for (const d of recentDeliverables) {
      const createdAt = (d as { createdAt?: Date }).createdAt;
      const updatedAt = (d as { updatedAt?: Date }).updatedAt;
      const ts = updatedAt || createdAt;
      if (ts) {
        const projObj = d.project as unknown as { _id?: string; title?: string } | null;
        activities.push({
          id: `deliverable-${d._id}`,
          kind: "deliverable",
          title:
            d.status === "Approved"
              ? "Deliverable approved"
              : d.status === "Submitted"
                ? "Deliverable submitted"
                : "Deliverable updated",
          description: projObj?.title ? `${d.title} • ${projObj.title}` : d.title,
          timestamp: new Date(ts).toISOString(),
          href: projObj?._id ? `/projects/${projObj._id}` : "/deliverables",
        });
      }
    }

    for (const pay of recentPayments) {
      const createdAt = (pay as { createdAt?: Date }).createdAt;
      const ts = createdAt || pay.paymentDate;
      if (ts) {
        const projObj = pay.project as unknown as { _id?: string; title?: string } | null;
        const formatted = new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 0,
        }).format(Number(pay.amount) || 0);

        activities.push({
          id: `payment-${pay._id}`,
          kind: "payment",
          title: "Payment recorded",
          description: projObj?.title
            ? `${formatted} for ${projObj.title}`
            : formatted,
          timestamp: new Date(ts).toISOString(),
          href: projObj?._id ? `/projects/${projObj._id}` : "/payments",
        });
      }
    }

    const recentActivity = activities
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
      .slice(0, 8);

    return NextResponse.json({
      success: true,
      data: {
        totalClients,
        totalProjects: projects.length,
        activeProjects,
        completedProjects,
        totalBudget,
        totalReceived,
        outstanding,
        recentActivity,
      },
    });
  } catch (error) {
    return handleApiError(error, "Failed to fetch dashboard data");
  }
}
