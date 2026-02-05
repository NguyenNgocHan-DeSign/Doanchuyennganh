import { useMutation, useQueryClient } from "@tanstack/react-query";
import useAuthUser from "../hooks/useAuthUser";
import { updateUserStatus } from "../lib/api";

const ProfilePage = () => {
  const { authUser } = useAuthUser();
  const queryClient = useQueryClient();

  const statusMutation = useMutation({
    mutationFn: (status) => updateUserStatus(status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["authUser"] });
    },
  });

  const handleChangeStatus = (status) => {
    if (status !== authUser?.status) {
      statusMutation.mutate(status);
    }
  };

  if (!authUser) {
    return (
      <div className="flex items-center justify-center h-full">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  return (
    <div className="p-2 sm:p-4 lg:p-6 max-w-2xl mx-auto w-full">
      <div className="card bg-base-200 shadow-md">
        <div className="card-body items-center text-center">
          <div className="avatar mb-4">
            <div className="w-32 h-32 rounded-full ring ring-primary ring-offset-base-100 ring-offset-2">
              <img src={authUser.profilePic} alt={authUser.fullName} />
            </div>
          </div>

          <h2 className="text-2xl font-bold mb-1">{authUser.fullName}</h2>
          <p className="text-base-content/70 mb-2">{authUser.email}</p>

          {/* Trạng thái online/offline/tập trung */}
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-sm text-base-content/70">Trạng thái hiện tại:</span>
            <span className="badge badge-outline">
              {authUser.status === "online"
                ? "Online"
                : authUser.status === "focus"
                ? "Đang tập trung"
                : "Offline"}
            </span>
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-center gap-2">
            <button
              className={`btn btn-xs sm:btn-sm ${authUser.status === "online" ? "btn-success" : "btn-ghost"}`}
              onClick={() => handleChangeStatus("online")}
              disabled={statusMutation.isPending}
            >
              Online
            </button>
            <button
              className={`btn btn-xs sm:btn-sm ${authUser.status === "focus" ? "btn-warning" : "btn-ghost"}`}
              onClick={() => handleChangeStatus("focus")}
              disabled={statusMutation.isPending}
            >
              Tập trung
            </button>
            <button
              className={`btn btn-xs sm:btn-sm ${authUser.status === "offline" ? "btn-neutral" : "btn-ghost"}`}
              onClick={() => handleChangeStatus("offline")}
              disabled={statusMutation.isPending}
            >
              Offline
            </button>
          </div>

          {authUser.bio && (
            <p className="mb-4 text-sm text-base-content/80 whitespace-pre-line">
              {authUser.bio}
            </p>
          )}

          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3 rounded-lg bg-base-300/60">
              <p className="font-semibold mb-1">Tiếng mẹ đẻ</p>
              <p className="text-base-content/80">
                {authUser.nativeLanguage || "Chưa cập nhật"}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-base-300/60">
              <p className="font-semibold mb-1">Ngôn ngữ đang học</p>
              <p className="text-base-content/80">
                {authUser.learningLanguage || "Chưa cập nhật"}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-base-300/60">
              <p className="font-semibold mb-1">Địa điểm</p>
              <p className="text-base-content/80">
                {authUser.location || "Chưa cập nhật"}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-base-300/60">
              <p className="font-semibold mb-1">Hồ sơ</p>
              <p className="text-base-content/80">
                {authUser.isOnboarded ? "Đã hoàn tất hồ sơ" : "Chưa hoàn tất hồ sơ"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;


