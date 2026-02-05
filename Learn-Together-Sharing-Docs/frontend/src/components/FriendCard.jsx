import { Link } from "react-router";
import { LANGUAGE_TO_FLAG } from "../constants";
import { getAvatarUrl } from "../lib/utils";

const FriendCard = ({ friend }) => {
  const modalId = `friend-profile-${friend._id}`;

  return (
    <div className="card bg-base-200 hover:shadow-md transition-shadow">
      <div className="card-body p-4">
        {/* USER INFO */}
        <div className="flex items-center gap-3 mb-3">
          <div
            className="avatar size-12 cursor-pointer"
            onClick={() => document.getElementById(modalId)?.showModal()}
          >
            <img src={getAvatarUrl(friend.profilePic)} alt={friend.fullName} />
          </div>
          <h3 className="font-semibold truncate">{friend.fullName}</h3>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-3">
          <span className="badge badge-secondary text-xs">
            {getLanguageFlag(friend.nativeLanguage)}
            Tiếng mẹ đẻ: {friend.nativeLanguage}
          </span>
          <span className="badge badge-outline text-xs">
            {getLanguageFlag(friend.learningLanguage)}
            Đang học: {friend.learningLanguage}
          </span>
        </div>

        <Link to={`/chat/${friend._id}`} className="btn btn-outline w-full">
          Nhắn tin
        </Link>

        {/* Profile Modal */}
        <dialog id={modalId} className="modal">
          <div className="modal-box">
            <form method="dialog">
              <button className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2">
                ✕
              </button>
            </form>
            <div className="flex flex-col items-center gap-4 mt-4">
              <div className="avatar">
                <div className="w-32 h-32 rounded-full">
              <img src={getAvatarUrl(friend.profilePic)} alt={friend.fullName} />
                </div>
              </div>
              <h3 className="text-lg font-semibold">{friend.fullName}</h3>
            </div>
          </div>
        </dialog>
      </div>
    </div>
  );
};
export default FriendCard;

export function getLanguageFlag(language) {
  if (!language) return null;

  const langLower = language.toLowerCase();
  const countryCode = LANGUAGE_TO_FLAG[langLower];

  if (countryCode) {
    return (
      <img
        src={`https://flagcdn.com/24x18/${countryCode}.png`}
        alt={`${langLower} flag`}
        className="h-3 mr-1 inline-block"
      />
    );
  }
  return null;
}
