import mongoose from "mongoose";

const invitePostSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      // Không giới hạn maxlength vì có thể chứa HTML với ảnh base64
      // Giới hạn thực tế sẽ được xử lý ở application level (50MB body limit)
    },
    images: {
      type: [String],
      default: [],
      // Lưu các URL của ảnh đã upload
    },
    isFlagged: {
      type: Boolean,
      default: false,
    },
    moderationReason: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

invitePostSchema.index({ group: 1, createdAt: -1 });

const InvitePost = mongoose.model("InvitePost", invitePostSchema);

export default InvitePost;


