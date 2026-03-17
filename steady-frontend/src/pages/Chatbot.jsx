import React, { useState, useRef, useEffect } from 'react';
import { Send, Mic, Bot, User } from 'lucide-react';
import toast from 'react-hot-toast';
import API from '../api/axios';
import { DEMO_CHAT_HISTORY } from '../demo/mockData';

const DEMO_MODE = process.env.REACT_APP_DEMO === 'true';

const INITIAL_SUGGESTIONS = [
  'Show pending invoices',
  'Check low stock',
  'Cash flow this week',
];

/* Demo bot responses */
const DEMO_RESPONSES = {
  invoice: {
    reply_text: 'You have 3 pending invoices totalling ₹59,500 and 3 overdue invoices for ₹1,24,550.',
    data: [
      { customer: 'Sunita Devi', amount_due: 52000, status: 'overdue', days_overdue: 7 },
      { customer: 'Manoj Traders', amount_due: 18500, status: 'pending', days_overdue: 0 },
      { customer: 'Ananya Foods', amount_due: 67000, status: 'overdue', days_overdue: 16 },
    ],
    suggestions: ['Send reminder to overdue', 'Mark invoice as paid', 'Export invoices'],
  },
  stock: {
    reply_text: 'You have 3 items that are running low on stock and need to be reordered soon.',
    data: [
      { item: 'Basmati Rice', quantity: '4 kg', reorder_at: '10 kg', status: 'critical' },
      { item: 'Mustard Oil', quantity: '2 litre', reorder_at: '5 litre', status: 'critical' },
      { item: 'Sugar', quantity: '3 kg', reorder_at: '8 kg', status: 'low' },
    ],
    suggestions: ['Import stock via Bridge', 'View all inventory', 'Set reorder alerts'],
  },
  cash: {
    reply_text: 'Based on your pending invoices, here\'s your expected cash flow for the next 4 weeks:',
    data: [
      { week: 'Week 1', expected_inflow: '₹59,500', invoice_count: 3 },
      { week: 'Week 2', expected_inflow: '₹31,200', invoice_count: 1 },
      { week: 'Week 3', expected_inflow: '₹0', invoice_count: 0 },
      { week: 'Week 4', expected_inflow: '₹9,800', invoice_count: 1 },
    ],
    suggestions: ['Show overdue invoices', 'View analytics', 'Send reminders'],
  },
  default: {
    reply_text: 'I can help you with invoices, inventory stock levels, orders, and cash flow analysis. What would you like to check?',
    data: [],
    suggestions: ['Show pending invoices', 'Check low stock', 'Cash flow this week'],
  },
};

function getDemoResponse(text) {
  const t = text.toLowerCase();
  if (/invoice|payment|paid|overdue|unpaid/.test(t)) return DEMO_RESPONSES.invoice;
  if (/stock|inventory|item|low/.test(t)) return DEMO_RESPONSES.stock;
  if (/cash|money|receive|week|income|flow/.test(t)) return DEMO_RESPONSES.cash;
  return DEMO_RESPONSES.default;
}

function formatTime(date) {
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export default function Chatbot() {
  const [messages, setMessages] = useState(
    DEMO_MODE ? DEMO_CHAT_HISTORY : [
      {
        id: 'welcome',
        role: 'assistant',
        text: "Hello! I'm your AI business assistant. Ask me anything about your orders, invoices, inventory, or cash flow.",
        time: new Date(),
        suggestions: INITIAL_SUGGESTIONS,
      },
    ]
  );
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('en');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);

  const sendMessage = async (text) => {
    const msgText = (text || input).trim();
    if (!msgText || loading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: msgText,
      time: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      let responseData;

      if (DEMO_MODE) {
        // Simulate network delay
        await new Promise((r) => setTimeout(r, 800));
        responseData = getDemoResponse(msgText);
      } else {
        const res = await API.post('/chatbot/message', { message: msgText, language });
        responseData = {
          reply_text: res.data.reply_text,
          data: res.data.data,
          suggestions: res.data.suggestions,
        };
      }

      const assistantMsg = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: responseData.reply_text,
        time: new Date(),
        data: responseData.data,
        suggestions: responseData.suggestions,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const errorMsg = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        text: "Sorry, I couldn't process that request. Please try again.",
        time: new Date(),
        suggestions: INITIAL_SUGGESTIONS,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  /* last suggestions from messages */
  const lastSuggestions = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].suggestions?.length) return messages[i].suggestions;
    }
    return INITIAL_SUGGESTIONS;
  })();

  return (
    <div className="chatbot-page">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-left">
          <div className="chat-header-avatar">
            <Bot size={20} />
          </div>
          <div>
            <h2 className="chat-header-title">AI Assistant</h2>
            <span className="chat-header-status">Online · Ready to help</span>
          </div>
        </div>
        <div className="chat-lang-toggle">
          <button
            className={`chat-lang-btn ${language === 'en' ? 'chat-lang-btn--active' : ''}`}
            onClick={() => setLanguage('en')}
          >
            EN
          </button>
          <button
            className={`chat-lang-btn ${language === 'hi' ? 'chat-lang-btn--active' : ''}`}
            onClick={() => setLanguage('hi')}
          >
            हिं
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-msg chat-msg--${msg.role}`}>
            <div className={`chat-msg-avatar chat-msg-avatar--${msg.role}`}>
              {msg.role === 'assistant' ? <Bot size={16} /> : <User size={16} />}
            </div>
            <div className={`chat-bubble chat-bubble--${msg.role}`}>
              <p className="chat-bubble-text">{msg.text}</p>

              {/* Data cards */}
              {msg.data && Array.isArray(msg.data) && msg.data.length > 0 && (
                <div className="chat-data-cards">
                  {msg.data.slice(0, 3).map((item, idx) => (
                    <div key={idx} className="chat-data-card">
                      {Object.entries(item).slice(0, 4).map(([key, val]) => (
                        <div key={key} className="chat-data-row">
                          <span className="chat-data-key">{key.replace(/_/g, ' ')}</span>
                          <span className="chat-data-val">
                            {typeof val === 'number' && key.includes('amount') ? `₹${val.toLocaleString('en-IN')}` : String(val)}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}

              <span className="chat-msg-time">{formatTime(msg.time)}</span>
            </div>
          </div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <div className="chat-msg chat-msg--assistant">
            <div className="chat-msg-avatar chat-msg-avatar--assistant">
              <Bot size={16} />
            </div>
            <div className="chat-bubble chat-bubble--assistant">
              <div className="chat-typing">
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      <div className="chat-suggestions">
        {lastSuggestions.map((s) => (
          <button
            key={s}
            className="chat-suggestion-chip"
            onClick={() => sendMessage(s)}
            disabled={loading}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Input Area */}
      <div className="chat-input-area">
        <button
          className="chat-mic-btn"
          onClick={() => toast('Voice input coming soon!', { icon: '🎙️' })}
        >
          <Mic size={20} />
        </button>
        <input
          ref={inputRef}
          type="text"
          className="chat-input"
          placeholder="Ask me anything about your business..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={loading}
        />
        <button
          className="chat-send-btn"
          onClick={() => sendMessage()}
          disabled={loading || !input.trim()}
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
