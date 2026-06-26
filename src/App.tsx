import { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import AppDrawer from './components/AppDrawer';
import FlightSearchCard, { SearchData } from './components/FlightSearchCard';
import { ChatMessages, ChatInput, Message } from './components/ChatInterface';
import SearchResults from './components/SearchResults';
import SearchHistory from './components/SearchHistory';
import LoginModal from './components/LoginModal';
import ProfilePage from './components/ProfilePage';
import { supabase, onAuthStateChange } from './services/auth';

interface SearchHistoryItem {
  id: string;
  search_number: number;
  from_location: string;
  to_location: string;
  depart_date: string;
  travelers: number;
  cabin_class: string;
}

function App() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSearchCollapsed, setIsSearchCollapsed] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [currentSearchData, setCurrentSearchData] = useState<SearchData | null>(null);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);
  const [nextSearchNumber, setNextSearchNumber] = useState(1);
  const [selectedSearchNumber, setSelectedSearchNumber] = useState<number | null>(null);
  const [chatVisible, setChatVisible] = useState(false);
  const [currentSearchId, setCurrentSearchId] = useState<string | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const currentSearchIdRef = useRef<string | null>(null);
  const ensureChatSessionPromiseRef = useRef<Promise<string | null> | null>(null);

  useEffect(() => {
    currentSearchIdRef.current = currentSearchId;
  }, [currentSearchId]);

  useEffect(() => {
    loadSearchHistory();

    const unsubscribe = onAuthStateChange((loggedIn, user) => {
      setIsLoggedIn(loggedIn);
    });

    return () => {
      unsubscribe?.unsubscribe();
    };
  }, []);

  const loadSearchHistory = async () => {
    const { data, error } = await supabase
      .from('search_history')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setSearchHistory(data);
      if (data.length > 0) {
        setNextSearchNumber(Math.max(...data.map(s => s.search_number)) + 1);
      }
    }
  };

  const loadMessagesForSearch = async (searchId: string) => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('search_id', searchId)
      .order('created_at', { ascending: true });

    if (!error && data) {
      const loadedMessages: Message[] = data.map((msg) => ({
        id: msg.id,
        role: msg.sender as 'user' | 'assistant',
        content: msg.content,
        timestamp: new Date(msg.created_at),
      }));
      setMessages(loadedMessages);
    }
  };

  const saveMessageToDb = async (searchId: string, content: string, sender: 'user' | 'assistant', messageType: 'search' | 'chat' = 'chat') => {
    await supabase
      .from('messages')
      .insert({
        search_id: searchId,
        content,
        sender,
        message_type: messageType,
      });
  };

  const saveSearchToHistory = async (searchData: SearchData) => {
    const { data, error } = await supabase
      .from('search_history')
      .insert({
        search_number: nextSearchNumber,
        from_location: searchData.from,
        to_location: searchData.to,
        depart_date: searchData.departDate,
        travelers: searchData.travelers,
        cabin_class: searchData.cabinClass,
      })
      .select()
      .single();

    if (!error && data) {
      setSearchHistory((prev) => [data, ...prev]);
      setSelectedSearchNumber(data.search_number);
      setNextSearchNumber((prev) => prev + 1);
      return data.id;
    }
    return null;
  };

  /** Chat is keyed off search_history rows; create one when the user messages before any flight search. */
  const ensureSearchForChat = async (): Promise<string | null> => {
    if (currentSearchIdRef.current) return currentSearchIdRef.current;

    if (!ensureChatSessionPromiseRef.current) {
      ensureChatSessionPromiseRef.current = (async () => {
        const { data, error } = await supabase
          .from('search_history')
          .insert({
            search_number: nextSearchNumber,
            from_location: 'Chat',
            to_location: 'Assistant',
            depart_date: new Date().toISOString().slice(0, 10),
            travelers: 1,
            cabin_class: 'Economy',
          })
          .select()
          .single();

        if (error || !data) {
          console.error('ensureSearchForChat', error);
          return null;
        }

        currentSearchIdRef.current = data.id;
        setSearchHistory((prev) => [data, ...prev]);
        setSelectedSearchNumber(data.search_number);
        setNextSearchNumber((n) => n + 1);
        setCurrentSearchId(data.id);
        return data.id;
      })().finally(() => {
        ensureChatSessionPromiseRef.current = null;
      });
    }

    return ensureChatSessionPromiseRef.current;
  };

  const handleMessageSend = async (content: string) => {
    const searchId = await ensureSearchForChat();
    if (!searchId) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setChatVisible(true);
    setIsSearchCollapsed(true);

    await saveMessageToDb(searchId, content, 'user', 'chat');

    setTimeout(async () => {
      const aiResponse = `I understand you're looking for "${content}". Let me search for the best options for you. This is a demo response - in production, this would connect to a real flight search API to provide actual results with prices, airlines, and booking options.`;
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
      await saveMessageToDb(searchId, aiResponse, 'assistant', 'chat');
    }, 1000);
  };

  const handleSearch = async (searchData: SearchData) => {
    setCurrentSearchData(searchData);
    setShowResults(true);
    setIsSearchCollapsed(true);

    const searchId = await saveSearchToHistory(searchData);

    if (searchId) {
      setCurrentSearchId(searchId);

      const searchMessageContent = `Searching for flights from ${searchData.from} to ${searchData.to} on ${searchData.departDate} for ${searchData.travelers} ${searchData.travelers === 1 ? 'traveller' : 'travellers'} in ${searchData.cabinClass}`;

      const searchMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: searchMessageContent,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, searchMessage]);

      await saveMessageToDb(searchId, searchMessageContent, 'assistant', 'search');

      setChatVisible(true);
    }
  };

  const handleSelectSearch = async (search: SearchHistoryItem) => {
    const searchData: SearchData = {
      from: search.from_location,
      to: search.to_location,
      departDate: search.depart_date,
      travelers: search.travelers,
      cabinClass: search.cabin_class,
    };
    setCurrentSearchData(searchData);
    setSelectedSearchNumber(search.search_number);
    setCurrentSearchId(search.id);
    setShowResults(true);
    setIsSearchCollapsed(true);

    await loadMessagesForSearch(search.id);

    setChatVisible(true);
  };

  const handleEditSearch = () => {
    setShowResults(false);
    setIsSearchCollapsed(false);
  };

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-blue-50 via-cyan-50 to-teal-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <Header
        onOpenDrawer={() => setIsDrawerOpen(true)}
        isLoggedIn={isLoggedIn}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onOpenProfile={() => setShowProfile(true)}
      />

      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      <AppDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />

      {showProfile ? (
        <ProfilePage onClose={() => setShowProfile(false)} />
      ) : (
        <>
          {searchHistory.length > 0 && (
            <SearchHistory
              searches={searchHistory}
              currentSearchNumber={selectedSearchNumber}
              onSelectSearch={handleSelectSearch}
            />
          )}

          <div className="flex-1 flex flex-col overflow-hidden">
            {!showResults ? (
              <>
                <div className="flex-1 overflow-y-auto">
                  <div className="pt-6 px-4">
                    <FlightSearchCard
                      isCollapsed={isSearchCollapsed}
                      onToggle={() => setIsSearchCollapsed(!isSearchCollapsed)}
                      onSearch={handleSearch}
                    />
                  </div>

                  <ChatMessages
                    onMessageSend={handleMessageSend}
                    messages={messages}
                  />
                </div>

                <ChatInput
                  onMessageSend={handleMessageSend}
                  inputValue={inputValue}
                  setInputValue={setInputValue}
                />
              </>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto pr-0 sm:pr-16">
                  {currentSearchData && (
                    <SearchResults
                      searchData={currentSearchData}
                      chatVisible={true}
                      onEditSearch={handleEditSearch}
                      onSearch={handleSearch}
                    />
                  )}

                  <div className="bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 shadow-lg">
                    <div className="max-w-7xl mx-auto">
                      <ChatMessages
                        onMessageSend={handleMessageSend}
                        messages={messages}
                      />
                    </div>
                  </div>
                </div>

                <div className="sticky bottom-0 bg-white dark:bg-slate-800 border-t border-gray-200 dark:border-slate-700 shadow-lg z-[10000]">
                  <div className="max-w-7xl mx-auto pr-0 sm:pr-16">
                    <ChatInput
                      onMessageSend={handleMessageSend}
                      inputValue={inputValue}
                      setInputValue={setInputValue}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default App;
