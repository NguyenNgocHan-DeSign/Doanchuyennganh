import mongoose from "mongoose";

const todoListSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true,
      unique: true, // 1-1 relationship with Group
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      default: "Group Tasks",
    },
    description: {
      type: String,
      maxlength: 500,
      default: "",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for better performance
todoListSchema.index({ group: 1 });
todoListSchema.index({ createdBy: 1 });

// Method to check if user has access to this todolist
todoListSchema.methods.hasAccess = async function (userId) {
  const Group = mongoose.model("Group");
  const group = await Group.findById(this.group);
  return group && group.isMember(userId);
};

const TodoList = mongoose.model("TodoList", todoListSchema);

export default TodoList;
