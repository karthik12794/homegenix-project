import { useEffect, useRef, useState } from "react";

import {
  Bot,
  X,
  Send,
  Mic,
  Volume2,
  VolumeX,
  Sparkles,
  Minimize2,
  Languages,
  MessageCircle,
  LoaderCircle
} from "lucide-react";

import ChatMessage from "./ChatMessage";

import faqs from "../data/chatbotFAQs.json";

import {
  detectLanguage,
  translateText,
  findBestAnswer
} from "../utils/chatbotSearch";

import "../styles/chatbot.css";

const welcomeMessage = {
  id: 1,
  sender: "bot",
  text: "Welcome to HOMEGENIX! How can I help you today?"
};

const suggestions = [
  "How can I book a service?",
  "How can I find an electrician?",
  "How can I become a worker?",
  "How can I check my booking status?"
];

const voiceLanguages = [
  { code: "en-IN", name: "English" },
  { code: "te-IN", name: "Telugu" },
  { code: "hi-IN", name: "Hindi" },
  { code: "ur-PK", name: "Urdu" },
  { code: "ta-IN", name: "Tamil" },
  { code: "kn-IN", name: "Kannada" },
  { code: "ml-IN", name: "Malayalam" },
  { code: "bn-IN", name: "Bengali" }
];

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState("");

  const [typing, setTyping] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [listening, setListening] = useState(false);

  const [voiceLanguage, setVoiceLanguage] = useState("en-IN");
  const [speaking, setSpeaking] = useState(false);

  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth"
    });
  }, [messages, typing]);

  useEffect(() => {
    if (!open || minimized) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, minimized]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const sendMessage = async (text = input) => {
    const originalText = text.trim();

    if (!originalText || typing || translating) return;

    const userMessage = {
      id: Date.now(),
      sender: "user",
      text: originalText
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput("");
    setTranslating(true);

    let englishQuery = originalText;

    try {
      const detectedLanguage = detectLanguage(originalText);

      if (detectedLanguage !== "en") {
        englishQuery = await translateText(
          originalText,
          detectedLanguage,
          "en"
        );
      }

      setTranslating(false);
      setTyping(true);

      const matchedFAQ = findBestAnswer(englishQuery, faqs);

      await new Promise((resolve) => setTimeout(resolve, 900));

      let answer;

      if (matchedFAQ) {
        answer = matchedFAQ.answer;
      } else {
        answer =
          "I'm sorry, I couldn't find a reliable answer to that question in my current HOMEGENIX knowledge base. Please try asking in a different way or contact HOMEGENIX support.";
      }

      const botMessage = {
        id: Date.now() + 1,
        sender: "bot",
        text: answer,
        answerEnglish: answer
      };

      setMessages((previous) => [...previous, botMessage]);
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 2,
          sender: "bot",
          text:
            error.message ||
            "Sorry, something went wrong. Please try again."
        }
      ]);
    } finally {
      setTyping(false);
      setTranslating(false);
    }
  };

  const translateAnswer = async (message, language) => {
    if (!message.answerEnglish) return;

    try {
      const translated = await translateText(
        message.answerEnglish,
        "en",
        language
      );

      setMessages((previous) =>
        previous.map((item) =>
          item.id === message.id
            ? {
                ...item,
                text: translated,
                translated: language !== "en"
              }
            : item
        )
      );
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          id: Date.now(),
          sender: "bot",
          text: "Sorry, translation is unavailable right now."
        }
      ]);
    }
  };

  const startVoiceRecognition = async () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Speech recognition is not supported in this browser. Please try Google Chrome."
      );
      return;
    }

    try {
      // Request microphone access when Speak is pressed.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      stream.getTracks().forEach((track) => track.stop());

      const recognition = new SpeechRecognition();

      recognition.lang = voiceLanguage;
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setListening(true);

      recognition.onresult = (event) => {
        const transcript =
          event.results[0][0].transcript;

        setInput(transcript);
      };

      recognition.onerror = (event) => {
        console.error("Speech recognition:", event.error);
        setListening(false);
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (error) {
      console.error(error);
      setListening(false);

      alert(
        "Microphone access was not available. Please check your browser permission settings."
      );
    }
  };

  const stopVoiceRecognition = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const speakAnswer = (text) => {
    if (!("speechSynthesis" in window)) {
      alert("Text-to-speech is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-IN";

    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const closeChat = () => {
    setOpen(false);
    setMinimized(false);
    stopVoiceRecognition();
    window.speechSynthesis?.cancel();
    setSpeaking(false);
  };

  return (
    <>
      {!open && (
        <button
          className="hg-chat-launcher"
          onClick={() => setOpen(true)}
          aria-label="Open HOMEGENIX assistant"
        >
          <span className="hg-chat-launcher-ring" />
          <span className="hg-chat-launcher-ring ring-two" />

          <span className="hg-chat-launcher-icon">
            <MessageCircle size={27} />
          </span>

          <span className="hg-chat-launcher-sparkle">
            <Sparkles size={15} />
          </span>

          <span className="hg-chat-launcher-tooltip">
            Need help? Chat with us
          </span>
        </button>
      )}

      {open && (
        <div
          className="hg-chat-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeChat();
            }
          }}
        >
          <section
            className={`hg-chat-window ${
              minimized ? "minimized" : ""
            }`}
          >
            <header className="hg-chat-header">
              <div className="hg-chat-brand">
                <div className="hg-chat-brand-icon">
                  <Bot size={25} />
                  <span />
                </div>

                <div>
                  <h2>HOMEGENIX Assistant</h2>
                  <p>
                    <span className="hg-online-dot" />
                    Online · Help is here
                  </p>
                </div>
              </div>

              <div className="hg-chat-header-actions">
                <button
                  onClick={() => setMinimized(!minimized)}
                  title="Minimize"
                >
                  <Minimize2 size={18} />
                </button>

                <button onClick={closeChat} title="Close">
                  <X size={21} />
                </button>
              </div>
            </header>

            {!minimized && (
              <>
                <div className="hg-chat-welcome">
                  <div className="hg-welcome-icon">
                    <Sparkles size={22} />
                  </div>

                  <h3>How can we help you?</h3>

                  <p>
                    Ask us anything about HOMEGENIX services,
                    bookings, workers and your account.
                  </p>
                </div>

                <div className="hg-chat-messages">
                  {messages.map((message) => (
                    <ChatMessage
                      key={message.id}
                      message={message}
                      onTranslate={translateAnswer}
                    />
                  ))}

                  {(typing || translating) && (
                    <div className="hg-chat-message bot">
                      <div className="hg-chat-avatar">
                        <Bot size={19} />
                      </div>

                      <div className="hg-typing-bubble">
                        {translating ? (
                          <>
                            <LoaderCircle size={16} className="hg-spin" />
                            Translating your message...
                          </>
                        ) : (
                          <>
                            <span />
                            <span />
                            <span />
                          </>
                        )}
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {messages.length === 1 && (
                  <div className="hg-chat-suggestions">
                    <p>Popular questions</p>

                    <div>
                      {suggestions.map((suggestion) => (
                        <button
                          key={suggestion}
                          onClick={() => sendMessage(suggestion)}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="hg-chat-voice-settings">
                  <Languages size={15} />

                  <span>Speak in:</span>

                  <select
                    value={voiceLanguage}
                    onChange={(event) =>
                      setVoiceLanguage(event.target.value)
                    }
                  >
                    {voiceLanguages.map((language) => (
                      <option
                        key={language.code}
                        value={language.code}
                      >
                        {language.name}
                      </option>
                    ))}
                  </select>
                </div>

                <form
                  className="hg-chat-input-area"
                  onSubmit={(event) => {
                    event.preventDefault();
                    sendMessage();
                  }}
                >
                  <input
                    value={input}
                    onChange={(event) =>
                      setInput(event.target.value)
                    }
                    placeholder="Type your question in any supported language..."
                    disabled={typing || translating}
                  />

                  <button
                    type="button"
                    className={`hg-chat-mic ${
                      listening ? "recording" : ""
                    }`}
                    onClick={
                      listening
                        ? stopVoiceRecognition
                        : startVoiceRecognition
                    }
                    title="Speak your question"
                  >
                    <Mic size={19} />
                  </button>

                  <button
                    type="submit"
                    className="hg-chat-send"
                    disabled={
                      !input.trim() || typing || translating
                    }
                    title="Send message"
                  >
                    <Send size={18} />
                  </button>
                </form>

                {listening && (
                  <p className="hg-listening-text">
                    Listening... Speak now.
                  </p>
                )}

                <footer className="hg-chat-footer">
                  <span>
                    <Sparkles size={12} />
                    Powered by HOMEGENIX Help Assistant
                  </span>

                  {messages.some(
                    (message) =>
                      message.sender === "bot" &&
                      message.answerEnglish
                  ) && (
                    <button
                      onClick={() => {
                        const lastAnswer = [...messages]
                          .reverse()
                          .find(
                            (message) =>
                              message.sender === "bot" &&
                              message.answerEnglish
                          );

                        if (lastAnswer) {
                          speakAnswer(lastAnswer.answerEnglish);
                        }
                      }}
                    >
                      {speaking ? (
                        <VolumeX size={15} />
                      ) : (
                        <Volume2 size={15} />
                      )}
                      Read answer
                    </button>
                  )}
                </footer>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}