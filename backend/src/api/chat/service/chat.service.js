import pool from "../../../../DB/db.config.js"; // import database.
import { GoogleGenAI } from "@google/genai";
const Gemini_Model = process.env.Gemini_Model || "gemini-3.5-flash-lite";

const geminicliant = new GoogleGenAI({ apiKey: process.env.Geminai_API_Key });

const EXTENSION_MIME_MAP = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  bmp: "image/bmp",
  heic: "image/heic",
  heif: "image/heif",
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/markdown",
  csv: "text/csv",
  json: "application/json",
};

const GEMINI_INLINE_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const resolveMimeType = (name = "", declaredType = "", dataUrlMime = "") => {
  const cleanDeclared = String(declaredType || "").trim().toLowerCase();
  const cleanDataUrl = String(dataUrlMime || "").trim().toLowerCase();

  if (cleanDeclared && cleanDeclared !== "application/octet-stream") {
    return cleanDeclared;
  }
  if (cleanDataUrl && cleanDataUrl !== "application/octet-stream") {
    return cleanDataUrl;
  }
  const ext = String(name || "").split(".").pop()?.toLowerCase();
  return EXTENSION_MIME_MAP[ext] || "application/octet-stream";
};

const buildTitleFromQuestion = (question = "", attachmentName = "") => {
  const clean = String(question || "").replace(/\s+/g, " ").trim();
  const base = clean || String(attachmentName || "").trim();
  if (!base) return "New chat";
  return base.length > 50 ? `${base.slice(0, 50)}...` : base;
};

const ensureConversationColumn = async (columnName, definition) => {
  const [columns] = await pool.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'conversations'
       AND COLUMN_NAME = ?`,
    [columnName],
  );

  if (columns.length === 0) {
    await pool.query(
      `ALTER TABLE conversations ADD COLUMN ${columnName} ${definition}`,
    );
  }
};

const parseDataUrl = (dataUrl = "") => {
  if (typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:([^;,]*)(?:;[^,]*)*;base64,(.+)$/s);
  if (!match) return null;
  return { mimeType: match[1] || "", base64: match[2].replace(/\s+/g, "") };
};

const buildUserMessageParts = (
  question,
  attachment,
  { includeInlineData = true } = {},
) => {
  const parts = [];
  const cleanText = String(question || "").trim();

  if (attachment?.dataUrl) {
    const parsed = parseDataUrl(attachment.dataUrl);
    if (parsed) {
      const mimeType = resolveMimeType(
        attachment.name,
        attachment.type,
        parsed.mimeType,
      );

      if (
        includeInlineData &&
        (GEMINI_INLINE_IMAGE_TYPES.has(mimeType) ||
          mimeType === "application/pdf")
      ) {
        parts.push({
          inlineData: {
            mimeType,
            data: parsed.base64,
          },
        });
      } else if (
        mimeType.startsWith("text/") ||
        mimeType === "application/json" ||
        mimeType === "application/csv"
      ) {
        try {
          const decoded = Buffer.from(parsed.base64, "base64").toString("utf8");
          const snippet = decoded.slice(0, 20000);
          parts.push({
            text: `Attached file (${attachment.name || "file"}):\n\`\`\`\n${snippet}\n\`\`\``,
          });
        } catch {
          parts.push({
            text: `[Attached file: ${attachment.name || "file"}]`,
          });
        }
      } else if (mimeType === "image/gif" || mimeType === "image/bmp" || mimeType === "image/svg+xml") {
        // Note unsupported image formats explicitly for clear error message
        const error = new Error(
          `Image format (${mimeType}) is not supported by Gemini. Please upload a PNG, JPG, or WEBP image.`,
        );
        error.status = 400;
        throw error;
      } else {
        parts.push({
          text: `[Attached file: ${attachment.name || "file"} (${mimeType})]`,
        });
      }
    }
  }

  if (cleanText) {
    parts.push({ text: cleanText });
  } else if (attachment?.name) {
    const fallbackPrompt = String(attachment.type || "").startsWith("image/")
      ? "Please describe and analyze this image."
      : `Please analyze the attached file: ${attachment.name}`;
    parts.push({ text: fallbackPrompt });
  }

  return parts;
};

const formatGeminiHistory = (historyrows = []) => {
  // Keep full inline binary data only for the most recent 2 attachment turns
  const attachmentIndices = historyrows
    .map((row, index) => (row.attachment_data ? index : -1))
    .filter((index) => index >= 0);
  const inlineSet = new Set(attachmentIndices.slice(-2));

  const formatted = [];

  for (let i = 0; i < historyrows.length; i += 1) {
    const row = historyrows[i];
    const role = row.role === "assistant" ? "model" : "user";
    let parts = [];

    if (role === "user") {
      const rowAttachment = row.attachment_data
        ? {
            name: row.attachment_name,
            type: row.attachment_type,
            dataUrl: row.attachment_data,
          }
        : null;
      parts = buildUserMessageParts(row.content, rowAttachment, {
        includeInlineData: inlineSet.has(i),
      });
    } else if (String(row.content || "").trim()) {
      parts = [{ text: row.content }];
    }

    if (parts.length === 0) continue;

    // Gemini requires alternating roles; merge consecutive turns of the same role
    const previous = formatted[formatted.length - 1];
    if (previous && previous.role === role) {
      previous.parts.push(...parts);
    } else {
      formatted.push({ role, parts });
    }
  }

  // History must start with a 'user' turn
  while (formatted.length > 0 && formatted[0].role !== "user") {
    formatted.shift();
  }

  return formatted;
};

export const ensureChatTables = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chat_sessions (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      user_id BIGINT UNSIGNED NULL,
      title VARCHAR(255) NOT NULL DEFAULT 'New chat',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);

  await ensureConversationColumn("session_id", "BIGINT UNSIGNED NULL");
  await ensureConversationColumn("attachment_name", "VARCHAR(255) NULL");
  await ensureConversationColumn("attachment_type", "VARCHAR(100) NULL");
  await ensureConversationColumn("attachment_data", "MEDIUMTEXT NULL");

  // Group any existing messages without a session_id into one legacy session
  const [orphans] = await pool.query(`
    SELECT id, role, content
    FROM conversations
    WHERE session_id IS NULL
    ORDER BY id ASC
    LIMIT 20
  `);

  if (orphans.length > 0) {
    const firstUserMsg =
      orphans.find((row) => row.role === "user") || orphans[0];
    const title = buildTitleFromQuestion(firstUserMsg?.content);
    const [sessionResult] = await pool.execute(
      `INSERT INTO chat_sessions (title) VALUES (?)`,
      [title],
    );
    await pool.execute(
      `UPDATE conversations SET session_id = ? WHERE session_id IS NULL`,
      [sessionResult.insertId],
    );
  }
};

export const getChatSessionsService = async (
  userId = null,
  searchQuery = "",
) => {
  const parsedUserId = userId ? Number.parseInt(userId, 10) : null;
  const cleanSearch =
    typeof searchQuery === "string" ? searchQuery.trim() : "";

  const conditions = [];
  const params = [];

  if (parsedUserId && !Number.isNaN(parsedUserId)) {
    conditions.push("(cs.user_id = ? OR cs.user_id IS NULL)");
    params.push(parsedUserId);
  }

  if (cleanSearch) {
    const likePattern = `%${cleanSearch}%`;
    conditions.push(
      `(cs.title LIKE ? OR EXISTS (
        SELECT 1
        FROM conversations c
        WHERE c.session_id = cs.id
          AND (c.content LIKE ? OR c.attachment_name LIKE ?)
      ))`,
    );
    params.push(likePattern, likePattern, likePattern);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await pool.execute(
    `SELECT cs.id, cs.user_id, cs.title, cs.created_at, cs.updated_at
     FROM chat_sessions cs
     ${whereClause}
     ORDER BY cs.updated_at DESC, cs.id DESC`,
    params,
  );
  return rows;
};

const getSessionById = async (sessionId) => {
  const [rows] = await pool.execute(
    `SELECT id, user_id, title, created_at, updated_at
     FROM chat_sessions
     WHERE id = ?
     LIMIT 1`,
    [sessionId],
  );
  return rows[0] || null;
};

export const getRecordConversationRows = async (
  Limit = 20,
  sessionId = null,
) => {
  const normalizedLimit = Number.parseInt(Limit, 10);
  const safeLimit =
    Number.isNaN(normalizedLimit) ||
    normalizedLimit <= 0 ||
    normalizedLimit > 200
      ? 200
      : normalizedLimit;

  const parsedSessionId = sessionId ? Number.parseInt(sessionId, 10) : null;

  if (parsedSessionId && !Number.isNaN(parsedSessionId)) {
    const [rows] = await pool.execute(
      `SELECT id, session_id, role, content, attachment_name, attachment_type, attachment_data, created_at
       FROM conversations
       WHERE session_id = ?
       ORDER BY id ASC
       LIMIT ${safeLimit}`,
      [parsedSessionId],
    );
    return rows;
  }

  const [rows] = await pool.execute(
    `SELECT id, session_id, role, content, attachment_name, attachment_type, attachment_data, created_at
     FROM conversations
     ORDER BY id DESC
     LIMIT ${safeLimit}`,
  );
  return rows.reverse();
};

const generateAssistantAnswer = async ({
  historyrows,
  question,
  attachment,
}) => {
  // Build current message parts first so unsupported formats fail cleanly
  const messageParts = buildUserMessageParts(question, attachment, {
    includeInlineData: true,
  });

  const formattedHistory = formatGeminiHistory(historyrows);

  const chat = geminicliant.chats.create({
    model: Gemini_Model,
    config: {
      maxOutputTokens: 1000,
    },
    history: formattedHistory,
  });

  const messagePayload =
    messageParts.length === 1 && messageParts[0].text
      ? messageParts[0].text
      : messageParts;

  const result = await chat.sendMessage({ message: messagePayload });
  const totalTokenCount = result.usageMetadata?.totalTokenCount ?? 0;
  console.log(totalTokenCount);
  return {
    text: result.text,
    totalTokenCount,
  };
};

// display the question and answer
const getMessageBYID = async (messageId) => {
  const [rows] = await pool.execute(
    `SELECT id, session_id, role, content, attachment_name, attachment_type, attachment_data, token_count, created_at
     FROM conversations
     WHERE id = ?
     LIMIT 1`,
    [messageId],
  );
  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    session_id: rows[0].session_id,
    role: rows[0].role,
    content: rows[0].content,
    attachment_name: rows[0].attachment_name || null,
    attachment_type: rows[0].attachment_type || null,
    attachment_data: rows[0].attachment_data || null,
    token_count: Number(rows[0].token_count || 0),
    created_at: rows[0].created_at,
  };
};

export async function createConvertionService(
  question,
  { sessionId = null, userId = null, attachment = null } = {},
) {
  const cleanQuestion = typeof question === "string" ? question.trim() : "";
  const validAttachment =
    attachment &&
    typeof attachment.name === "string" &&
    typeof attachment.dataUrl === "string" &&
    attachment.dataUrl.startsWith("data:")
      ? {
          name: attachment.name.slice(0, 255),
          type: resolveMimeType(
            attachment.name,
            attachment.type,
            parseDataUrl(attachment.dataUrl)?.mimeType,
          ).slice(0, 100),
          dataUrl: attachment.dataUrl,
        }
      : null;

  if (!cleanQuestion && !validAttachment) {
    const error = new Error("question or file attachment is required");
    error.status = 400;
    throw error;
  }

  // Validate attachment format before inserting DB records
  buildUserMessageParts(cleanQuestion, validAttachment, {
    includeInlineData: true,
  });

  const parsedUserId = userId ? Number.parseInt(userId, 10) : null;
  const safeUserId =
    parsedUserId && !Number.isNaN(parsedUserId) ? parsedUserId : null;

  let activeSessionId = sessionId ? Number.parseInt(sessionId, 10) : null;
  if (activeSessionId && Number.isNaN(activeSessionId)) {
    activeSessionId = null;
  }

  if (activeSessionId) {
    const existingSession = await getSessionById(activeSessionId);
    if (!existingSession) {
      activeSessionId = null;
    }
  }

  if (!activeSessionId) {
    const title = buildTitleFromQuestion(cleanQuestion, validAttachment?.name);
    const [sessionResult] = await pool.execute(
      `INSERT INTO chat_sessions (user_id, title) VALUES (?, ?)`,
      [safeUserId, title],
    );
    activeSessionId = sessionResult.insertId;
  }

  // get recent data only for this conversation session
  const historyrows = await getRecordConversationRows(20, activeSessionId);

  // generate answer first or save user message then answer
  const [result] = await pool.execute(
    `INSERT INTO conversations
       (session_id, role, content, attachment_name, attachment_type, attachment_data)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      activeSessionId,
      "user",
      cleanQuestion,
      validAttachment?.name || null,
      validAttachment?.type || null,
      validAttachment?.dataUrl || null,
    ],
  );

  const { text, totalTokenCount } = await generateAssistantAnswer({
    historyrows,
    question: cleanQuestion,
    attachment: validAttachment,
  });

  // insert assistant response
  const [createAssistantMesaggeResult] = await pool.execute(
    `INSERT INTO conversations (session_id, role, content, token_count) VALUES (?, ?, ?, ?)`,
    [activeSessionId, "assistant", text, totalTokenCount],
  );

  // bump session updated_at so it moves to the top of recent conversations
  await pool.execute(
    `UPDATE chat_sessions SET updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [activeSessionId],
  );

  const session = await getSessionById(activeSessionId);
  const userConversation = await getMessageBYID(result.insertId);
  const assistantConversation = await getMessageBYID(
    createAssistantMesaggeResult.insertId,
  );

  return {
    session,
    userConversation,
    assistantConversation,
  };
}
