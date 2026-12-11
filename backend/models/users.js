import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    storeName: {
      type: String,
      trim: true,
      required: function () {
        return this.role !== "Customer";
      },
    },
    role: {
      type: String,
      enum: ["Customer", "Seller", "Store administrator"],
      default: "Store administrator",
      immutable: true,
    },
    passwordSalt: { type: String, required: true, select: false },
    passwordHash: { type: String, required: true, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
