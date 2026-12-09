
import mongoose, { Schema, Model, Types } from "mongoose";

// TypeScript interface for Project
export interface IProject {
  title: string;
  description: string;

  // Reference to the Client collection
  client: Types.ObjectId;

  budget: number;
  startDate: Date;
  deadline: Date;

  status:
    | "Planning"
    | "In Progress"
    | "On Hold"
    | "Completed"
    | "Cancelled";

  priority: "Low" | "Medium" | "High";
}

// Project Schema
const ProjectSchema = new Schema<IProject>(
  {
    title: {
      type: String,
      required: [true, "Project title is required"],
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    client: {
      type: Schema.Types.ObjectId,
      ref: "Client",
      required: [true, "A client must be selected"],
    },

    budget: {
      type: Number,
      required: [true, "Project budget is required"],
      min: [0, "Budget cannot be negative"],
    },

    startDate: {
      type: Date,
      required: [true, "Start date is required"],
    },

    deadline: {
      type: Date,
      required: [true, "Project deadline is required"],
    },

    status: {
      type: String,
      enum: [
        "Planning",
        "In Progress",
        "On Hold",
        "Completed",
        "Cancelled",
      ],
      default: "Planning",
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },
  },
  {
    timestamps: true,
  }
);

// Reuse existing model during Next.js hot reload
const Project: Model<IProject> =
  mongoose.models.Project ||
  mongoose.model<IProject>("Project", ProjectSchema);

export default Project;
