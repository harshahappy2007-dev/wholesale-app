"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../utils/supabase";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // NEW: State for Confirm Password
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [isLogin, setIsLogin] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleAuth = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg("");

    if (isLogin) {
      // 1. SIGN IN
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        alert("Login successful! Welcome Admin.");
        router.push("/admin"); 
      }
    } else {
      // 2. SIGN UP (Create a new Admin account)
      
      // NEW: Check if passwords match before sending to Supabase!
      if (password !== confirmPassword) {
        setErrorMsg("Passwords do not match. Please try again.");
        setIsLoading(false);
        return; // Stop the function here!
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        setErrorMsg(error.message);
      } else {
        alert("Account created! You can now log in.");
        setIsLogin(true); 
        setPassword(""); // Clear passwords for safety
        setConfirmPassword("");
      }
    }
    setIsLoading(false);
  };

  // Helper function to safely switch between Login and Sign Up
  const toggleMode = () => {
    setIsLogin(!isLogin);
    setErrorMsg("");
    setConfirmPassword(""); // Clear the confirm box if they switch views
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6 font-sans">
      <div className="bg-white max-w-md w-full p-8 rounded-xl shadow-lg border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-800 mb-2 text-center">
          {isLogin ? "Admin Login" : "Create Admin Account"}
        </h1>
        <p className="text-center text-gray-500 mb-6 text-sm">
          Secure access for Sri Lakshmi Venkateswara Agencies
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded text-sm font-semibold text-center">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none transition"
              placeholder="admin@example.com"
            />
          </div>
          
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none transition"
              placeholder="••••••••"
            />
          </div>

          {/* NEW: Confirm Password only shows up if they are signing up */}
          {!isLogin && (
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 outline-none transition"
                placeholder="••••••••"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full py-3 rounded font-bold text-white transition mt-4 ${isLoading ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-md'}`}
          >
            {isLoading ? "Processing..." : (isLogin ? "Sign In to Dashboard" : "Create Account")}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={toggleMode}
            type="button"
            className="text-sm text-blue-600 hover:underline font-semibold"
          >
            {isLogin ? "Need to create an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
}