"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation"; 
import { supabase } from "../../utils/supabase";

export default function InventoryManager() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // State for the "Add New Product" form
  const [newName, setNewName] = useState("");
  const [newCompany, setNewCompany] = useState(""); // NEW: Company state
  const [newPrice, setNewPrice] = useState("");
  const [newStock, setNewStock] = useState("");
  
  const router = useRouter(); 

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
      }
    };
    checkAuth();
  }, [router]);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('inventory')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error("Error fetching inventory:", error);
    } else {
      setProducts(data);
    }
    setIsLoading(false);
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!newName || !newCompany || !newPrice || !newStock) return alert("Please fill all fields!");

    const { error } = await supabase
      .from('inventory')
      .insert([
        { 
          name: newName, 
          company: newCompany, // NEW: Save company to database
          price: Number(newPrice), 
          stock_count: Number(newStock) 
        }
      ]);

    if (error) {
      alert("Error adding product: " + error.message);
    } else {
      alert(`${newName} added successfully!`);
      setNewName("");
      setNewCompany("");
      setNewPrice("");
      setNewStock("");
      fetchInventory(); 
    }
  };

  const handleUpdateProduct = async (id, updatedStock, updatedPrice) => {
    const { error } = await supabase
      .from('inventory')
      .update({ stock_count: Number(updatedStock), price: Number(updatedPrice) })
      .eq('id', id);

    if (error) {
      alert("Error updating product: " + error.message);
    } else {
      alert("Product updated successfully!");
      fetchInventory();
    }
  };

  const handleLocalChange = (id, field, value) => {
    setProducts(products.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans text-gray-800">
      <div className="max-w-5xl mx-auto">
        
        <div className="flex justify-between items-center bg-purple-700 text-white p-4 rounded-xl shadow-md mb-6">
          <h1 className="text-xl font-bold">Admin Inventory Manager</h1>
          <div className="flex gap-3">
            <Link href="/admin" className="bg-white text-purple-700 px-4 py-2 rounded font-semibold hover:bg-gray-100 transition shadow-sm">
              View Orders
            </Link>
            <button onClick={handleLogout} className="bg-red-600 text-white px-4 py-2 rounded font-semibold hover:bg-red-700 transition shadow-sm border border-red-500">
              Logout
            </button>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow border border-gray-200 mb-8 border-l-4 border-l-purple-500">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Add New Product</h2>
          <form onSubmit={handleAddProduct} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-1">Product Name</label>
              <input 
                type="text" 
                placeholder="e.g., Basmati Rice" 
                value={newName} 
                onChange={(e) => setNewName(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
            {/* NEW: Company Input Box */}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Company/Brand</label>
              <input 
                type="text" 
                placeholder="e.g., Kohinoor" 
                value={newCompany} 
                onChange={(e) => setNewCompany(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Price (₹)</label>
              <input 
                type="number" 
                placeholder="0" 
                value={newPrice} 
                onChange={(e) => setNewPrice(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Initial Stock</label>
              <input 
                type="number" 
                placeholder="0" 
                value={newStock} 
                onChange={(e) => setNewStock(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 outline-none"
              />
            </div>
            <button type="submit" className="md:col-span-5 mt-2 bg-green-600 text-white font-bold py-2 rounded hover:bg-green-700 transition shadow-sm">
              + Add to Database
            </button>
          </form>
        </div>

        <h2 className="text-xl font-bold text-gray-800 mb-4">Manage Current Stock</h2>
        {isLoading ? (
          <p className="text-center p-8 bg-white rounded shadow text-purple-600 font-bold animate-pulse">Loading database...</p>
        ) : (
          <div className="space-y-4">
            {products.map((product) => (
              <div key={product.id} className="bg-white p-4 rounded-lg shadow border border-gray-200 flex flex-col md:flex-row justify-between md:items-center gap-4 hover:shadow-md transition">
                <div className="flex-1">
                  <h3 className="font-bold text-lg text-gray-900">{product.name}</h3>
                  {/* NEW: Display Company Name */}
                  <p className="text-sm font-semibold text-purple-600 bg-purple-50 inline-block px-2 py-0.5 rounded border border-purple-100 mt-1">
                    {product.company || "No Company"}
                  </p>
                </div>
                
                <div className="flex items-center gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Price (₹)</label>
                    <input 
                      type="number" 
                      value={product.price}
                      onChange={(e) => handleLocalChange(product.id, 'price', e.target.value)}
                      className="w-24 p-2 border border-gray-300 rounded text-center focus:ring-2 focus:ring-purple-500 outline-none font-semibold text-green-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1">Stock</label>
                    <input 
                      type="number" 
                      value={product.stock_count}
                      onChange={(e) => handleLocalChange(product.id, 'stock_count', e.target.value)}
                      className="w-24 p-2 border border-gray-300 rounded text-center focus:ring-2 focus:ring-purple-500 outline-none font-semibold"
                    />
                  </div>
                  <div className="pt-5">
                    <button 
                      onClick={() => handleUpdateProduct(product.id, product.stock_count, product.price)}
                      className="bg-purple-100 text-purple-700 hover:bg-purple-600 hover:text-white px-4 py-2 rounded font-bold transition border border-purple-200"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}