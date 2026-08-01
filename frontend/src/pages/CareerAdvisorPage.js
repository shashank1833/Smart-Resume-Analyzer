import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { ArrowLeft, Loader2, Send, Plus, MessageSquare, Trash2, Bot, User, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const CareerAdvisorPage = () => {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const messagesEndRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/career/conversations`);
      setConversations(res.data);
      if (res.data.length > 0 && !activeConvId) {
        setActiveConvId(res.data[0].id);
      }
    } catch (err) {
      toast.error('Failed to load conversations');
    } finally {
      setLoadingConvs(false);
    }
  }, [activeConvId]);

  const loadMessages = useCallback(async (convId) => {
    setLoadingMessages(true);
    try {
      const res = await axios.get(`${API}/career/conversations/${convId}`);
      setMessages(res.data.messages || []);
    } catch (err) {
      toast.error('Failed to load messages');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  useEffect(() => {
    if (activeConvId) loadMessages(activeConvId);
  }, [activeConvId, loadMessages]);

  const createConversation = async () => {
    try {
      const res = await axios.post(`${API}/career/conversations`);
      setConversations(prev => [res.data, ...prev]);
      setActiveConvId(res.data.id);
      setMessages([]);
    } catch (err) {
      toast.error('Failed to create conversation');
    }
  };

  const deleteConversation = async (convId, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`${API}/career/conversations/${convId}`);
      setConversations(prev => prev.filter(c => c.id !== convId));
      if (activeConvId === convId) {
        const remaining = conversations.filter(c => c.id !== convId);
        setActiveConvId(remaining.length > 0 ? remaining[0].id : null);
        setMessages([]);
      }
    } catch (err) {
      toast.error('Failed to delete conversation');
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || sending || !activeConvId) return;
    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await axios.post(`${API}/career/conversations/${activeConvId}/messages`, {
        message: userMsg.content,
      });
      setMessages(prev => [...prev, res.data]);
      loadConversations();
    } catch (err) {
      toast.error('Failed to get response');
      setMessages(prev => prev.slice(0, -1));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const renderMarkdown = (text) => {
    if (!text) return null;
    let html = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code class="px-1.5 py-0.5 rounded-lg bg-cream-100 text-bark-700 text-sm font-mono">$1</code>')
      .replace(/```([\s\S]*?)```/g, '<pre class="p-4 rounded-xl bg-cream-50 border border-cream-200 text-sm overflow-x-auto my-2 font-mono text-bark-700"><code>$1</code></pre>')
      .replace(/^### (.*$)/gm, '<h3 class="text-lg font-bold mt-4 mb-2 text-bark-800">$1</h3>')
      .replace(/^## (.*$)/gm, '<h2 class="text-xl font-bold mt-4 mb-2 text-bark-800">$1</h2>')
      .replace(/^# (.*$)/gm, '<h1 class="text-2xl font-bold mt-4 mb-2 text-bark-800">$1</h1>')
      .replace(/^- (.*$)/gm, '<li class="ml-4 list-disc text-bark-600">$1</li>')
      .replace(/^(\d+)\. (.*$)/gm, '<li class="ml-4 list-decimal text-bark-600">$2</li>')
      .replace(/\n\n/g, '<br/><br/>')
      .replace(/\n/g, '<br/>');
    return <div dangerouslySetInnerHTML={{ __html: html }} />;
  };

  const quickQuestions = [
    "Which career path suits my skills?",
    "How can I improve my resume?",
    "What should I learn next?",
    "Which companies should I target?",
    "What certifications are valuable?",
    "How to prepare for interviews?",
  ];

  return (
    <div className="min-h-screen bg-cream-100 pt-16">
      <div className="flex h-[calc(100vh-4rem)]">
        {/* Sidebar */}
        <div className="w-80 flex-shrink-0 bg-white border-r border-cream-200 flex flex-col">
          <div className="p-4 border-b border-cream-200">
            <button onClick={() => navigate(-1)} className="flex items-center gap-2 mb-3 text-sm text-bark-400 hover:text-bark-800 transition-colors">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <h1 className="text-lg font-heading font-bold flex items-center gap-2 text-bark-800">
              <Sparkles className="w-5 h-5 text-bark-600" /> AI Career Advisor
            </h1>
          </div>
          <div className="p-3">
            <Button onClick={createConversation} className="w-full bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]" size="sm">
              <Plus className="w-4 h-4 mr-2" /> New Conversation
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
            {loadingConvs ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-bark-400" /></div>
            ) : conversations.length === 0 ? (
              <p className="text-center text-sm py-8 text-bark-400">No conversations yet</p>
            ) : conversations.map(conv => (
              <div
                key={conv.id}
                onClick={() => setActiveConvId(conv.id)}
                className={`group flex items-center gap-2 p-2.5 rounded-xl cursor-pointer text-sm transition-colors ${
                  activeConvId === conv.id
                    ? 'bg-cream-100 text-bark-800 font-medium'
                    : 'text-bark-400 hover:bg-cream-50'
                }`}
              >
                <MessageSquare className="w-4 h-4 flex-shrink-0" />
                <span className="truncate flex-1">{conv.title}</span>
                <button onClick={(e) => deleteConversation(conv.id, e)} className="opacity-0 group-hover:opacity-100 hover:text-red-500 transition-opacity">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col">
          {!activeConvId ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center max-w-md px-4">
                <div className="w-16 h-16 rounded-3xl mx-auto mb-4 flex items-center justify-center bg-cream-100 border border-cream-200">
                  <Sparkles className="w-8 h-8 text-bark-600" />
                </div>
                <h2 className="text-2xl font-heading font-bold mb-2 text-bark-800">
                  AI Career Advisor
                </h2>
                <p className="mb-6 text-bark-400">
                  Get personalized career advice powered by AI. Ask about career paths, resume improvements, skill development, and more.
                </p>
                <Button onClick={createConversation} className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]">
                  <Plus className="w-4 h-4 mr-2" /> Start a Conversation
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {loadingMessages ? (
                  <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-bark-400" /></div>
                ) : messages.length === 0 ? (
                  <div className="max-w-2xl mx-auto text-center py-12">
                    <Bot className="w-12 h-12 mx-auto mb-4 text-bark-400" />
                    <h3 className="text-lg font-semibold mb-2 text-bark-800">How can I help you today?</h3>
                    <p className="text-sm mb-6 text-bark-400">I have access to your resume data and can provide personalized advice.</p>
                    <div className="grid grid-cols-2 gap-2">
                      {quickQuestions.map((q, i) => (
                        <button
                          key={i}
                          onClick={() => { setInput(q); }}
                          className="text-left p-3 rounded-xl text-sm transition-colors bg-cream-50 hover:bg-cream-100 text-bark-600 border border-cream-200/60"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg, i) => (
                    <div key={msg.id || i} className={`flex gap-3 max-w-3xl mx-auto ${msg.role === 'user' ? 'justify-end' : ''}`}>
                      {msg.role !== 'user' && (
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-cream-100 border border-cream-200">
                          <Bot className="w-4 h-4 text-bark-600" />
                        </div>
                      )}
                      <div className={`rounded-2xl px-4 py-3 max-w-[80%] ${
                        msg.role === 'user'
                          ? 'bg-bark-800 text-cream-100'
                          : 'bg-white text-bark-800 border border-cream-200/60 shadow-soft'
                      }`}>
                        {msg.role === 'user' ? (
                          <p className="whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                          <div className="prose prose-sm max-w-none">{renderMarkdown(msg.content)}</div>
                        )}
                      </div>
                      {msg.role === 'user' && (
                        <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-cream-100 border border-cream-200">
                          <User className="w-4 h-4 text-bark-600" />
                        </div>
                      )}
                    </div>
                  ))
                )}
                {sending && (
                  <div className="flex gap-3 max-w-3xl mx-auto">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-cream-100 border border-cream-200">
                      <Bot className="w-4 h-4 text-bark-600" />
                    </div>
                    <div className="rounded-2xl px-4 py-3 bg-white border border-cream-200/60 shadow-soft">
                      <div className="flex gap-1">
                        <span className="w-2 h-2 rounded-full animate-bounce bg-bark-400" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 rounded-full animate-bounce bg-bark-400" style={{ animationDelay: '150ms' }} />
                        <span className="w-2 h-2 rounded-full animate-bounce bg-bark-400" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t border-cream-200 bg-white">
                <div className="max-w-3xl mx-auto flex gap-2">
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask about career paths, resume tips, skills..."
                    disabled={sending}
                    className="bg-cream-50 border-cream-200 rounded-xl h-11 focus:border-bark-400 focus:ring-bark-400/20"
                  />
                  <Button onClick={sendMessage} disabled={sending || !input.trim()} size="icon" className="bg-bark-800 hover:bg-bark-900 text-cream-100 rounded-xl shadow-soft hover:shadow-soft-md transition-all active:scale-[0.98]">
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
