import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  username: { type: String, required: true, trim: true },
  password: { type: String, required: true, select: false },
  createdAt: { type: Date, default: Date.now },
  contacts: { type: [{ _id: false, name: String, phone: String }], default: [] },
  sosMessage: { type: String, default: "" },
  // Raised on password reset, which signs out every existing session.
  tokenVersion: { type: Number, default: 0 },
  resetHash: { type: String, select: false },
  resetExpires: { type: Date, select: false },
});

export default mongoose.model("User", userSchema);
