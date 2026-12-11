import mongoose from "mongoose";
import { appointmentTimeSlots, serviceOptions } from "../utils/serviceCatalog.js";

const appointmentSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    serviceTypeId: {
      type: String,
      required: true,
      enum: serviceOptions.map((option) => option.id),
    },
    serviceCategory: { type: String, required: true, trim: true },
    serviceType: { type: String, required: true, trim: true },
    appointmentDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    appointmentTime: {
      type: String,
      required: true,
      enum: appointmentTimeSlots,
    },
    slotReservationKey: { type: String, select: false },
    deviceModel: { type: String, required: true, trim: true, maxlength: 100 },
    contactPhone: { type: String, required: true, trim: true, maxlength: 40 },
    issueDetails: { type: String, trim: true, maxlength: 1000, default: "" },
    estimateMin: { type: Number, required: true, min: 500, max: 4000 },
    estimateMax: { type: Number, required: true, min: 500, max: 4000 },
    confirmedPrice: { type: Number, min: 500, max: 4000 },
    basicCleaningIncluded: { type: Boolean, default: false },
    paymentMethod: { type: String, enum: ["Cash"], default: "Cash", immutable: true },
    status: {
      type: String,
      enum: ["Requested", "Confirmed", "Declined", "Completed"],
      default: "Requested",
    },
  },
  { timestamps: true }
);

appointmentSchema.index({ seller: 1, appointmentDate: 1, appointmentTime: 1 });
appointmentSchema.index({ slotReservationKey: 1 }, { unique: true, sparse: true });

export default mongoose.model("Appointment", appointmentSchema);
