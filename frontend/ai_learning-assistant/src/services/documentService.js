
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";

// Get all documents
const getDocuments = async () => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.DOCUMENTS.GET_DOCUMENTS
    );

    return response.data?.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to fetch documents",
    };
  }
};

// Upload a document

const uploadDocument = async (formData) => {
  try {
    const response = await axiosInstance.post(
      API_PATHS.DOCUMENTS.UPLOAD,
      formData
    );

    return response.data;
  } catch (error) {
    console.error("UPLOAD ERROR:", error.response?.data || error);

    throw error.response?.data || {
      message: "Failed to upload document",
    };
  }
};


// Delete a document
const deleteDocument = async (id) => {
  try {
    const response = await axiosInstance.delete(
      API_PATHS.DOCUMENTS.DELETE_DOCUMENT(id)
    );

    return response.data;
  } catch (error) {
    throw error.response?.data || {
      message: "Failed to delete document",
    };
  }
};

// Get document by ID
const getDocumentById = async (id) => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.DOCUMENTS.GET_DOCUMENT_BY_ID(id)
    );

    return response.data?.data;

  } catch (error) {
    console.error("GET DOCUMENT ERROR:", error.response?.data || error);

    throw error.response?.data || {
      message: "Failed to fetch document details",
    };
  }
};

// Update title / description
const updateDocument = async (id, updates) => {
  const response = await axiosInstance.put(
    API_PATHS.DOCUMENTS.UPDATE_DOCUMENT(id),
    updates
  );
  return response.data?.data;
};

const documentService = {
  updateDocument,
  getDocuments,
  uploadDocument,
  deleteDocument,
  getDocumentById,
};

export default documentService;
