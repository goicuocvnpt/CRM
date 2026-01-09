import { GoogleGenAI } from "@google/genai";
import { FeedbackData } from '../types';

export const analyzeFeedbackTrends = async (feedbackList: FeedbackData[]): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Prepare data for the prompt
    const feedbackText = feedbackList.map(f => 
        `- [${f.category}] (${f.status}): ${f.content}`
    ).join('\n');

    const prompt = `
    Bạn là một trợ lý phân tích kinh doanh cao cấp. Hãy phân tích các phản hồi của nhân viên dưới đây và cung cấp một bản tóm tắt điều hành ngắn gọn bằng Tiếng Việt.
    Làm nổi bật các mối quan tâm chính, cảm xúc và các đề xuất hành động.
    
    Dữ liệu phản hồi:
    ${feedbackText}
    
    Định dạng câu trả lời bằng Markdown với các tiêu đề rõ ràng.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
        });
        return response.text || "Không tạo được thông tin chi tiết.";
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "Không thể tạo thông tin chi tiết AI. Vui lòng kiểm tra mạng hoặc hạn mức API.";
    }
};

export const askBusinessAssistant = async (question: string, contextData: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = `
    Ngữ cảnh:
    ${contextData}

    Câu hỏi của người dùng: ${question}

    Trả lời như một trợ lý thông minh doanh nghiệp hữu ích bằng Tiếng Việt. Giữ thái độ chuyên nghiệp và ngắn gọn.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
        });
        return response.text || "Tôi không thể xử lý yêu cầu đó.";
    } catch (error) {
        return "Dịch vụ tạm thời không khả dụng.";
    }
}