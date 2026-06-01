import { supabase } from "../../utils/supabase"; 
import EmployeeClient from "./EmployeeClient";

// 1. Tell Next.js not to cache this page so it always gets live stock
export const dynamic = 'force-dynamic';

export default async function EmployeePage() {
  // 2. Fetch the data securely on the server
  const { data, error } = await supabase
    .from('inventory')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    console.error("Error loading inventory:", error);
  }

  // 3. Pass the fetched data directly into our client component
  return <EmployeeClient initialProducts={data || []} />;
}