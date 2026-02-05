import { useState, useEffect, useRef } from "react";
import { User, UserPlus, ChevronDown, CheckCircle } from "lucide-react";

const AssignmentDropdown = ({ 
  groupMembers = [], 
  assignedTo, 
  onAssignmentChange, 
  className = "" 
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // Remove duplicates based on _id
  const uniqueMembers = groupMembers?.filter((member, index, self) => 
    index === self.findIndex(m => m._id === member._id)
  ) || [];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleMemberAssignment = (memberId) => {
    if (memberId) {
      // Find the member object to get full details
      const member = uniqueMembers.find(m => m._id === memberId);
      onAssignmentChange(member || memberId);
    } else {
      onAssignmentChange(null);
    }
    setShowDropdown(false);
  };

  const getAssignedMember = () => {
    if (!assignedTo) return null;
    return uniqueMembers.find(member => 
      member._id === assignedTo._id || 
      member._id === assignedTo ||
      member._id === assignedTo?.id
    );
  };

  const assignedMember = getAssignedMember();

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="flex items-center gap-2 px-2 py-1 rounded hover:bg-base-200 transition-colors"
        title="Assign task to member"
      >
        {assignedMember ? (
          <>
            <div className="avatar">
              <div className="w-6 h-6 rounded-full">
                <img 
                  src={assignedMember.profilePic || '/default-avatar.png'} 
                  alt={assignedMember.fullName}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
            </div>
            <span className="text-sm">{assignedMember.fullName}</span>
          </>
        ) : (
          <>
            <UserPlus className="size-4 text-base-content/50" />
            <span className="text-sm text-base-content/50">Assign to</span>
          </>
        )}
        <ChevronDown className="size-3" />
      </button>

      {showDropdown && (
        <div className="absolute top-full left-0 mt-1 bg-base-100 border border-base-300 rounded-lg shadow-lg z-20 min-w-48 max-h-60 overflow-y-auto">
          <div className="py-1">
            <button
              onClick={() => handleMemberAssignment(null)}
              className="flex items-center gap-3 w-full px-3 py-2 text-sm hover:bg-base-200"
            >
              <div className="w-6 h-6 rounded-full bg-base-300 flex items-center justify-center">
                <User className="size-3 text-base-content/50" />
              </div>
              <span className="text-base-content/70">Unassigned</span>
            </button>
            {uniqueMembers.length > 0 ? (
              uniqueMembers.map((member) => (
                <button
                  key={member._id}
                  onClick={() => handleMemberAssignment(member._id)}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm hover:bg-base-200"
                >
                  <div className="avatar">
                    <div className="w-6 h-6 rounded-full">
                      <img 
                        src={member.profilePic || '/default-avatar.png'} 
                        alt={member.fullName}
                        className="w-full h-full object-cover rounded-full"
                      />
                    </div>
                  </div>
                  <span>{member.fullName}</span>
                  {assignedMember && assignedMember._id === member._id && (
                    <CheckCircle className="size-4 text-success ml-auto" />
                  )}
                </button>
              ))
            ) : (
              <div className="px-3 py-2 text-sm text-base-content/50">
                No group members found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AssignmentDropdown;
