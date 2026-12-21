import { Languages, Bot, UserRound } from "lucide-react";

export default function ChatMessage({
  message,
  onTranslate
}) {
  const isBot = message.sender === "bot";

  return (
    <div className={`hg-chat-message ${isBot ? "bot" : "user"}`}>
      <div className="hg-chat-avatar">
        {isBot ? <Bot size={19} /> : <UserRound size={19} />}
      </div>

      <div className="hg-chat-message-content">
        <div className="hg-chat-bubble">
          {message.text}
        </div>

        {isBot && message.answerEnglish && (
          <div className="hg-translation-options">
            <span>
              <Languages size={13} />
              Translate:
            </span>

            <button onClick={() => onTranslate(message, "te")}>
              తెలుగు
            </button>

            <button onClick={() => onTranslate(message, "hi")}>
              हिन्दी
            </button>

            <button onClick={() => onTranslate(message, "ur")}>
              اردو
            </button>

            {message.translated && (
              <button onClick={() => onTranslate(message, "en")}>
                English
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}