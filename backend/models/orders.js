import mongoose from "mongoose";

const checkoutAddressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
    line2: { type: String, trim: true, maxlength: 200, default: "" },
    city: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    region: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    postalCode: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 20,
      match: /^[A-Za-z0-9][A-Za-z0-9 -]{0,18}[A-Za-z0-9]$/,
    },
    country: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  },
  { _id: false }
);

const checkoutDetailsSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, minlength: 3, maxlength: 254 },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
      validate: {
        validator: (value) => {
          const digitCount = value.replace(/\D/g, "").length;
          return /^\+?[0-9][0-9\s()-]*$/.test(value) && digitCount >= 7 && digitCount <= 15;
        },
        message: "Phone number must contain 7 to 15 digits.",
      },
    },
    address: { type: checkoutAddressSchema, required: true },
    paymentMethod: {
      type: String,
      required: true,
      enum: ["Cash on delivery", "Card on delivery"],
    },
  },
  { _id: false }
);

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
    checkout: {
      type: checkoutDetailsSchema,
      required: function () {
        return Boolean(this.buyer);
      },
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
