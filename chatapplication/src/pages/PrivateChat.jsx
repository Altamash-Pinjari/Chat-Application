import React, { useState, useEffect, useRef } from 'react';

const PrivateChat = ({
    currentUser,
    recipientUser,
    userColor,
    stompClient,
    onClose,
    registerPrivateMessageHandler,
    unregisterPrivateMessageHandler
}) => {
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const messagesEndRef = useRef(null);
    const messageIdsRef = useRef(new Set());

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const createMessageId = (msg) => {
        return `${msg.sender}-${msg.recipient}-${msg.content}-${msg.timestamp}`;
    };

    const handleIncomingPrivateMessage = (privateMessage) => {
        const messageId = privateMessage.id || createMessageId(privateMessage);
        const isOwnMessage = privateMessage.sender === currentUser;

        const isRelevantMessage =
            (privateMessage.sender === currentUser && privateMessage.recipient === recipientUser) ||
            (privateMessage.sender === recipientUser && privateMessage.recipient === currentUser);

        if (isRelevantMessage && !isOwnMessage) {
            if (!messageIdsRef.current.has(messageId)) {
                const newMessage = {
                    ...privateMessage,
                    id: messageId
                };

                messageIdsRef.current.add(messageId);
                setMessages(prev => [...prev, newMessage]);
            }
        }
    };

    useEffect(() => {
        let isMounted = true;

        const loadMessageHistory = async () => {
            try {
                const response = await fetch(
                    `http://localhost:8080/api/messages/private?user1=${currentUser}&user2=${recipientUser}`
                );
                if (response.ok && isMounted) {
                    const history = await response.json();
                    const processedHistory = history.map(msg => {
                        const messageId = msg.id || createMessageId(msg);
                        return {
                            ...msg,
                            id: messageId
                        };
                    });

                    messageIdsRef.current.clear();
                    processedHistory.forEach(msg => {
                        messageIdsRef.current.add(msg.id);
                    });

                    setMessages(processedHistory);
                }
            } catch (error) {
                console.error('Error loading message history:', error);
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadMessageHistory();
        registerPrivateMessageHandler(recipientUser, handleIncomingPrivateMessage);

        return () => {
            isMounted = false;
            unregisterPrivateMessageHandler(recipientUser);
        };
    }, [currentUser, recipientUser, registerPrivateMessageHandler, unregisterPrivateMessageHandler]);

    const sendPrivateMessage = (e) => {
        e.preventDefault();

        if (message.trim() && stompClient.current && stompClient.current.connected) {
            const timestamp = new Date();
            const privateMessage = {
                sender: currentUser,
                recipient: recipientUser,
                content: message.trim(),
                type: 'PRIVATE_MESSAGE',
                color: userColor,
                timestamp: timestamp
            };

            const messageId = createMessageId(privateMessage);
            const messageWithId = {
                ...privateMessage,
                id: messageId
            };

            if (!messageIdsRef.current.has(messageId)) {
                messageIdsRef.current.add(messageId);
                setMessages(prev => [...prev, messageWithId]);
            }

            try {
                if (stompClient.current.connected) {
                    stompClient.current.send("/app/chat.sendPrivateMessage", {}, JSON.stringify(privateMessage));
                    setMessage('');
                } else {
                    setMessages(prev => prev.filter(msg => msg.id !== messageId));
                    messageIdsRef.current.delete(messageId);
                }
            } catch (error) {
                console.error('Error sending message:', error);
                setMessages(prev => prev.filter(msg => msg.id !== messageId));
                messageIdsRef.current.delete(messageId);
            }
        }
    };

    const formatTime = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString('en-US', {
            timeZone: 'Asia/Kolkata',
            hour12: false,
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (isLoading) {
        return (
            <div className="fixed bottom-4 right-4 w-96 h-96 bg-white rounded-lg shadow-xl flex flex-col z-50">
                <div className="flex justify-between items-center p-4 bg-gray-100 border-b border-gray-200 rounded-t-lg">
                    <h3 className="text-lg font-bold">💬 {recipientUser}</h3>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-800 transition-colors duration-200">✕</button>
                </div>
                <div className="flex-1 flex items-center justify-center p-4 text-gray-500">
                    Loading messages...
                </div>
            </div>
        );
    }

    return (
        <div className="fixed bottom-4 right-4 w-96 h-96 bg-white rounded-lg shadow-xl flex flex-col z-50">
            <div className="flex justify-between items-center p-4 bg-gray-100 border-b border-gray-200 rounded-t-lg">
                <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 flex items-center justify-center rounded-full bg-blue-500 text-white font-bold text-sm">
                        {recipientUser.charAt(0).toUpperCase()}
                    </div>
                    <h3 className="text-lg font-bold">💬 {recipientUser}</h3>
                </div>
                <button onClick={onClose} className="text-gray-500 hover:text-gray-800 transition-colors duration-200">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center p-4 text-gray-500 text-center">
                        <p>No messages yet. Start the conversation!</p>
                    </div>
                ) : (
                    messages.map((msg) => (
                        <div key={msg.id} className={`flex ${msg.sender === currentUser ? 'justify-end' : 'justify-start'}`}>
                            <div className={`p-3 rounded-lg max-w-[85%] break-words shadow-sm ${msg.sender === currentUser ? 'bg-blue-600 text-white rounded-br-none' : 'bg-gray-200 text-gray-800 rounded-bl-none'}`}>
                                <div className="flex items-baseline space-x-2">
                                    <span
                                        className="font-semibold"
                                        style={{ color: msg.sender === currentUser ? '#fff' : msg.color || '#6B73FF' }}
                                    >
                                        {msg.sender === currentUser ? 'You' : msg.sender}
                                    </span>
                                    <span className="text-xs text-gray-400">
                                        {formatTime(msg.timestamp)}
                                    </span>
                                </div>
                                <div className="mt-1">
                                    {msg.content}
                                </div>
                            </div>
                        </div>
                    ))
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="p-4 border-t border-gray-200 bg-white">
                <form onSubmit={sendPrivateMessage} className="flex items-center space-x-2">
                    <input
                        type="text"
                        placeholder={`Message ${recipientUser}...`}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                        maxLength={500}
                    />
                    <button
                        type="submit"
                        disabled={!message.trim()}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-full transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        📤
                    </button>
                </form>
            </div>
        </div>
    );
};

export default PrivateChat;
