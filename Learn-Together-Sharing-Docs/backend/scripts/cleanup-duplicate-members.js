import mongoose from "mongoose";
import Group from "../src/models/Group.js";
import dotenv from "dotenv";

dotenv.config();

const cleanupDuplicateMembers = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    const groups = await Group.find({});
    console.log(`Found ${groups.length} groups`);

    for (const group of groups) {
      const originalCount = group.members.length;
      
      // Remove duplicate members based on user ID
      const uniqueMembers = [];
      const seenUserIds = new Set();
      
      for (const member of group.members) {
        const userId = member.user.toString();
        if (!seenUserIds.has(userId)) {
          seenUserIds.add(userId);
          uniqueMembers.push(member);
        } else {
          console.log(`Removing duplicate member ${userId} from group ${group.name}`);
        }
      }

      if (uniqueMembers.length !== originalCount) {
        group.members = uniqueMembers;
        await group.save();
        console.log(`Cleaned up group "${group.name}": ${originalCount} -> ${uniqueMembers.length} members`);
      }
    }

    console.log("Cleanup completed!");
    process.exit(0);
  } catch (error) {
    console.error("Error during cleanup:", error);
    process.exit(1);
  }
};

cleanupDuplicateMembers();
