
import mongoose, { Schema, Model, Types } from "mongoose";

// TypeScript interface for task data
export interface ITask {
  title: string;
  description: string;
  project: Types.ObjectId;
  type: "Task" | "Milestone";
  dueDate: Date;
  priority: "Low" | "Medium" | "High";
  status: "To Do" | "In Progress" | "Completed";
}

// MongoDB schema
const TaskSchema = new Schema<ITask>(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    // Connect task to its project
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    // A record can be either a task or a milestone
    type: {
      type: String,
      enum: ["Task", "Milestone"],
      default: "Task",
    },

    dueDate: {
      type: Date,
      required: [true, "Due date is required"],
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    status: {
      type: String,
      enum: ["To Do", "In Progress", "Completed"],
      default: "To Do",
    },
  },
  { timestamps: true }
);

// Prevent model recompilation during Next.js development
const Task: Model<ITask> =
  mongoose.models.Task ||
  mongoose.model<ITask>("Task", TaskSchema);

export default Task;
