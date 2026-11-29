import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

const getOverview = async () => {
  const response = await axiosInstance.get(API_PATHS.ANALYTICS.OVERVIEW);
  return response.data?.data;
};

const getRecommendations = async (refresh = false) => {
  const response = await axiosInstance.get(API_PATHS.ANALYTICS.RECOMMENDATIONS, {
    params: refresh ? { refresh: true } : {},
  });
  return response.data?.data;
};

export default { getOverview, getRecommendations };
