import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

const getStats = async () => (await axiosInstance.get(API_PATHS.ADMIN.STATS)).data?.data;

const getActivity = async (limit = 20) =>
  (await axiosInstance.get(API_PATHS.ADMIN.ACTIVITY, { params: { limit } })).data?.data;

const getUsers = async (params = {}) => (await axiosInstance.get(API_PATHS.ADMIN.USERS, { params })).data;

const updateUser = async (id, updates) => (await axiosInstance.put(API_PATHS.ADMIN.USER(id), updates)).data;

const deleteUser = async (id) => (await axiosInstance.delete(API_PATHS.ADMIN.USER(id))).data;

const getDocuments = async (params = {}) => (await axiosInstance.get(API_PATHS.ADMIN.DOCUMENTS, { params })).data;

const deleteDocument = async (id) => (await axiosInstance.delete(API_PATHS.ADMIN.DOCUMENT(id))).data;

export default { getStats, getActivity, getUsers, updateUser, deleteUser, getDocuments, deleteDocument };
