import mongoose from "mongoose";

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    description: {
      type: String,
      maxlength: 200,
      default: "",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    members: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        joinedAt: {
          type: Date,
          default: Date.now,
        },
        role: {
          type: String,
          enum: ["member", "admin"],
          default: "member",
        },
      },
    ],
    invitations: [
      {
        email: {
          type: String,
          required: true,
        },
        invitedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        invitedAt: {
          type: Date,
          default: Date.now,
        },
        status: {
          type: String,
          enum: ["pending", "accepted", "declined"],
          default: "pending",
        },
      },
    ],
    isPrivate: {
      type: Boolean,
      default: true,
    },
    maxMembers: {
      type: Number,
      default: 50,
    },
    streamChannelId: {
      type: String,
      unique: true,
      sparse: true, // allows multiple null values
    },
  },
  {
    timestamps: true,
  }
);

// Index for better performance
groupSchema.index({ owner: 1 });
groupSchema.index({ "members.user": 1 });
groupSchema.index({ name: 1 });
groupSchema.index({ streamChannelId: 1 });

// Virtual for member count
groupSchema.virtual("memberCount").get(function () {
  return this.members.length;
});

// Method to check if user is owner
groupSchema.methods.isOwner = function (userId) {
  return this.owner.toString() === userId.toString();
};

// Method to check if user is member
groupSchema.methods.isMember = function (userId) {
  return this.members.some(
    (member) => member.user.toString() === userId.toString()
  );
};

// Method to check if user is admin
groupSchema.methods.isAdmin = function (userId) {
  const member = this.members.find(
    (member) => member.user.toString() === userId.toString()
  );
  return member && (member.role === "admin" || this.isOwner(userId));
};

const Group = mongoose.model("Group", groupSchema);

export default Group;
