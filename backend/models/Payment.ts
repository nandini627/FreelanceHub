
import mongoose, { Schema, Model, Types } from "mongoose";

export interface IPayment {
  project: Types.ObjectId;
  amount: number;
  paymentDate: Date;
  paymentMethod: "Cash" | "UPI" | "Bank Transfer" | "Card" | "Other";
  paymentType: "Advance" | "Milestone" | "Final";
  notes: string;
}

const PaymentSchema = new Schema<IPayment>(
  {
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: [true, "Project is required"],
    },

    amount: {
      type: Number,
      required: [true, "Payment amount is required"],
      min: [1, "Payment must be greater than zero"],
    },

    paymentDate: {
      type: Date,
      required: [true, "Payment date is required"],
    },

    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Bank Transfer", "Card", "Other"],
      required: true,
    },

    paymentType: {
      type: String,
      enum: ["Advance", "Milestone", "Final"],
      default: "Advance",
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

const Payment: Model<IPayment> =
  mongoose.models.Payment ||
  mongoose.model<IPayment>("Payment", PaymentSchema);

export default Payment;
