"use client";
import { useState, useEffect } from "react"; 
import Link from "next/link";
import { supabase } from "../../utils/supabase"; 

export default function EmployeeClient({ initialProducts }) {
  const [products, setProducts] = useState(initialProducts);
  const [cart, setCart] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [storeName, setStoreName] = useState("");

  useEffect(() => {
    const channel = supabase
      .channel('inventory-updates')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'inventory' },
        (payload) => {
          setProducts((currentProducts) => 
            currentProducts.map((p) => 
              p.id === payload.new.id ? payload.new : p
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const addToCart = (product) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.id === product.id);
      if (existingItem) {
        return prevCart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prevCart, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const submitOrder = async () => {
    setIsSubmitting(true);
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    const { error: orderError } = await supabase
      .from('orders')
      .insert([
        {
          employee_name: storeName,
          total_amount: total,
          items: cart,
          status: "Pending"
        }
      ]);

    if (orderError) {
      alert("Error saving order: " + orderError.message);
      setIsSubmitting(false);
      return; 
    } 
    
    const stockUpdates = cart.map((cartItem) => {
      const liveProduct = products.find(p => p.id === cartItem.id);
      const newStockLevel = liveProduct.stock_count - cartItem.quantity;

      return supabase
        .from('inventory')
        .update({ stock_count: newStockLevel })
        .eq('id', cartItem.id);
    });

    await Promise.all(stockUpdates);

    setIsSubmitting(false);
    alert(`Success! Order for ${storeName} sent and stock automatically updated.`);
    setCart([]); 
    setStoreName(""); 
  };

  // NEW: Search by Product Name OR Company Name
  const filteredProducts = products.filter((product) => {
    const searchLower = searchTerm.toLowerCase();
    const matchName = product.name.toLowerCase().includes(searchLower);
    const matchCompany = product.company && product.company.toLowerCase().includes(searchLower);
    return matchName || matchCompany;
  });

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans text-gray-800">
      <div className="max-w-5xl mx-auto">
        <div className="flex justify-between items-center bg-blue-600 text-white p-4 rounded-xl shadow-md mb-6">
          <h1 className="text-xl font-bold">Employee Order Portal</h1>
          <Link href="/" className="bg-white text-blue-600 px-4 py-2 rounded font-semibold hover:bg-gray-100 transition">
            Back Home
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="md:col-span-2 flex flex-col gap-4">
            
            <div className="bg-white p-5 rounded-lg shadow border-l-4 border-blue-500">
              <label className="block text-gray-700 font-bold mb-2">Store Name / Employee Name <span className="text-red-500">*</span></label>
              <input 
                type="text" 
                placeholder="e.g., Downtown Shop or Rahul..." 
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 transition font-semibold text-gray-900"
              />
            </div>

            <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
              <input 
                type="text" 
                placeholder="🔍 Search for products or companies (e.g., Rice, Tata)..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full p-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>

            <div className="space-y-4">
              <h2 className="text-xl font-bold text-gray-700">Available Stock</h2>
              
              {filteredProducts.length === 0 ? (
                <p className="text-gray-500 italic p-4 bg-white rounded shadow text-center">No products found matching "{searchTerm}"</p>
              ) : (
                filteredProducts.map((product) => (
                  <div key={product.id} className="bg-white p-4 rounded-lg shadow border border-gray-200 flex justify-between items-center hover:shadow-md transition">
                    <div>
                      <h3 className="font-bold text-lg text-gray-900">{product.name}</h3>
                      {/* NEW: Display Company Name */}
                      {product.company && (
                        <p className="text-sm text-blue-600 font-semibold">{product.company}</p>
                      )}
                      <div className="flex items-center gap-3 mt-1">
                        <p className="text-green-600 font-semibold">₹{product.price}</p>
                        <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">Stock: {product.stock_count}</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => addToCart(product)}
                      disabled={product.stock_count <= 0}
                      className={`px-4 py-2 rounded font-bold transition text-white ${product.stock_count <= 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                      {product.stock_count <= 0 ? 'Out of Stock' : '+ Add'}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow border border-gray-200 h-fit sticky top-6">
            <h2 className="text-xl font-bold text-gray-700 mb-4">Current Order</h2>
            
            {!storeName && (
               <div className="mb-4 text-sm text-amber-700 bg-amber-50 p-3 rounded border border-amber-200">
                 ⚠️ Please enter a Store Name to send this order.
               </div>
            )}

            {cart.length === 0 ? (
              <p className="text-gray-500 italic">No items added yet.</p>
            ) : (
              <ul className="space-y-3 mb-6 max-h-[40vh] overflow-y-auto pr-2">
                {cart.map((item, index) => (
                  <li key={index} className="flex justify-between items-center text-sm border-b pb-2">
                    <div className="flex-1">
                      <span className="text-gray-700 font-bold block">
                        {item.name} 
                        <span className="ml-2 font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded">x{item.quantity}</span>
                      </span>
                      {/* NEW: Show Company in Cart too */}
                      {item.company && <span className="text-xs text-gray-500 block">{item.company}</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-gray-900 whitespace-nowrap">₹{item.price * item.quantity}</span>
                      <button 
                        onClick={() => removeFromCart(item.id)}
                        className="text-xs text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1 rounded transition font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            
            <div className="border-t pt-4 mt-4">
              <div className="flex justify-between font-bold text-lg mb-4 text-gray-900">
                <span>Total:</span>
                <span>₹{cart.reduce((total, item) => total + (item.price * item.quantity), 0)}</span>
              </div>
              
              <button 
                onClick={submitOrder}
                disabled={cart.length === 0 || isSubmitting || !storeName.trim()}
                className={`w-full py-3 rounded font-bold text-white transition ${(cart.length === 0 || isSubmitting || !storeName.trim()) ? 'bg-gray-400 cursor-not-allowed' : 'bg-green-600 hover:bg-green-700 shadow-md'}`}
              >
                {isSubmitting ? "Sending..." : "Send Order to Admin"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}