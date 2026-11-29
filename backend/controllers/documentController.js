
import Document from "../models/Document.js";
import Flashcard from "../models/Flashcard.js";
import Quiz from "../models/Quiz.js";
import ChatHistory from "../models/ChatHistory.js";
import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";

import { extractTextFromPDF } from "../utils/pdfParser.js";
import { chunkText } from "../utils/textChunker.js";
import { logActivity } from "../utils/activityLogger.js";

// Build the absolute path of an uploaded PDF from its stored URL/path
export const resolveUploadPath = (filePath = "") => {
    let fileName = "";

    try {
        fileName = filePath.startsWith("http")
            ? new URL(filePath).pathname.split("/").pop()
            : filePath.split("/").pop();
    } catch {
        fileName = filePath.split("/").pop();
    }

    return path.join(
        process.cwd(),
        "uploads",
        "documents",
        decodeURIComponent(path.basename(fileName || ""))
    );
};

// ============================================
// Helper: Validate MongoDB ID
// ============================================

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// ============================================
// Helper: Find document belonging to user
// ============================================

const findUserDocument = (id, userId) => {
    if (!isValidId(id)) return null;

    return Document.findOne({
        _id: id,
        userId
    });
};

// ============================================
// Process uploaded PDF
// ============================================

const processPDF = async (documentId, filePath) => {
    try {
        console.log("========== PDF PROCESSING ==========");
        console.log("Starting PDF processing...");

        // 1. Extract text from PDF
        const result = await extractTextFromPDF(filePath);

        const extractedText = result.text;

        if (!extractedText || !extractedText.trim()) {
            throw new Error("No text found in PDF");
        }

        // 2. Split extracted text into chunks
        const chunks = chunkText(extractedText);

        // 3. Save extracted text and chunks in MongoDB
        await Document.findByIdAndUpdate(documentId, {
            extractedText,
            chunks,
            status: "ready"
        });

        console.log("PDF processed successfully!");
        console.log("Number of pages:", result.numPages);
        console.log("Number of chunks:", chunks.length);

    } catch (error) {
        console.error("PDF processing failed:", error);

        await Document.findByIdAndUpdate(documentId, {
            status: "failed"
        }).catch((dbError) => {
            console.error("Could not update document status:", dbError);
        });
    }
};

// ============================================
// Upload PDF
// ============================================

export const uploadDocument = async (req, res, next) => {
    try {
        console.log("========== UPLOAD DEBUG ==========");
        console.log("Request body:", req.body);
        console.log("Uploaded file:", req.file?.originalname);

        const { title, description } = req.body || {};

        // Check file
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No file uploaded"
            });
        }

        // Check required fields
        if (!title?.trim() || !description?.trim()) {
            await fs.unlink(req.file.path).catch(() => {});

            return res.status(400).json({
                success: false,
                message: "Title and description are required"
            });
        }

        // Store a relative URL: works behind the Vite proxy, Nginx and Docker
        const fileUrl = `/uploads/documents/${encodeURIComponent(req.file.filename)}`;

        // Create document in MongoDB
        const document = await Document.create({
            userId: req.user._id,
            title: title.trim(),
            description: description.trim(),
            fileName: req.file.originalname,
            filePath: fileUrl,
            fileSize: req.file.size,
            status: "processing"
        });

        // Start PDF processing in background
        processPDF(document._id, req.file.path);

        logActivity(req.user._id, "document_upload", {
            documentId: document._id,
            meta: { title: document.title, fileSize: document.fileSize },
        });

        return res.status(201).json({
            success: true,
            data: document,
            message: "Document uploaded successfully. Processing in progress."
        });

    } catch (error) {
        console.error("Upload error:", error);

        if (req.file) {
            await fs.unlink(req.file.path).catch(() => {});
        }

        next(error);
    }
};

// ============================================
// Get all user documents
// ============================================

export const getDocuments = async (req, res, next) => {
    try {
        const documents = await Document.aggregate([
            {
                $match: {
                    userId: new mongoose.Types.ObjectId(req.user._id)
                }
            },
            {
                $lookup: {
                    from: "flashcards",
                    localField: "_id",
                    foreignField: "documentId",
                    as: "flashcardSets"
                }
            },
            {
                $lookup: {
                    from: "quizzes",
                    localField: "_id",
                    foreignField: "documentId",
                    as: "quizzes"
                }
            },
            {
                $addFields: {
                    flashcardCount: {
                        $size: "$flashcardSets"
                    },
                    quizCount: {
                        $size: "$quizzes"
                    }
                }
            },
            {
                $project: {
                    extractedText: 0,
                    chunks: 0,
                    flashcardSets: 0,
                    quizzes: 0
                }
            },
            {
                $sort: {
                    uploadDate: -1
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            count: documents.length,
            data: documents
        });

    } catch (error) {
        next(error);
    }
};

// ============================================
// Get document by ID
// ============================================

export const getDocumentById = async (req, res, next) => {
    try {
        const document = await findUserDocument(
            req.params.id,
            req.user._id
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        // Track access for "recent activity" and analytics
        Document.updateOne(
            { _id: document._id },
            { $set: { lastAccessed: new Date() } }
        ).catch(() => {});

        logActivity(req.user._id, "document_view", {
            documentId: document._id,
            meta: { title: document.title },
        });

        const payload = document.toObject();
        delete payload.chunks;

        return res.status(200).json({
            success: true,
            data: payload
        });

    } catch (error) {
        next(error);
    }
};

// ============================================
// Get extracted document content
// ============================================

export const getDocumentContent = async (req, res, next) => {
    try {
        const document = await findUserDocument(
            req.params.id,
            req.user._id
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        return res.status(200).json({
            success: true,
            content: document.extractedText || "",
            status: document.status
        });

    } catch (error) {
        next(error);
    }
};

// ============================================
// Search documents
// ============================================

export const searchDocuments = async (req, res, next) => {
    try {
        const { query } = req.query;

        if (!query || !query.trim()) {
            return res.status(400).json({
                success: false,
                message: "Search query is required"
            });
        }

        // Escape special regex characters
        const escapedQuery = query.trim().replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        );

        const documents = await Document.find({
            userId: req.user._id,
            title: {
                $regex: escapedQuery,
                $options: "i"
            }
        }).select("-extractedText -chunks");

        return res.status(200).json({
            success: true,
            count: documents.length,
            data: documents
        });

    } catch (error) {
        next(error);
    }
};

// ============================================
// Update document
// ============================================

export const updateDocument = async (req, res, next) => {
    try {
        const { title, description } = req.body;

        const document = await findUserDocument(
            req.params.id,
            req.user._id
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        if (title !== undefined) {
            document.title = title;
        }

        if (description !== undefined) {
            document.description = description;
        }

        await document.save();

        return res.status(200).json({
            success: true,
            message: "Document updated successfully",
            data: document
        });

    } catch (error) {
        next(error);
    }
};

// ============================================
// Delete document
// ============================================

export const deleteDocument = async (req, res, next) => {
    try {
        const document = await findUserDocument(
            req.params.id,
            req.user._id
        );

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Document not found"
            });
        }

        // Delete associated flashcards
        await Flashcard.deleteMany({
            documentId: document._id
        });

        // Delete associated quizzes
        await Quiz.deleteMany({
            documentId: document._id
        });

        // Delete chat history
        await ChatHistory.deleteMany({
            documentId: document._id
        });

        // Delete uploaded PDF
        if (document.filePath) {
            await fs.unlink(resolveUploadPath(document.filePath)).catch((error) => {
                if (error.code !== "ENOENT") {
                    console.error("File deletion error:", error.message);
                }
            });
        }

        // Delete document from MongoDB
        await Document.findByIdAndDelete(document._id);

        return res.status(200).json({
            success: true,
            message: "Document deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};
