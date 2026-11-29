
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

export const authService = {
  register: async (username, email, password) => {
    const response = await axiosInstance.post(
      API_PATHS.AUTH.REGISTER,
      {
        username,
        email,
        password,
      }
    );

    return response.data;
  },

  registerWithPayload: async (payload) => {
    const response = await axiosInstance.post(API_PATHS.AUTH.REGISTER, payload);
    return response.data;
  },

  login: async (email, password) => {
    const response = await axiosInstance.post(
      API_PATHS.AUTH.LOGIN,
      {
        email,
        password,
      }
    );

    return response.data;
  },

  getProfile: async () => {
    const response = await axiosInstance.get(
      API_PATHS.AUTH.GET_PROFILE
    );

    return response.data;
  },

  updateProfile: async (userData) => {
    const response = await axiosInstance.put(
      API_PATHS.AUTH.UPDATE_PROFILE,
      userData
    );

    return response.data;
  },

  changePassword: async (passwordData) => {
    const response = await axiosInstance.post(
      API_PATHS.AUTH.CHANGE_PASSWORD,
      passwordData
    );

    return response.data;
  },
};

export default authService;
