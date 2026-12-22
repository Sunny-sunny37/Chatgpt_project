import {
  createConvertionService,
  getRecordConversationRows,
  getChatSessionsService,
} from "../service/chat.service.js";

export async function createConversionController(req, res, next) {
  try {
    const { question, sessionId, userId, attachment } = req.body;
    const result = await createConvertionService(question, {
      sessionId,
      userId,
      attachment,
    });
    res.status(201).json({
      success: true,
      message: "conversation posted successfully",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getConversionController(req, res, next) {
  try {
    const { sessionId } = req.query;
    const result = await getRecordConversationRows(200, sessionId || null);
    res.status(200).json({
      success: true,
      message: "Conversation fetched sucessfully.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getChatSessionsController(req, res, next) {
  try {
    const { userId, q } = req.query;
    const sessions = await getChatSessionsService(userId || null, q || "");
    res.status(200).json({
      success: true,
      message: "Chat sessions fetched successfully.",
      data: sessions,
    });
  } catch (error) {
    return next(error);
  }
}
