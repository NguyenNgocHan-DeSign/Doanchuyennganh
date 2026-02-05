import { useQuery } from "@tanstack/react-query";
import { getUserFriends } from "../lib/api";
import { useNavigate, useParams } from "react-router";
import { MessageCircle, Users2, Search } from "lucide-react";
import { useState } from "react";
import { getAvatarUrl } from "../lib/utils";

const ChatSidebar = () => {
  const navigate = useNavigate();
  const { id: currentChannelId } = useParams();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: friends = [], isLoading } = useQuery({
    queryKey: ["friends"],
    queryFn: getUserFriends,
  });

  const filteredFriends = friends.filter(friend =>
    friend.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleFriendClick = (friendId) => {
    navigate(`/chat/${friendId}`);
  };

  return (
    <aside className="w-80 bg-base-200 border-r border-base-300 flex flex-col h-screen">
      {/* Header */}
      <div className="p-4 border-b border-base-300">
        <div className="flex items-center gap-2 mb-4">
          <MessageCircle className="size-6 text-primary" />
          <h2 className="text-lg font-bold">Tin nhắn</h2>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 size-4 text-base-content/50" />
          <input
            type="text"
            placeholder="Tìm kiếm bạn bè..."
            className="input input-bordered input-sm w-full pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Friends List - Scrollable */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <span className="loading loading-spinner loading-md"></span>
          </div>
        ) : filteredFriends.length === 0 ? (
          <div className="text-center py-8 px-4">
            <Users2 className="size-12 mx-auto text-base-content/30 mb-2" />
            <p className="text-sm text-base-content/70">
              {searchQuery ? "Không tìm thấy bạn bè" : "Chưa có bạn bè nào"}
            </p>
          </div>
        ) : (
          <div className="p-2">
            {filteredFriends.map((friend) => {
              const isActive = currentChannelId === friend._id;
              
              return (
                <button
                  key={friend._id}
                  onClick={() => handleFriendClick(friend._id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-lg hover:bg-base-300 transition-colors ${
                    isActive ? "bg-primary/10 border-l-4 border-primary" : ""
                  }`}
                >
                  <div className="avatar">
                    <div className="w-12 rounded-full">
                      <img src={getAvatarUrl(friend.profilePic)} alt={friend.fullName} />
                    </div>
                  </div>
                  <div className="flex-1 text-left min-w-0">
                    <p className={`font-semibold text-sm truncate ${isActive ? "text-primary" : ""}`}>
                      {friend.fullName}
                    </p>
                    <p className="text-xs text-base-content/60 truncate">
                      {friend.email}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};

export default ChatSidebar;
