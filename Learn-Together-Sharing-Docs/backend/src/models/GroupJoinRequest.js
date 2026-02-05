import mongoose from "mongoose";

const groupJoinRequestSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InvitePost",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    message: {
      type: String,
      maxlength: 500,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Index để tránh duplicate requests
groupJoinRequestSchema.index({ group: 1, user: 1, post: 1 }, { unique: true });
groupJoinRequestSchema.index({ post: 1 });
groupJoinRequestSchema.index({ user: 1 });
groupJoinRequestSchema.index({ status: 1 });

const GroupJoinRequest = mongoose.model("GroupJoinRequest", groupJoinRequestSchema);

export default GroupJoinRequest;

