import mongoose, { Schema, Model, Types } from "mongoose";

export interface ISettings {
  user: Types.ObjectId;
  defaultPaymentMethod: "Cash" | "UPI" | "Bank Transfer" | "Card" | "Other";
  defaultProjectPriority: "Low" | "Medium" | "High";
  defaultHourlyRate: number;
  taxRate: number;
  invoicePrefix: string;
  overdueReminders: boolean;
}

const SettingsSchema = new Schema<ISettings>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    defaultPaymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Bank Transfer", "Card", "Other"],
      default: "UPI",
    },
    defaultProjectPriority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },
    defaultHourlyRate: {
      type: Number,
      min: [0, "Hourly rate cannot be negative"],
      default: 0,
    },
    taxRate: {
      type: Number,
      min: [0, "Tax rate cannot be negative"],
      max: [100, "Tax rate cannot exceed 100%"],
      default: 0,
    },
    invoicePrefix: {
      type: String,
      trim: true,
      default: "FH-",
    },
    overdueReminders: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Settings: Model<ISettings> =
  mongoose.models.Settings ||
  mongoose.model<ISettings>("Settings", SettingsSchema);

export default Settings;
