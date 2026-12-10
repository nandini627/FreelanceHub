
import mongoose, { Schema, Model, Types } from "mongoose";

export interface IDeliverable {
  title: string;
  description: string;
  project: Types.ObjectId;
  submissionDate: Date;
  fileUrl: string;
  status: "Pending" | "Submitted" | "Approved" | "Revision Required";
}

const DeliverableSchema = new Schema<IDeliverable>(
  {
    title: {
      type: String,
      required: [true, "Deliverable title is required"],
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "A project must be selected"],
    },

    submissionDate: {
      type: Date,
      required: [true, "Submission date is required"],
    },

    fileUrl: {
      type: String,
      trim: true,
      default: "",
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Submitted",
        "Approved",
        "Revision Required",
      ],
      default: "Pending",
    },
  },
  { timestamps: true }
);

const Deliverable: Model<IDeliverable> =
  mongoose.models.Deliverable ||
  mongoose.model<IDeliverable>("Deliverable", DeliverableSchema);

export default Deliverable;
