import { VideoIcon } from "lucide-react";

function CallButton({ handleVideoCall }) {
  return (
    <div className="fixed top-20 right-8 z-40">
      <button 
        onClick={handleVideoCall} 
        className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-full font-semibold transition-all duration-300 shadow-lg hover:shadow-2xl active:scale-95 transform hover:scale-105"
        title="Bắt đầu cuộc gọi video"
      >
        <VideoIcon className="size-5" />
        <span>Gọi video</span>
      </button>
    </div>
  );
}

export default CallButton;
