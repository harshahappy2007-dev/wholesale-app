import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center font-sans text-gray-800 p-6">
      <div className="bg-white p-8 rounded-xl shadow-md text-center max-w-lg w-full border border-gray-200">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Sri Lakshmi Venkateswara Agencies</h1>
        <p className="text-gray-500 mb-8">Wholesale Ordering System</p>
        
        <div className="flex flex-col gap-4">
          <Link 
            href="/employee" 
            className="bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition shadow-sm"
          >
            Go to Employee App (Place Orders)
          </Link>
          
          <Link 
            href="/admin" 
            className="bg-gray-800 text-white py-3 px-6 rounded-lg font-semibold hover:bg-gray-900 transition shadow-sm"
          >
            Go to Admin Dashboard (View & Bill Orders)
          </Link>
        </div>
      </div>
    </div>
  );
}