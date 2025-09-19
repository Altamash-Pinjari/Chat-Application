import React from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../services/authService';

const MainPage = () => {
    const isAuthenticated = authService.isAuthenticated();

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600 p-4">
            <div className="bg-white bg-opacity-90 backdrop-filter backdrop-blur-lg rounded-xl shadow-2xl p-8 max-w-4xl w-full text-center transform transition-all duration-300 scale-95 hover:scale-100">
                <div className="mb-8">
                    <div className="text-5xl mb-4 transform transition-transform duration-500 hover:rotate-12">💬</div>
                    <h1 className="text-4xl font-bold text-gray-800 mb-2">Welcome to Chat Application</h1>
                    <p className="text-gray-600 text-lg">Connect with people around the world in real-time</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                    <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 transform hover:scale-105">
                        <div className="text-4xl mb-2">🌐</div>
                        <h3 className="text-xl font-semibold text-gray-700 mb-1">Real-time Messaging</h3>
                        <p className="text-gray-500">Chat instantly with users online</p>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 transform hover:scale-105">
                        <div className="text-4xl mb-2">👥</div>
                        <h3 className="text-xl font-semibold text-gray-700 mb-1">Multiple Users</h3>
                        <p className="text-gray-500">See who's online and join the conversation</p>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300 transform hover:scale-105">
                        <div className="text-4xl mb-2">🔒</div>
                        <h3 className="text-xl font-semibold text-gray-700 mb-1">Private Chats</h3>
                        <p className="text-gray-500">Send private messages to specific users</p>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row justify-center items-center space-y-4 md:space-y-0 md:space-x-4">
                    {isAuthenticated ? (
                        <Link to="/chatarea" className="w-full md:w-auto bg-blue-600 text-white font-semibold py-3 px-8 rounded-full shadow-lg hover:bg-blue-700 transition-colors duration-200">
                            Go to Chat Area
                        </Link>
                    ) : (
                        <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-4 w-full md:w-auto">
                            <Link to="/login" className="w-full md:w-auto bg-blue-600 text-white font-semibold py-3 px-8 rounded-full shadow-lg hover:bg-blue-700 transition-colors duration-200">
                                Login
                            </Link>
                            <Link to="/signup" className="w-full md:w-auto bg-gray-200 text-gray-800 font-semibold py-3 px-8 rounded-full shadow-lg hover:bg-gray-300 transition-colors duration-200">
                                Sign Up
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MainPage;
