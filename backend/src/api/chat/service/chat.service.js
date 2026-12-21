import pool from "../../../../DB/db.config.js"; // import database.
import { GoogleGenAI } from "@google/genai";
const Gemini_Model = process.env.Gemini_Model || "gemini-3.5-flash-lite";

const geminicliant = new GoogleGenAI({ apiKey: process.env.Geminai_API_Key });

export const getRecordConversationRows = async (Limit = 5) => {
  const normalizedLimit = Number.parseInt(Limit, 10);
  const safeLimit =
    Number.isNaN(normalizedLimit) ||
    normalizedLimit <= 0 ||
    normalizedLimit > 20
      ? 20
      : normalizedLimit;

  const [rows] = await pool.execute(
    `select id,role, content, created_at
     from conversations 
     ORDER BY id DESC 
     LIMIT ${safeLimit}`,
  );
  return rows.reverse();
};

const generateAssistantAnswer = async ({ historyrows, question }) => {
  // format history
  const formattedHistory = historyrows.map((row) => ({
    role: row.role === "assistant" ? "model" : "user",
    parts: [{ text: row.content }],
  }));

  const chat = geminicliant.chats.create({
    model: Gemini_Model,
    config: {
      maxOutputTokens: 1000,
    },
    history: formattedHistory,
  });
  // send message
  const result = await chat.sendMessage({ message: question });
  console.log(result.usageMetadata.totalTokenCount);
  return {
    text: result.text,
    totalTokenCount: result.usageMetadata.totalTokenCount,
  };
};

// display the question and answer
const getMessageBYID = async (messageId) => {
  const [rows] = await pool.execute(
    ` SELECT id, role, content, token_count, created_at FROM conversations WHERE id =? LIMIT 1 `,
    [messageId],
  );
  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    role: rows[0].role,
    content: rows[0].content,
    token_count: Number(rows[0].token_count || 0),
    created_at: rows[0].created_at,
  };
};

export async function createConvertionService(question) {
  try {
    if (!question.trim()) {
      const error = new Error("question is required");
      error.status = 400;
      throw error;
    }
    //save to db
    // await pool.execute("INSERT INTO conversations (content) VALUES (?)", [
    //   question,
    // ]);

    //get recent data
    const historyrows = await getRecordConversationRows(20);

    // insert new conversation
    const [result] = await pool.execute(
      "INSERT INTO conversations (content) VALUES (?)",
      [question],
    );

    const { text, totalTokenCount } = await generateAssistantAnswer({
      historyrows,
      question,
    });
    // insert assistant resplonse
    const [createAssistantMesaggeResult] = await pool.execute(
      ` INSERT INTO conversations (role, content, token_count) VALUES (?,?,?)`,
      ["assistant", text, totalTokenCount],
    );
    // display the assistant and user conersation
    const userConversation = await getMessageBYID(result.insertId);
    const assistantConversation = await getMessageBYID(
      createAssistantMesaggeResult.insertId,
    );

    return {
      userConversation,
      assistantConversation,
    };

    //return `chat saved to db with question: ${question}`;
  } catch (error) {
    throw error;
  }
}