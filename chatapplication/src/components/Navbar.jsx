import {Link, useNavigate} from "react-router-dom";
import {authService} from "../services/authService.js";

const Navbar = () =>{

    const navigate = useNavigate();
    const isAuthenticated = authService.isAuthenticated();
    const currentUser = authService.getCurrentUser();

    const handleLogout = async () => {
        try{
            await authService.logout();
            navigate('/login');
        }
        catch (error) {
            console.error('Logout failed', error);
            localStorage.clear();
            navigate('/login');
        }
    }

    return (

        <nav className="bg-white shadow-md py-4">
            <div className="container mx-auto flex justify-between items-center px-4">
                <Link to="/" className="text-2xl font-bold text-gray-800 hover:text-blue-600 transition-colors duration-200">
                    Chat Application
                </Link>

                <div className="flex items-center space-x-4">
                    {isAuthenticated ? (
                        <>
                            <Link to="/chatarea" className="text-gray-600 hover:text-blue-600 transition-colors duration-200">
                                Chat Area
                            </Link>
                            <div className="flex items-center space-x-2">
                                <span className="text-gray-700">
                                    Welcome, <span className="font-semibold">{currentUser.username}</span>
                                </span>
                                <button className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-full transition-colors duration-200"
                                        onClick={handleLogout}>
                                    Logout
                                </button>
                            </div>
                        </>
                    ) : (
                        <>
                            <Link to='/login' className="text-gray-600 hover:text-blue-600 transition-colors duration-200">
                                Login
                            </Link>
                            <Link to='/signup' className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-full transition-colors duration-200">
                                Signup
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;