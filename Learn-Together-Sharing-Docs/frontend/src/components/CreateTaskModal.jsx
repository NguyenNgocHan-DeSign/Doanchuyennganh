import { useState, useRef, useEffect } from "react";
import { X, AtSign, Users, Send } from "lucide-react";
import toast from "react-hot-toast";
import { getAvatarUrl } from "../lib/utils";

const CreateTaskModal = ({ isOpen, onClose, groupMembers, onCreateTask, groupId }) => {
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [assignedTo, setAssignedTo] = useState([]); // Array of user IDs
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [mentionSearch, setMentionSearch] = useState("");
  const [cursorPosition, setCursorPosition] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      // Reset form khi đóng modal
      setTaskTitle("");
      setTaskDescription("");
      setAssignedTo([]);
      setShowMentionDropdown(false);
      setMentionSearch("");
    }
  }, [isOpen]);

  // Lọc members theo search
  const filteredMembers = groupMembers.filter(member => 
    member.fullName?.toLowerCase().includes(mentionSearch.toLowerCase())
  );

  // Xử lý khi gõ @ để mention
  const handleTitleChange = (e) => {
    const value = e.target.value;
    const cursorPos = e.target.selectionStart;
    
    setTaskTitle(value);
    setCursorPosition(cursorPos);

    // Kiểm tra xem có đang gõ @ không
    const textBeforeCursor = value.substring(0, cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIndex !== -1 && lastAtIndex === cursorPos - 1) {
      // Vừa gõ @
      setShowMentionDropdown(true);
      setMentionSearch("");
    } else if (lastAtIndex !== -1 && cursorPos > lastAtIndex) {
      // Đang gõ sau @
      const searchText = textBeforeCursor.substring(lastAtIndex + 1);
      if (!searchText.includes(' ')) {
        setShowMentionDropdown(true);
        setMentionSearch(searchText);
      } else {
        setShowMentionDropdown(false);
      }
    } else {
      setShowMentionDropdown(false);
    }
  };

  // Chọn mention từ dropdown
  const selectMention = (member) => {
    const textBeforeCursor = taskTitle.substring(0, cursorPosition);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIndex !== -1) {
      const beforeAt = taskTitle.substring(0, lastAtIndex);
      const afterCursor = taskTitle.substring(cursorPosition);
      const mentionText = `@${member.fullName}`;
      
      setTaskTitle(beforeAt + mentionText + ' ' + afterCursor);
      
      // Thêm vào danh sách assigned
      if (!assignedTo.includes(member._id)) {
        setAssignedTo([...assignedTo, member._id]);
      }
    }
    
    setShowMentionDropdown(false);
    setMentionSearch("");
    inputRef.current?.focus();
  };

  // Chọn @all
  const selectAll = () => {
    const textBeforeCursor = taskTitle.substring(0, cursorPosition);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIndex !== -1) {
      const beforeAt = taskTitle.substring(0, lastAtIndex);
      const afterCursor = taskTitle.substring(cursorPosition);
      
      setTaskTitle(beforeAt + '@all ' + afterCursor);
      
      // Assign cho tất cả members
      setAssignedTo(groupMembers.map(m => m._id));
    }
    
    setShowMentionDropdown(false);
    setMentionSearch("");
    inputRef.current?.focus();
  };

  // Xóa assigned user
  const removeAssigned = (userId) => {
    setAssignedTo(assignedTo.filter(id => id !== userId));
    
    // Xóa mention trong title nếu có
    const member = groupMembers.find(m => m._id === userId);
    if (member) {
      setTaskTitle(taskTitle.replace(`@${member.fullName}`, '').trim());
    }
  };

  // Submit task
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!taskTitle.trim()) {
      toast.error("Vui lòng nhập tiêu đề nhiệm vụ");
      return;
    }

    if (assignedTo.length === 0) {
      toast.error("Vui lòng chọn người được giao nhiệm vụ");
      return;
    }

    try {
      await onCreateTask({
        title: taskTitle.trim(),
        description: taskDescription.trim(),
        assignedTo: assignedTo,
        groupId: groupId,
      });
      
      toast.success("Đã tạo nhiệm vụ thành công!");
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Không thể tạo nhiệm vụ");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-base-100 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-bold">Thêm Nhiệm Vụ Mới</h2>
          <button onClick={onClose} className="btn btn-ghost btn-sm btn-circle">
            <X className="size-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Tiêu đề với mention */}
          <div className="form-control relative">
            <label className="label">
              <span className="label-text font-semibold">
                Tiêu đề nhiệm vụ
                <span className="text-error ml-1">*</span>
              </span>
            </label>
            <input
              ref={inputRef}
              type="text"
              className="input input-bordered"
              placeholder="Nhập tiêu đề (gõ @ để tag người)"
              value={taskTitle}
              onChange={handleTitleChange}
              autoComplete="off"
            />
            
            {/* Mention Dropdown */}
            {showMentionDropdown && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg max-h-60 overflow-y-auto z-10">
                {/* Option @all */}
                <button
                  type="button"
                  onClick={selectAll}
                  className="w-full flex items-center gap-2 p-3 hover:bg-base-200 transition"
                >
                  <Users className="size-5 text-primary" />
                  <div className="text-left">
                    <p className="font-semibold">@all</p>
                    <p className="text-xs opacity-70">Giao cho tất cả thành viên</p>
                  </div>
                </button>
                
                <div className="divider my-0"></div>
                
                {/* Danh sách members */}
                {filteredMembers.length > 0 ? (
                  filteredMembers.map(member => (
                    <button
                      key={member._id}
                      type="button"
                      onClick={() => selectMention(member)}
                      className="w-full flex items-center gap-2 p-3 hover:bg-base-200 transition"
                    >
                      <div className="avatar">
                        <div className="w-8 rounded-full">
                          <img src={getAvatarUrl(member.profilePic)} alt={member.fullName} />
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-sm">@{member.fullName}</p>
                        <p className="text-xs opacity-70">{member.email}</p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="p-3 text-center opacity-70 text-sm">
                    Không tìm thấy thành viên
                  </div>
                )}
              </div>
            )}
            
            <label className="label">
              <span className="label-text-alt opacity-70">
                Gõ @ để tag người hoặc @all để giao cho tất cả
              </span>
            </label>
          </div>

          {/* Mô tả */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">Mô tả chi tiết</span>
            </label>
            <textarea
              className="textarea textarea-bordered h-24"
              placeholder="Nhập mô tả nhiệm vụ, yêu cầu cụ thể..."
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
            />
          </div>

          {/* Danh sách người được giao */}
          {assignedTo.length > 0 && (
            <div className="form-control">
              <label className="label">
                <span className="label-text font-semibold">
                  Người được giao ({assignedTo.length})
                </span>
              </label>
              <div className="flex flex-wrap gap-2">
                {assignedTo.map(userId => {
                  const member = groupMembers.find(m => m._id === userId);
                  if (!member) return null;
                  
                  return (
                    <div key={userId} className="badge badge-primary gap-2 p-3">
                      <div className="avatar">
                        <div className="w-5 rounded-full">
                          <img src={getAvatarUrl(member.profilePic)} alt={member.fullName} />
                        </div>
                      </div>
                      <span>{member.fullName}</span>
                      <button
                        type="button"
                        onClick={() => removeAssigned(userId)}
                        className="btn btn-ghost btn-xs btn-circle"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Buttons */}
          <div className="flex justify-end gap-2 pt-4">
            <button type="button" onClick={onClose} className="btn btn-ghost">
              Hủy
            </button>
            <button type="submit" className="btn btn-primary gap-2">
              <Send className="size-4" />
              Thêm nhiệm vụ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateTaskModal;
