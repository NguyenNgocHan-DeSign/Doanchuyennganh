import Group from "../models/Group.js";
import User from "../models/User.js";
import { StreamChat } from "stream-chat";

// Create a group
export async function createGroup(req, res) {
  try {
    const { name, description, streamChannelId, memberIds = [] } = req.body;
    const userId = req.user.id;

    console.log("createGroup - userId:", userId);
    console.log("createGroup - streamChannelId:", streamChannelId);
    console.log("createGroup - memberIds:", memberIds);

    // Check if group with this streamChannelId already exists
    if (streamChannelId) {
      const existingGroup = await Group.findOne({ streamChannelId });
      if (existingGroup) {
        console.log("Group with streamChannelId already exists:", existingGroup._id);
        return res.status(400).json({ message: "Nhóm với ID kênh này đã tồn tại" });
      }
    }

    // Create new group
    const group = await Group.create({
      name,
      description: description || "",
      owner: userId,
      streamChannelId: streamChannelId || null,
      members: [
        {
          user: userId,
          role: "admin",
        },
        ...memberIds.map(memberId => ({
          user: memberId,
          role: "member",
        }))
      ],
    });

    console.log("Created group:", group._id);
    console.log("Group members:", group.members);

    // Populate the created group
    const populatedGroup = await Group.findById(group._id)
      .populate("owner", "fullName profilePic")
      .populate("members.user", "fullName profilePic");

    console.log("Populated group members:", populatedGroup.members.map(m => ({ userId: m.user._id, role: m.role })));

    res.status(201).json(populatedGroup);
  } catch (error) {
    console.error("Error in createGroup controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get group by stream channel ID
export async function getGroupByStreamChannelId(req, res) {
  try {
    const { streamChannelId } = req.params;
    const userId = req.user.id;

    console.log("getGroupByStreamChannelId - streamChannelId:", streamChannelId);
    console.log("getGroupByStreamChannelId - userId:", userId);

    const group = await Group.findOne({ streamChannelId })
      .populate("owner", "fullName profilePic")
      .populate("members.user", "fullName profilePic");

    if (!group) {
      console.log("Group not found for streamChannelId:", streamChannelId);
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    console.log("Found group:", group._id);
    console.log("Group owner:", group.owner._id);
    console.log("Group members:", group.members.map(m => ({ userId: m.user._id, role: m.role })));

    // Check if user is a member
    if (!group.isMember(userId)) {
      console.log("User is not a member of this group, adding them...");
      
      // Add user as a member if they're not already a member
      group.members.push({
        user: userId,
        role: "member",
      });
      
      await group.save();
      console.log("Added user as member to group");
      
      // Add user to Stream Chat channel if streamChannelId exists
      if (group.streamChannelId) {
        try {
          const streamClient = StreamChat.getInstance(
            process.env.STREAM_API_KEY,
            process.env.STREAM_API_SECRET
          );
          
          const channel = streamClient.channel("team", group.streamChannelId);
          await channel.addMembers([userId]);
          console.log("Added user to Stream Chat channel");
        } catch (streamError) {
          console.error("Error adding user to Stream Chat channel:", streamError.message);
          // Don't fail the request if Stream Chat fails
        }
      }
      
      // Repopulate the group
      const updatedGroup = await Group.findById(group._id)
        .populate("owner", "fullName profilePic")
        .populate("members.user", "fullName profilePic");
      
      return res.status(200).json(updatedGroup);
    }

    res.status(200).json(group);
  } catch (error) {
    console.error("Error in getGroupByStreamChannelId controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get all groups for a user
export async function getUserGroups(req, res) {
  try {
    const userId = req.user.id;

    const groups = await Group.find({
      $or: [
        { owner: userId },
        { "members.user": userId }
      ]
    })
      .populate("owner", "fullName profilePic")
      .populate("members.user", "fullName profilePic")
      .sort({ createdAt: -1 });

    res.status(200).json(groups);
  } catch (error) {
    console.error("Error in getUserGroups controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Add member to group
export async function addGroupMember(req, res) {
  try {
    const { groupId } = req.params;
    const { memberId } = req.body;
    const userId = req.user.id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    // Check if user is admin or owner
    if (!group.isAdmin(userId)) {
      return res.status(403).json({ message: "Bạn không có quyền thêm thành viên" });
    }

    // Check if member already exists
    if (group.isMember(memberId)) {
      return res.status(400).json({ message: "Người dùng đã là thành viên của nhóm này" });
    }

    // Add member
    group.members.push({
      user: memberId,
      role: "member",
    });

    await group.save();

    // Populate the updated group
    const populatedGroup = await Group.findById(group._id)
      .populate("owner", "fullName profilePic")
      .populate("members.user", "fullName profilePic");

    res.status(200).json(populatedGroup);
  } catch (error) {
    console.error("Error in addGroupMember controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Remove member from group
export async function removeGroupMember(req, res) {
  try {
    const { groupId } = req.params;
    const { memberId } = req.body;
    const userId = req.user.id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    // Check if user is admin or owner
    if (!group.isAdmin(userId)) {
      return res.status(403).json({ message: "Bạn không có quyền xóa thành viên" });
    }

    // Cannot remove owner
    if (group.owner.toString() === memberId) {
      return res.status(400).json({ message: "Không thể xóa chủ sở hữu nhóm" });
    }

    // Remove member
    group.members = group.members.filter(
      member => member.user.toString() !== memberId
    );

    await group.save();

    // Populate the updated group
    const populatedGroup = await Group.findById(group._id)
      .populate("owner", "fullName profilePic")
      .populate("members.user", "fullName profilePic");

    res.status(200).json(populatedGroup);
  } catch (error) {
    console.error("Error in removeGroupMember controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Update group
export async function updateGroup(req, res) {
  try {
    const { groupId } = req.params;
    const { name, description } = req.body;
    const userId = req.user.id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    // Check if user is admin or owner
    if (!group.isAdmin(userId)) {
      return res.status(403).json({ message: "You are not authorized to update this group" });
    }

    // Update group
    const updatedGroup = await Group.findByIdAndUpdate(
      groupId,
      {
        name: name || group.name,
        description: description !== undefined ? description : group.description,
      },
      { new: true, runValidators: true }
    )
      .populate("owner", "fullName profilePic")
      .populate("members.user", "fullName profilePic");

    res.status(200).json(updatedGroup);
  } catch (error) {
    console.error("Error in updateGroup controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Delete group
export async function deleteGroup(req, res) {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    // Check if user is owner
    if (!group.isOwner(userId)) {
      return res.status(403).json({ message: "Only the group owner can delete the group" });
    }

    await Group.findByIdAndDelete(groupId);

    res.status(200).json({ message: "Group deleted successfully" });
  } catch (error) {
    console.error("Error in deleteGroup controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}

// Get group members
export async function getGroupMembers(req, res) {
  try {
    const { groupId } = req.params;
    const userId = req.user.id;

    console.log("getGroupMembers - groupId:", groupId);
    console.log("getGroupMembers - userId:", userId);

    const group = await Group.findById(groupId)
      .populate("members.user", "fullName profilePic email");

    console.log("getGroupMembers - Raw group from DB:", JSON.stringify(group, null, 2));
    
    // Also check the raw group without population
    const rawGroup = await Group.findById(groupId);
    console.log("getGroupMembers - Raw group members (not populated):", rawGroup.members);

    if (!group) {
      console.log("Group not found for groupId:", groupId);
      return res.status(404).json({ message: "Không tìm thấy nhóm" });
    }

    console.log("Group found:", group.name);
    console.log("Group members count:", group.members.length);
    console.log("Group members:", group.members.map(m => ({ userId: m.user._id, role: m.role })));
    
    // Check for duplicate members
    const memberIds = group.members.map(m => m.user.toString());
    const uniqueMemberIds = [...new Set(memberIds)];
    if (memberIds.length !== uniqueMemberIds.length) {
      console.log("WARNING: Duplicate members found in group!");
      console.log("All member IDs:", memberIds);
      console.log("Unique member IDs:", uniqueMemberIds);
    }

    // Try to get members from Stream Chat if available
    let streamMembers = [];
    if (group.streamChannelId) {
      try {
        const streamClient = StreamChat.getInstance(
          process.env.STREAM_API_KEY,
          process.env.STREAM_API_SECRET
        );
        
        const channel = streamClient.channel("messaging", group.streamChannelId);
        await channel.query();
        
        streamMembers = Object.values(channel.state.members).map(member => ({
          _id: member.user.id,
          fullName: member.user.name,
          profilePic: member.user.image,
          email: member.user.email || '',
          role: channel.data.created_by?.id === member.user.id ? 'admin' : 'member',
          joinedAt: member.created_at
        }));
        
        console.log("Stream Chat members:", streamMembers);
      } catch (streamError) {
        console.log("Could not fetch Stream Chat members:", streamError.message);
      }
    }
    
    // Use Stream Chat members if available, otherwise use database members
    const membersToUse = streamMembers.length > 0 ? streamMembers : group.members;

    // Check if user is a member (check both Stream Chat and database)
    const isUserMember = streamMembers.length > 0 
      ? streamMembers.some(member => member._id === userId)
      : group.isMember(userId);
    console.log("Is user member:", isUserMember);

    if (!isUserMember && streamMembers.length === 0) {
      console.log("User is not a member and no Stream Chat data, adding them to database...");
      
      // Add user as a member if they're not already a member (only for database groups)
      group.members.push({
        user: userId,
        role: "member",
      });
      
      await group.save();
      console.log("Added user as member to group");
      
      // Repopulate the group
      const updatedGroup = await Group.findById(group._id)
        .populate("members.user", "fullName profilePic email");
      
      const members = updatedGroup.members.map(member => ({
        _id: member.user._id,
        fullName: member.user.fullName,
        profilePic: member.user.profilePic,
        email: member.user.email,
        role: member.role,
        joinedAt: member.joinedAt
      }));

      // Remove duplicates based on _id
      const uniqueMembers = members.filter((member, index, self) => 
        index === self.findIndex(m => m._id.toString() === member._id.toString())
      );

      console.log("Updated members:", uniqueMembers);
      return res.status(200).json(uniqueMembers);
    }

    // Return the members (from Stream Chat or database)
    let members;
    if (streamMembers.length > 0) {
      members = streamMembers;
    } else {
      members = group.members.map(member => ({
        _id: member.user._id,
        fullName: member.user.fullName,
        profilePic: member.user.profilePic,
        email: member.user.email,
        role: member.role,
        joinedAt: member.joinedAt
      }));
    }

    // Remove duplicates based on _id
    const uniqueMembers = members.filter((member, index, self) => 
      index === self.findIndex(m => m._id.toString() === member._id.toString())
    );

    console.log("Returning members:", uniqueMembers);
    res.status(200).json(uniqueMembers);
  } catch (error) {
    console.error("Error in getGroupMembers controller:", error.message);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}