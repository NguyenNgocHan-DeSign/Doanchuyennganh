import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { logout } from "../lib/api";
import toast from "react-hot-toast";

const useLogout = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const {
    mutate: logoutMutation,
    isPending,
    error,
  } = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      console.log("✅ Logout successful");
      toast.success("Đăng xuất thành công!");
      queryClient.invalidateQueries({ queryKey: ["authUser"] });
      navigate("/login");
    },
    onError: (error) => {
      console.error("❌ Logout error:", error);
      toast.error("Đăng xuất thất bại");
    }
  });

  return { logoutMutation, isPending, error };
};
export default useLogout;
