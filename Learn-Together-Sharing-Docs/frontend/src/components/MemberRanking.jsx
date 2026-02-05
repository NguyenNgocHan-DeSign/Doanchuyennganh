import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getMemberRankings } from "../lib/api";
import { Trophy, Medal, Award, Star, Users, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";

const MemberRanking = ({ groupId, onClose }) => {
  const [isVisible, setIsVisible] = useState(true);

  const { data: rankingData, isLoading, error } = useQuery({
    queryKey: ["memberRankings", groupId],
    queryFn: () => getMemberRankings(groupId),
    enabled: !!groupId && isVisible,
  });

  const handleClose = () => {
    setIsVisible(false);
    onClose();
  };

  if (!isVisible) return null;

  const getRankIcon = (rank) => {
    switch (rank) {
      case 1:
        return <Trophy className="size-6 text-yellow-500" />;
      case 2:
        return <Medal className="size-6 text-gray-400" />;
      case 3:
        return <Award className="size-6 text-amber-600" />;
      default:
        return <Star className="size-5 text-base-content/50" />;
    }
  };

  const getRankBadgeClass = (rank) => {
    switch (rank) {
      case 1:
        return "bg-gradient-to-r from-yellow-400 to-yellow-600 text-white shadow-lg";
      case 2:
        return "bg-gradient-to-r from-gray-300 to-gray-500 text-white shadow-md";
      case 3:
        return "bg-gradient-to-r from-amber-400 to-amber-600 text-white shadow-md";
      default:
        return "bg-base-200 text-base-content";
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "urgent":
        return "text-red-500";
      case "high":
        return "text-orange-500";
      case "medium":
        return "text-blue-500";
      case "low":
        return "text-green-500";
      default:
        return "text-base-content/70";
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-base-100 rounded-lg p-8 max-w-md w-full mx-4">
          <div className="flex items-center justify-center">
            <div className="loading loading-spinner loading-lg"></div>
          </div>
          <p className="text-center mt-4 text-base-content/70">Đang tải xếp hạng...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-base-100 rounded-lg p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <div className="text-error text-6xl mb-4">⚠️</div>
            <h3 className="text-lg font-semibold mb-2">Không thể tải xếp hạng</h3>
            <p className="text-base-content/70 mb-4">
              {error.response?.data?.message || "Đã xảy ra lỗi"}
            </p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => window.location.reload()}
                className="btn btn-primary btn-sm"
              >
                Thử lại
              </button>
              <button
                onClick={handleClose}
                className="btn btn-ghost btn-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { rankings = [], totalMembers, totalCompletedTasks } = rankingData || {};

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-base-100 rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-base-300 bg-gradient-to-r from-primary/10 to-secondary/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/20 rounded-lg">
                <Trophy className="size-6 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Xếp Hạng Thành Viên</h2>
                <p className="text-base-content/70">
                  {totalMembers} thành viên • {totalCompletedTasks} nhiệm vụ đã hoàn thành
                </p>
              </div>
            </div>
            <button
              onClick={handleClose}
              className="btn btn-ghost btn-sm btn-circle"
            >
              ×
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
          {rankings.length === 0 ? (
            <div className="text-center py-12">
              <Users className="size-16 mx-auto text-base-content/30 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Chưa có nhiệm vụ hoàn thành nào</h3>
              <p className="text-base-content/70">
                Hoàn thành một số nhiệm vụ để xem xếp hạng thành viên!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Top 3 Podium */}
              {rankings.slice(0, 3).length > 0 && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold mb-4 text-center">🏆 Thành Viên Xuất Sắc</h3>
                  <div className="flex justify-center items-end gap-4">
                    {rankings.slice(0, 3).map((member, index) => (
                      <div
                        key={member.userId}
                        className={`flex flex-col items-center p-4 rounded-lg min-w-[120px] ${
                          index === 0 ? "order-2" : index === 1 ? "order-1" : "order-3"
                        }`}
                      >
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-2 ${
                          index === 0 ? "bg-gradient-to-r from-yellow-400 to-yellow-600" :
                          index === 1 ? "bg-gradient-to-r from-gray-300 to-gray-500" :
                          "bg-gradient-to-r from-amber-400 to-amber-600"
                        }`}>
                          <span className="text-white font-bold text-xl">
                            {index + 1}
                          </span>
                        </div>
                        <div className="text-center">
                          <div className="avatar mb-2">
                            <div className="w-12 rounded-full">
                              <img src={member.user.profilePic} alt={member.user.fullName} />
                            </div>
                          </div>
                          <h4 className="font-semibold text-sm">{member.user.fullName}</h4>
                          <p className="text-xs text-base-content/70">{member.points} điểm</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Full Rankings List */}
              <div className="space-y-2">
                <h3 className="text-lg font-semibold mb-4">Bảng Xếp Hạng Đầy Đủ</h3>
                {rankings.map((member, index) => (
                  <div
                    key={member.userId}
                    className={`card ${
                      member.isTopThree 
                        ? "bg-gradient-to-r from-primary/5 to-secondary/5 border-2 border-primary/20 shadow-lg" 
                        : "bg-base-200"
                    } hover:shadow-md transition-all duration-200`}
                  >
                    <div className="card-body p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          {/* Rank */}
                          <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                            member.isTopThree ? getRankBadgeClass(member.rank) : "bg-base-300"
                          }`}>
                            {member.isTopThree ? (
                              getRankIcon(member.rank)
                            ) : (
                              <span className="font-bold text-sm">{member.rank}</span>
                            )}
                          </div>

                          {/* User Info */}
                          <div className="flex items-center gap-3">
                            <div className="avatar">
                              <div className="w-12 rounded-full">
                                <img src={member.user.profilePic} alt={member.user.fullName} />
                              </div>
                            </div>
                            <div>
                              <h4 className="font-semibold">{member.user.fullName}</h4>
                              <div className="flex items-center gap-2 text-sm text-base-content/70">
                                <CheckCircle className="size-4" />
                                <span>{member.completedTasks} nhiệm vụ đã hoàn thành</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Points and Breakdown */}
                        <div className="text-right">
                          <div className="text-2xl font-bold text-primary mb-1">
                            {member.points}
                          </div>
                          <div className="text-xs text-base-content/70 mb-2">điểm</div>
                          
                          {/* Task Breakdown */}
                          <div className="flex gap-2 text-xs">
                            {Object.entries(member.taskBreakdown).map(([priority, count]) => (
                              count > 0 && (
                                <div key={priority} className="flex items-center gap-1">
                                  <div className={`w-2 h-2 rounded-full ${
                                    priority === "urgent" ? "bg-red-500" :
                                    priority === "high" ? "bg-orange-500" :
                                    priority === "medium" ? "bg-blue-500" :
                                    "bg-green-500"
                                  }`}></div>
                                  <span className={getPriorityColor(priority)}>
                                    {count}
                                  </span>
                                </div>
                              )
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Points Legend */}
              <div className="mt-8 p-4 bg-base-200 rounded-lg">
                <h4 className="font-semibold mb-3">Hệ Thống Điểm</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span>Thấp: 1 điểm</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    <span>Trung bình: 2 điểm</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                    <span>Cao: 3 điểm</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span>Khẩn cấp: 4 điểm</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-base-300 bg-base-50">
          <div className="flex justify-end">
            <button
              onClick={handleClose}
              className="btn btn-primary"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MemberRanking;
