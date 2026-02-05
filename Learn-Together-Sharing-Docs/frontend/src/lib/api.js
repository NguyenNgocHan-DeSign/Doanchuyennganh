import { axiosInstance } from "./axios";

export const signup = async (signupData) => {
  const response = await axiosInstance.post("/auth/signup", signupData);
  return response.data;
};

export const login = async (loginData) => {
  const response = await axiosInstance.post("/auth/login", loginData);
  return response.data;
};
export const logout = async () => {
  const response = await axiosInstance.post("/auth/logout");
  return response.data;
};

export const getAuthUser = async () => {
  try {
    const res = await axiosInstance.get("/auth/me");
    return res.data;
  } catch (error) {
    console.log("Error in getAuthUser:", error);
    return null;
  }
};

export const completeOnboarding = async (userData) => {
  const response = await axiosInstance.post("/auth/onboarding", userData);
  return response.data;
};

export async function getUserFriends() {
  const response = await axiosInstance.get("/users/friends");
  return response.data;
}

export async function getRecommendedUsers() {
  const response = await axiosInstance.get("/users");
  return response.data;
}

export async function getOutgoingFriendReqs() {
  const response = await axiosInstance.get("/users/outgoing-friend-requests");
  return response.data;
}

export async function sendFriendRequest(userId) {
  const response = await axiosInstance.post(`/users/friend-request/${userId}`);
  return response.data;
}

export async function getFriendRequests() {
  const response = await axiosInstance.get("/users/friend-requests");
  return response.data;
}

export async function acceptFriendRequest(requestId) {
  const response = await axiosInstance.put(`/users/friend-request/${requestId}/accept`);
  return response.data;
}

export async function rejectFriendRequest(requestId) {
  const response = await axiosInstance.put(`/users/friend-request/${requestId}/reject`);
  return response.data;
}

export async function getStreamToken() {
  const response = await axiosInstance.get("/chat/token");
  return response.data;
}

// TodoList API functions
export async function createTodoList(groupId, todoListData) {
  const response = await axiosInstance.post(`/todolists/group/${groupId}`, todoListData);
  return response.data;
}

export async function getTodoList(groupId) {
  const response = await axiosInstance.get(`/todolists/group/${groupId}`);
  return response.data;
}

export async function updateTodoList(groupId, todoListData) {
  const response = await axiosInstance.put(`/todolists/group/${groupId}`, todoListData);
  return response.data;
}

export async function deleteTodoList(groupId) {
  const response = await axiosInstance.delete(`/todolists/group/${groupId}`);
  return response.data;
}

export async function getUserTodoLists() {
  const response = await axiosInstance.get("/todolists");
  return response.data;
}

// Task API functions
export async function createTask(groupId, taskData) {
  const response = await axiosInstance.post(`/tasks/group/${groupId}`, taskData);
  return response.data;
}

export async function getTasks(groupId, params = {}) {
  const response = await axiosInstance.get(`/tasks/group/${groupId}`, { params });
  return response.data;
}

export async function getTask(taskId) {
  const response = await axiosInstance.get(`/tasks/${taskId}`);
  return response.data;
}

export async function updateTask(taskId, taskData) {
  const response = await axiosInstance.put(`/tasks/${taskId}`, taskData);
  return response.data;
}

export async function deleteTask(taskId) {
  const response = await axiosInstance.delete(`/tasks/${taskId}`);
  return response.data;
}

export async function toggleTaskArchive(taskId) {
  const response = await axiosInstance.patch(`/tasks/${taskId}/archive`);
  return response.data;
}

export async function getMemberRankings(groupId) {
  const response = await axiosInstance.get(`/tasks/group/${groupId}/rankings`);
  return response.data;
}

// Task History API functions
export async function getTaskHistory(taskId) {
  const response = await axiosInstance.get(`/task-history/task/${taskId}`);
  return response.data;
}

export async function getTaskByShareUrl(shareToken) {
  const response = await axiosInstance.get(`/task-history/share/${shareToken}`);
  return response.data;
}

export async function getGroupTaskHistory(groupId, params = {}) {
  const response = await axiosInstance.get(`/task-history/group/${groupId}`, { params });
  return response.data;
}

// Group API functions
export async function createGroup(groupData) {
  const response = await axiosInstance.post("/groups", groupData);
  return response.data;
}

export async function getGroupByStreamChannelId(streamChannelId) {
  const response = await axiosInstance.get(`/groups/stream/${streamChannelId}`);
  return response.data;
}

export async function getUserGroups() {
  const response = await axiosInstance.get("/groups");
  return response.data;
}

export async function addGroupMember(groupId, memberId) {
  const response = await axiosInstance.post(`/groups/${groupId}/members`, { memberId });
  return response.data;
}

export async function removeGroupMember(groupId, memberId) {
  const response = await axiosInstance.delete(`/groups/${groupId}/members`, { data: { memberId } });
  return response.data;
}

export async function getGroupMembers(groupId) {
  const response = await axiosInstance.get(`/groups/${groupId}/members`);
  return response.data;
}

export async function updateGroup(groupId, groupData) {
  const response = await axiosInstance.put(`/groups/${groupId}`, groupData);
  return response.data;
}

export async function deleteGroup(groupId) {
  const response = await axiosInstance.delete(`/groups/${groupId}`);
  return response.data;
}

// User status API
export async function updateUserStatus(status) {
  const response = await axiosInstance.patch("/users/status", { status });
  return response.data;
}

// Invite Posts API functions
export async function createInvitePost(postData) {
  const response = await axiosInstance.post("/invite-posts", postData);
  return response.data;
}

export async function getInvitePosts(params = {}) {
  const response = await axiosInstance.get("/invite-posts", { params });
  return response.data;
}

export async function deleteInvitePost(postId) {
  const response = await axiosInstance.delete(`/invite-posts/${postId}`);
  return response.data;
}

// Join group request APIs
export async function requestJoinGroup(postId, message = "") {
  const response = await axiosInstance.post(`/invite-posts/${postId}/request-join`, { message });
  return response.data;
}

export async function getJoinRequests(postId) {
  const response = await axiosInstance.get(`/invite-posts/${postId}/requests`);
  return response.data;
}

export async function approveJoinRequest(postId, requestId) {
  const response = await axiosInstance.post(`/invite-posts/${postId}/requests/${requestId}/approve`);
  return response.data;
}

export async function rejectJoinRequest(postId, requestId) {
  const response = await axiosInstance.post(`/invite-posts/${postId}/requests/${requestId}/reject`);
  return response.data;
}