export async function chatWithAI(req, res) {
  try {
    const { message, conversationHistory = [] } = req.body;

    if (!message) {
      return res.status(400).json({ message: "Message is required" });
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "http://localhost:5173",
        "X-Title": "Learn Together Chat AI",
      },
      body: JSON.stringify({
        model: "meta-llama/llama-3.1-8b-instruct:free",
        messages: [
          {
            role: "system",
            content: "Bạn là một AI assistant thông minh và hữu ích, chuyên hỗ trợ học ngôn ngữ và giáo dục. Hãy trả lời bằng tiếng Việt một cách thân thiện và chi tiết. Nếu người dùng hỏi về học ngôn ngữ, hãy đưa ra lời khuyên thực tế và bài tập cụ thể."
          },
          ...conversationHistory.slice(-10),
          {
            role: "user",
            content: message
          }
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenRouter API Error:", response.status, errorText);
      return res.status(response.status).json({ 
        message: "Lỗi từ OpenRouter API",
        details: errorText
      });
    }

    const data = await response.json();
    const aiResponse = data.choices[0]?.message?.content || "Xin lỗi, tôi không thể trả lời câu hỏi này.";

    res.status(200).json({ 
      success: true, 
      message: aiResponse,
      usage: data.usage
    });

  } catch (error) {
    console.error("Error in chatWithAI controller:", error);
    res.status(500).json({ message: "Lỗi máy chủ nội bộ" });
  }
}
