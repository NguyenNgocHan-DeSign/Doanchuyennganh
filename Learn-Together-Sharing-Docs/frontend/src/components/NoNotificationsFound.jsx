import { BellIcon } from "lucide-react";

function NoNotificationsFound() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="size-16 rounded-full bg-base-300 flex items-center justify-center mb-4">
        <BellIcon className="size-8 text-base-content opacity-40" />
      </div>
      <h3 className="text-lg font-semibold mb-2">Chưa có thông báo</h3>
      <p className="text-base-content opacity-70 max-w-md">
        Khi bạn nhận được lời mời kết bạn hoặc tin nhắn, chúng sẽ xuất hiện ở đây.
      </p>
    </div>
  );
}

export default NoNotificationsFound;
