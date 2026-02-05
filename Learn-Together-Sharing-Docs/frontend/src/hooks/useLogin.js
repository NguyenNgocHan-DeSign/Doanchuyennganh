import { useMutation, useQueryClient } from "@tanstack/react-query";
import { login } from "../lib/api";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";

const useLogin = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  const { mutate, isPending, error } = useMutation({
    mutationFn: login,
    onSuccess: async (data) => {
      console.log("✅ Login successful:", data);
      toast.success("Đăng nhập thành công!");
      
      // Set data directly to cache first for instant UI update
      queryClient.setQueryData(["authUser"], data);
      
      // Then invalidate to refetch fresh data in background
      await queryClient.invalidateQueries({ queryKey: ["authUser"] });
      
      // Navigate after auth state is updated
      if (!data.user?.isOnboarded) {
        navigate("/onboarding");
      } else {
        navigate("/");
      }
    },
    onError: (error) => {
      console.error("❌ Login error:", error);
      toast.error(error?.response?.data?.message || "Đăng nhập thất bại");
    }
  });

  return { error, isPending, loginMutation: mutate };
};

export default useLogin;
