
import { createConvertionService } from "../service/chat.service.js";
import {getRecordConversationRows} from '../service/chat.service.js'
    


export async function createConversionController(req,
    res, next){
try {
    //console.log(req.body);
const {question} = req.body;
    const result = await createConvertionService(question);
res.status(201).json({
    success: true,
    message:'conversation posted successfully',
    data: result,
});

} catch (error) {
      return  next(error);
      };
}


export async function getConversionController(req, res, next) {
  try {
    const result = await getRecordConversationRows(100);
    res.status(200).json({
      success: true,
      message: "Conversation fetched sucessfully.",
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}



