import { useMutation, useQueryClient } from "@tanstack/react-query";
import { signup } from "../lib/api";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";

const useSignUp = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { mutate, isPending, error } = useMutation({
    mutationFn: signup,
    onSuccess: async (data) => {
      console.log("✅ Signup successful:", data);
      toast.success("Đăng ký thành công! Chào mừng bạn!");
      
      // Set data directly to cache first for instant UI update
      queryClient.setQueryData(["authUser"], data);
      
      // Then invalidate to refetch fresh data in background
      await queryClient.invalidateQueries({ queryKey: ["authUser"] });
      
      // Navigate to onboarding or home after successful signup
      if (!data.user?.isOnboarded) {
        navigate("/onboarding");
      } else {
        navigate("/");
      }
    },
    onError: (error) => {
      console.error("❌ Signup error:", error);
      toast.error(error?.response?.data?.message || "Đăng ký thất bại");
    }
  });

  return { isPending, error, signupMutation: mutate };
};
export default useSignUp;
