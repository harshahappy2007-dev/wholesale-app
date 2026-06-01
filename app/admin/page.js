"use client";

import { useState, useEffect } from "react";
import Link from "next/link"; 
import { useRouter } from "next/navigation"; // NEW: For teleporting users
import { supabase } from "../../utils/supabase"; 
import jsPDF from "jspdf"; 
import autoTable from "jspdf-autotable"; 

export default function AdminDashboard() {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter(); // NEW: To redirect users

  // 🔒 THE PADLOCK: Check if the user is actually logged in!
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        // If they aren't logged in, kick them out to the login page
        router.push("/login");
      }
    };
    checkAuth();
  }, [router]);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error("Error fetching orders:", error);
    } else {
      setOrders(data);
    }
    setIsLoading(false);
  };

  const markAsCompleted = async (orderId) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'Completed' })
      .eq('id', orderId);

    if (error) {
      alert("Error updating order: " + error.message);
    } else {
      alert("Order marked as completed!");
      fetchOrders(); 
    }
  };

  // NEW: Logout Function
  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  // --- THE PRO INVOICE MAGIC ---
  const generatePDF = (order) => {
    const doc = new jsPDF();
    
    // 1. HEADER (Centered)
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.text("SRI LAKSHMI VENKATESWARA AGENCIES", 105, 18, { align: "center" });

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("#9-3-34/3, Backside of Sri Venkateswara Swamy Temple,", 105, 24, { align: "center" });
    doc.text("Vethsa vari Agraharam, AMALAPURAM-533201.", 105, 29, { align: "center" });

    // GSTIN & Phone
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("GSTIN No. 37APLPB6766Q1Z1", 14, 38);
    doc.text("Prof. B V Raghavulu Ph. 94944 56567", 196, 38, { align: "right" });

    // Divider Line
    doc.setLineWidth(0.5);
    doc.line(14, 41, 196, 41);

    // 2. BILL TO & INVOICE DETAILS
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("Details of Receiver / Billed to:", 14, 48);
    doc.setFont("helvetica", "normal");
    doc.text(`Name    : ${order.employee_name || "Walk-in Customer"}`, 14, 54); 
    doc.text(`Address : Amalapuram`, 14, 59);

    doc.setFont("helvetica", "bold");
    doc.text("Invoice Details:", 130, 48);
    doc.setFont("helvetica", "normal");
    
    const shortId = order.id.substring(0, 5).toUpperCase();
    doc.text(`BILL No   : SLVA-${shortId}`, 130, 54);
    
    const orderDate = new Date(order.created_at).toLocaleDateString('en-GB', {
      day: '2-digit', month: 'short', year: '2-digit'
    }).replace(/ /g, '-');
    doc.text(`Bill Date : ${orderDate}`, 130, 59);

    // 3. TABLE DATA
    const items = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
    const tableData = items.map((item, index) => [
      index + 1, 
      item.name, 
      item.quantity || "1", 
      item.price.toFixed(2), 
      "0.00", 
      ((item.price * (item.quantity || 1)).toFixed(2))
    ]);

    // 4. DRAW THE TABLE
    autoTable(doc, {
      startY: 65,
      head: [['S.No', 'Product Name', 'Qty', 'Rate', 'Tax Amt', 'Net Amt']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [240, 240, 240], textColor: [0, 0, 0], fontStyle: 'bold' },
      styles: { fontSize: 9, cellPadding: 3 },
      columnStyles: {
        0: { halign: 'center', cellWidth: 12 },
        2: { halign: 'center' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' }
      }
    });

    const finalY = doc.lastAutoTable.finalY || 65;

    // 5. BANK DETAILS (Left Side)
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Bank A/C Details:", 14, finalY + 10);
    doc.setFont("helvetica", "normal");
    doc.text("Punjab National Bank", 14, finalY + 15);
    doc.text("A/C No: 14251131000589", 14, finalY + 20);
    doc.text("IFSC: PUNB0142510", 14, finalY + 25);

    // 6. TOTALS (Right Side)
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`Gross Amount :`, 130, finalY + 10);
    doc.text(`${order.total_amount.toFixed(2)}`, 196, finalY + 10, { align: 'right' });
    
    doc.text(`GST TAX :`, 130, finalY + 16);
    doc.text(`0.00`, 196, finalY + 16, { align: 'right' });
    
    doc.setFontSize(11);
    doc.text(`Net Amount :`, 130, finalY + 24);
    doc.text(`Rs. ${order.total_amount.toFixed(2)}`, 196, finalY + 24, { align: 'right' });

    // Divider Line
    doc.setLineWidth(0.2);
    doc.line(14, finalY + 32, 196, finalY + 32);

    // 7. TERMS & CONDITIONS
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.text("1. Goods once sold will not be taken back.", 14, finalY + 38);
    doc.text("2. Interest @18% p. a. will be charged if the payment is not done within stipulated time.", 14, finalY + 42);
    doc.text("3. Subject to ANDHRA PRADESH jurisdiction only.", 14, finalY + 46);

    // 8. SIGNATURE
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text("For SRI LAKSHMI VENKATESWARA AGENCIES", 196, finalY + 38, { align: "right" });
    doc.setFont("helvetica", "normal");
    doc.text("Authorized Signatory", 196, finalY + 55, { align: "right" });

    doc.save(`TAX_INVOICE_SLVA-${shortId}.pdf`);
  };
  // ------------------------------------

  const filteredOrders = orders.filter((order) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      order.id.toLowerCase().includes(searchLower) ||
      order.employee_name.toLowerCase().includes(searchLower) ||
      order.status.toLowerCase().includes(searchLower)
    );
  });

  return (
    <div className="min-h-screen bg-gray-50 p-6 font-sans text-gray-800">
      <div className="max-w-5xl mx-auto">
        
        {/* HEADER */}
        <div className="flex justify-between items-center bg-gray-800 text-white p-4 rounded-xl shadow-md mb-6">
          <h1 className="text-xl font-bold">Admin Dashboard - Sri Lakshmi Venkateswara Agencies</h1>
          <div className="flex gap-3">
            <Link href="/inventory" className="bg-blue-500 text-white border border-blue-400 px-4 py-2 rounded font-semibold hover:bg-blue-600 transition shadow-sm">
              Manage Inventory 📦
            </Link>
            {/* NEW LOGOUT BUTTON */}
            <button onClick={handleLogout} className="bg-red-600 text-white px-4 py-2 rounded font-semibold hover:bg-red-700 transition shadow-sm">
              Logout
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
          
          <div className="p-4 border-b border-gray-200 bg-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
            <h2 className="text-lg font-bold text-gray-700 w-full md:w-auto">Live Orders</h2>
            
            <div className="flex w-full md:w-auto gap-3">
              <input 
                type="text" 
                placeholder="Search ID, Name, or Status..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full md:w-64 p-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 transition shadow-sm"
              />
              <button onClick={fetchOrders} className="text-sm bg-blue-100 text-blue-700 px-4 py-2 rounded hover:bg-blue-200 transition font-semibold whitespace-nowrap shadow-sm">
                ↻ Refresh
              </button>
            </div>
          </div>
          
          <div className="p-4">
            {isLoading ? (
              <p className="text-center text-gray-500 py-8 font-semibold animate-pulse">Checking database for new orders...</p>
            ) : filteredOrders.length === 0 ? (
              <p className="text-center text-gray-500 py-8 italic bg-gray-50 rounded border border-dashed border-gray-300">
                {searchTerm === "" ? "No orders have been placed yet." : `No orders found matching "${searchTerm}"`}
              </p>
            ) : (
              filteredOrders.map((order) => (
                <div key={order.id} className="border border-gray-200 rounded-lg p-4 mb-4 shadow-sm hover:shadow transition">
                  <div className="flex justify-between items-center border-b pb-2 mb-3">
                    <div>
                      <span className="font-bold text-sm text-gray-400">ID: {order.id.substring(0, 8)}</span>
                      <span className="text-gray-700 ml-3 font-bold">Placed by {order.employee_name}</span>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${order.status === 'Pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                      {order.status}
                    </span>
                  </div>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <p className="font-semibold text-gray-600 mb-2">Order Items:</p>
                      <ul className="text-sm space-y-1 text-gray-700">
                        {(typeof order.items === 'string' ? JSON.parse(order.items) : order.items).map((item, idx) => (
                           <li key={idx}>• {item.name} (x{item.quantity || 1}) - ₹{item.price * (item.quantity || 1)}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex flex-col justify-between items-end">
                      <div className="text-xl font-bold text-gray-900 mb-4">
                        Total: ₹{order.total_amount}
                      </div>
                      <div className="flex gap-2">
                        <button 
                          className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition shadow-sm font-bold flex items-center gap-2"
                          onClick={() => generatePDF(order)}
                        >
                          ↓ Download PDF Bill
                        </button>
                        
                        {order.status === "Pending" && (
                          <button 
                            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition shadow-sm font-bold"
                            onClick={() => markAsCompleted(order.id)}
                          >
                            ✓ Mark Completed
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}