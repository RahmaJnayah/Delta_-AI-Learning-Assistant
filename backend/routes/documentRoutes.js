
import express from "express";
import {
    uploadDocument,
    getDocuments,
    getDocumentById,
    updateDocument,
    deleteDocument,
    searchDocuments,
    getDocumentContent
} from "../controllers/documentController.js";

import protect from "../middleware/auth.js";
import upload from "../config/multer.js";

const router = express.Router();

// All routes are protected
router.use(protect);

// Search documents
router.get("/search", searchDocuments);

// Upload document
router.post("/upload", upload.single("file"), uploadDocument);

// Get all documents
router.get("/", getDocuments);

// Get document content
router.get("/:id/content", getDocumentContent);

// Get document by ID
router.get("/:id", getDocumentById);

// Update document   
router.put("/:id", updateDocument);

// Delete document
router.delete("/:id", deleteDocument);

export default router;
