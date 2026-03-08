import { useRef, useEffect } from 'react';
import { Sparkles } from 'lucide-react';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatMessagesProps {
  messages: Message[];
  onMessageSend: (message: string) => void;
}

export function ChatMessages({ messages, onMessageSend }: ChatMessagesProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <div className="px-4 py-6 space-y-4">
      {messages.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-96 text-center px-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-orange-500 via-pink-500 to-rose-500 flex items-center justify-center mb-4 shadow-2xl shadow-pink-500/40 animate-pulse">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-600 dark:from-cyan-400 dark:via-teal-400 dark:to-blue-400 bg-clip-text text-transparent mb-2">
            Your AI Travel Assistant
          </h2>
          <p className="text-slate-700 dark:text-slate-300 max-w-md font-medium">
            Ask me anything about flights, or use the search form above to get started.
          </p>
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
            <button
              onClick={() => onMessageSend('Find me the cheapest flight to Goa next weekend')}
              className="p-4 bg-gradient-to-br from-blue-50 to-cyan-100 dark:from-slate-700 dark:to-slate-600 rounded-xl border-2 border-blue-300 dark:border-cyan-600 hover:border-cyan-500 hover:shadow-lg transition-all text-left active:scale-95"
            >
              <p className="text-sm text-slate-800 dark:text-slate-200 font-semibold">
                Find me the cheapest flight to Goa next weekend
              </p>
            </button>
            <button
              onClick={() => onMessageSend('Show morning flights to Mumbai under ₹5000')}
              className="p-4 bg-gradient-to-br from-emerald-50 to-teal-100 dark:from-slate-700 dark:to-slate-600 rounded-xl border-2 border-emerald-300 dark:border-teal-600 hover:border-teal-500 hover:shadow-lg transition-all text-left active:scale-95"
            >
              <p className="text-sm text-slate-800 dark:text-slate-200 font-semibold">
                Show morning flights to Mumbai under ₹5000
              </p>
            </button>
          </div>
        </div>
      ) : (
        <>
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[80%] sm:max-w-[70%] rounded-2xl px-4 py-3 ${
                  message.role === 'user'
                    ? 'bg-gradient-to-br from-blue-600 via-cyan-600 to-teal-600 text-white shadow-xl shadow-cyan-500/40'
                    : 'bg-gradient-to-br from-white to-orange-50 dark:from-slate-700 dark:to-slate-600 border-2 border-orange-300 dark:border-orange-600 text-slate-800 dark:text-slate-200 shadow-lg'
                }`}
              >
                {message.role === 'assistant' && (
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-orange-500 to-pink-500 flex items-center justify-center shadow-md">
                      <Sparkles className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-xs font-bold text-orange-700 dark:text-orange-400">
                      AI Assistant
                    </span>
                  </div>
                )}
                <p className="text-sm leading-relaxed">{message.content}</p>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </>
      )}
    </div>
  );
}

interface ChatInputProps {
  onMessageSend: (message: string) => void;
  inputValue: string;
  setInputValue: (value: string) => void;
}

export function ChatInput({ onMessageSend, inputValue, setInputValue }: ChatInputProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      onMessageSend(inputValue.trim());
      setInputValue('');
    }
  };

  return (
    <div className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-4 shadow-lg shadow-slate-200/50 dark:shadow-slate-900/50">
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
        <div className="relative flex items-center gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Ask about flights, prices, or travel tips..."
            className="flex-1 px-4 py-3 pr-12 rounded-xl border-2 border-blue-300 dark:border-slate-600 focus:outline-none focus:ring-4 focus:ring-cyan-400 focus:border-cyan-500 transition-all bg-gradient-to-r from-white to-blue-50 dark:from-slate-700 dark:to-slate-600 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={!inputValue.trim()}
            className="absolute right-2 w-10 h-10 flex items-center justify-center rounded-lg bg-gradient-to-br from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 text-white transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-pink-500/40 active:scale-90"
            aria-label="Send message"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2m0 0v-8m0 8l-6-4m6 4l6-4" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}
