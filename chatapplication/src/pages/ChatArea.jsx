import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import SockJS from 'sockjs-client';
import { Stomp } from '@stomp/stompjs';
import { authService } from '../services/authService';
import PrivateChat from './PrivateChat';
import { SmilePlus } from 'lucide-react';

const ChatArea = () => {
    const navigate = useNavigate();
    const currentUser = authService.getCurrentUser();

    useEffect(() => {
        if (!currentUser) {
            navigate('/login');
            return;
        }
    }, [currentUser, navigate]);

    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState('');
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const [isTyping, setIsTyping] = useState('');
    const [privateChats, setPrivateChats] = useState(new Map());
    const [unreadMessages, setUnreadMessages] = useState(new Map());

    const privateMessageHandlers = useRef(new Map());
    const stompClient = useRef(null);
    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    const emojis = ['😀', '😂', '😍', '🤔', '👍', '❤️', '🎉', '🔥', '😎', '⭐', '✨', '💯'];

    if (!currentUser) {
        return null;
    }

    const { username, color: userColor } = currentUser;

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const registerPrivateMessageHandler = useCallback((otherUser, handler) => {
        privateMessageHandlers.current.set(otherUser, handler);
    }, []);

    const unregisterPrivateMessageHandler = useCallback((otherUser) => {
        privateMessageHandlers.current.delete(otherUser);
    }, []);

    useEffect(() => {
        let reconnectInterval;
        const connectAndFetch = async () => {
            if (!username) return;

            setOnlineUsers(prev => {
                const newSet = new Set(prev);
                newSet.add(username);
                return newSet;
            });

            const socket = new SockJS('http://localhost:8080/ws');
            stompClient.current = Stomp.over(socket);

            stompClient.current.connect({
                'client-id': username,
                'session-id': Date.now().toString(),
                'username': username
            }, (frame) => {
                clearInterval(reconnectInterval);

                const publicSub = stompClient.current.subscribe('/topic/public', (msg) => {
                    const chatMessage = JSON.parse(msg.body);

                    setOnlineUsers(prev => {
                        const newUsers = new Set(prev);
                        if (chatMessage.type === 'JOIN') {
                            newUsers.add(chatMessage.sender);
                        } else if (chatMessage.type === 'LEAVE') {
                            newUsers.delete(chatMessage.sender);
                        }
                        return newUsers;
                    });

                    if (chatMessage.type === 'TYPING') {
                        setIsTyping(chatMessage.sender);
                        clearTimeout(typingTimeoutRef.current);
                        typingTimeoutRef.current = setTimeout(() => {
                            setIsTyping('');
                        }, 2000);
                        return;
                    }

                    setMessages(prev => [...prev, {
                        ...chatMessage,
                        timestamp: chatMessage.timestamp || new Date(),
                        id: chatMessage.id || (Date.now() + Math.random())
                    }]);
                });

                const privateSub = stompClient.current.subscribe(`/user/${username}/queue/private`, (msg) => {
                    const privateMessage = JSON.parse(msg.body);
                    const otherUser = privateMessage.sender === username ? privateMessage.recipient : privateMessage.sender;
                    const handler = privateMessageHandlers.current.get(otherUser);

                    if (handler) {
                        try {
                            handler(privateMessage);
                        } catch (error) {
                            console.error('Error calling handler:', error);
                        }
                    } else if (privateMessage.recipient === username) {
                        setUnreadMessages(prev => {
                            const newUnread = new Map(prev);
                            const currentCount = newUnread.get(otherUser) || 0;
                            newUnread.set(otherUser, currentCount + 1);
                            return newUnread;
                        });
                    }
                });

                stompClient.current.send("/app/chat.addUser", {}, JSON.stringify({
                    sender: username,
                    type: 'JOIN',
                    color: userColor
                }));

                authService.getOnlineUsers()
                    .then(data => {
                        const fetchedUsers = Object.keys(data);
                        setOnlineUsers(prev => {
                            const mergedSet = new Set(prev);
                            fetchedUsers.forEach(user => mergedSet.add(user));
                            mergedSet.add(username);
                            return mergedSet;
                        });
                    })
                    .catch(error => {
                        console.error('Error fetching initial online users:', error);
                    });

            }, (error) => {
                console.error('STOMP connection error:', error);
                if (!reconnectInterval) {
                    reconnectInterval = setInterval(() => {
                        connectAndFetch();
                    }, 5000);
                }
            });
        };

        connectAndFetch();

        return () => {
            if (stompClient.current && stompClient.current.connected) {
                stompClient.current.disconnect();
            }
            clearTimeout(typingTimeoutRef.current);
            clearInterval(reconnectInterval);
        };
    }, [username, userColor, registerPrivateMessageHandler, unregisterPrivateMessageHandler]);

    const openPrivateChat = (otherUser) => {
        if (otherUser === username) return;

        setPrivateChats(prev => {
            const newChats = new Map(prev);
            newChats.set(otherUser, true);
            return newChats;
        });

        setUnreadMessages(prev => {
            const newUnread = new Map(prev);
            newUnread.delete(otherUser);
            return newUnread;
        });
    };

    const closePrivateChat = (otherUser) => {
        setPrivateChats(prev => {
            const newChats = new Map(prev);
            newChats.delete(otherUser);
            return newChats;
        });
        unregisterPrivateMessageHandler(otherUser);
    };

    const sendMessage = (e) => {
        e.preventDefault();
        if (message.trim() && stompClient.current && stompClient.current.connected) {
            const chatMessage = {
                sender: username,
                content: message,
                type: 'CHAT',
                color: userColor
            };

            stompClient.current.send("/app/chat.sendMessage", {}, JSON.stringify(chatMessage));
            setMessage('');
            setShowEmojiPicker(false);
        }
    };

    const handleTyping = (e) => {
        setMessage(e.target.value);

        if (stompClient.current && stompClient.current.connected && e.target.value.trim()) {
            stompClient.current.send("/app/chat.sendMessage", {}, JSON.stringify({
                sender: username,
                type: 'TYPING'
            }));
        }
    };

    const addEmoji = (emoji) => {
        setMessage(prev => prev + emoji);
        setShowEmojiPicker(false);
    };

    const formatTime = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString('en-US', {
            timeZone: 'Asia/Kolkata',
            hour12: false,
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const handleDisconnect = async () => {
        try {
            await authService.logout();
            navigate('/login');
        } catch (error) {
            console.error('Logout error:', error);
            navigate('/login');
        }
    };

    return (
        <div className="flex max-h-[700px] min-h-[700px] bg-gray-100 p-4 space-x-4">
            <div className="w-64 bg-gray-800 text-white flex flex-col rounded-xl shadow-lg">
                <div className="p-4 border-b border-gray-700">
                    <h3 className="text-xl font-semibold">Users</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-2">
                    {Array.from(onlineUsers).map(user => (
                        <div
                            key={user}
                            className={`flex items-center p-2 my-1 rounded-md cursor-pointer transition-colors ${user === username ? 'bg-blue-600 hover:bg-blue-600' : 'hover:bg-gray-700'}`}
                            onClick={() => openPrivateChat(user)}
                        >
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold mr-2 flex-shrink-0" style={{ backgroundColor: user === username ? userColor : '#007bff' }}>
                                {user.charAt(0).toUpperCase()}
                            </div>
                            <span className="truncate">{user}</span>
                            {user === username && <span className="ml-auto text-xs bg-gray-500 text-white px-2 py-0.5 rounded-full">(You)</span>}
                            {unreadMessages.has(user) && (
                                <span className="ml-auto bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">{unreadMessages.get(user)}</span>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex-1 flex flex-col bg-white rounded-xl shadow-lg">
                <div className="p-4 border-b border-gray-200 flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800">Chat Area</h2>
                        <p className="text-sm text-gray-500">Welcome, {username}!</p>
                    </div>
                    
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {messages.map((msg) => (
                        <div key={msg.id} className="w-full flex">
                            {msg.type === 'JOIN' && (
                                <div className="w-full text-center text-sm text-gray-500 italic">
                                    {msg.sender} joined the chat
                                </div>
                            )}
                            {msg.type === 'LEAVE' && (
                                <div className="w-full text-center text-sm text-gray-500 italic">
                                    {msg.sender} left the chat
                                </div>
                            )}
                            {msg.type === 'CHAT' && (
                                <div className={`flex flex-col max-w-lg ${msg.sender === username ? 'ml-auto items-end' : ''}`}>
                                    <div className={`flex items-center space-x-2 ${msg.sender === username ? 'flex-row-reverse space-x-reverse' : ''}`}>
                                        <span className="font-semibold text-sm" style={{ color: msg.color || '#007bff' }}>
                                            {msg.sender}
                                        </span>
                                        <span className="text-xs text-gray-400">{formatTime(msg.timestamp)}</span>
                                    </div>
                                    <div className={`mt-1 p-2 rounded-lg break-words shadow ${msg.sender === username ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-800'}`}>
                                        {msg.content}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}

                    {isTyping && isTyping !== username && (
                        <div className="text-gray-500 text-sm italic animate-pulse">
                            {isTyping} is typing...
                        </div>
                    )}

                    <div ref={messagesEndRef} />
                </div>

                <div className="p-4 border-t border-gray-200">
                    {showEmojiPicker && (
                        <div className="flex flex-wrap gap-2 p-2 bg-gray-100 rounded-md mb-2">
                            {emojis.map(emoji => (
                                <button key={emoji} onClick={() => addEmoji(emoji)} className="text-2xl p-1 hover:bg-gray-200 rounded-md transition-colors">
                                    {emoji}
                                </button>
                            ))}
                        </div>
                    )}

                    <form onSubmit={sendMessage} className="flex items-center space-x-2">
                        <button
                            type="button"
                            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                            className="text-2xl p-2 rounded-full hover:bg-gray-200 transition-colors"
                        >
                            <SmilePlus />
                        </button>
                        <input
                            type="text"
                            placeholder="Type a message..."
                            value={message}
                            onChange={handleTyping}
                            className="flex-1 px-4 py-2 rounded-full border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            maxLength={500}
                        />
                        <button type="submit" disabled={!message.trim()} className="bg-blue-600 text-white py-2 px-6 rounded-full font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                            Send
                        </button>
                    </form>
                </div>
            </div>

            {Array.from(privateChats.keys()).map(otherUser => (
                <PrivateChat
                    key={otherUser}
                    currentUser={username}
                    recipientUser={otherUser}
                    userColor={userColor}
                    stompClient={stompClient}
                    onClose={() => closePrivateChat(otherUser)}
                    registerPrivateMessageHandler={registerPrivateMessageHandler}
                    unregisterPrivateMessageHandler={unregisterPrivateMessageHandler}
                />
            ))}
        </div>
    );
};

export default ChatArea;
