import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      select: false,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: function () {
        return !this.buyer;
      },
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: function () {
        return !this.items?.length;
      },
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
        unitPrice: { type: Number, required: true, min: 0 },
      },
    ],
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    cancellationRequestedAt: { type: Date },
    cancellationRequestStatus: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
    },
    inventoryTracked: { type: Boolean, default: false },
    inventoryReserved: { type: Boolean, default: false },
    quantity: {
      type: Number,
      required: function () {
        return !this.items?.length;
      },
      min: 1,
      validate: Number.isInteger,
    },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ["Processing", "Shipped", "Out for delivery", "Delivered", "Cancelled"],
      default: "Processing",
    },
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
