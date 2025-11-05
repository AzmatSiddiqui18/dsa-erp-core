import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create client with user's auth to verify their role
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    // Verify user is authenticated and is admin
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if user has admin role
    const { data: roles } = await supabaseClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id);

    if (!roles?.some(r => r.role === 'admin')) {
      return new Response(
        JSON.stringify({ error: 'Admin access required to seed data' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Use service role key for actual data insertion (bypasses RLS)
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Seed warehouses
    const { data: warehouses } = await supabase.from('warehouses').insert([
      { name: 'North Warehouse', location: 'Chicago, IL' },
      { name: 'Central Warehouse', location: 'Dallas, TX' },
      { name: 'South Warehouse', location: 'Atlanta, GA' },
    ]).select();

    // Seed inventory items (100 items)
    const categories = ['Electronics', 'Furniture', 'Office Supplies', 'Tools', 'Clothing'];
    const items = [];
    for (let i = 1; i <= 100; i++) {
      items.push({
        sku: `SKU-${String(i).padStart(5, '0')}`,
        name: `Product ${i}`,
        category: categories[i % categories.length],
        price: (Math.random() * 500 + 10).toFixed(2),
        stock: Math.floor(Math.random() * 100),
        reorder_level: Math.floor(Math.random() * 20 + 5),
        warehouse_id: warehouses?.[i % 3]?.id,
      });
    }
    await supabase.from('inventory_items').insert(items);

    // Seed departments
    const { data: depts } = await supabase.from('departments').insert([
      { name: 'Engineering' },
      { name: 'Sales' },
      { name: 'Marketing' },
      { name: 'HR' },
      { name: 'Finance' },
    ]).select();

    // Seed employees (100 employees with hierarchy)
    const employees = [];
    for (let i = 1; i <= 100; i++) {
      employees.push({
        employee_number: `EMP-${String(i).padStart(5, '0')}`,
        full_name: `Employee ${i}`,
        email: `employee${i}@company.com`,
        department_id: depts?.[i % 5]?.id,
        manager_id: null, // Will set after insertion
        salary: (Math.random() * 100000 + 40000).toFixed(2),
        join_date: new Date(2020 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0],
        status: 'active',
      });
    }
    const { data: insertedEmps } = await supabase.from('employees').insert(employees).select();
    
    // Set managers (create hierarchy)
    if (insertedEmps) {
      for (let i = 10; i < insertedEmps.length; i++) {
        await supabase.from('employees')
          .update({ manager_id: insertedEmps[i % 10].id })
          .eq('id', insertedEmps[i].id);
      }
    }

    // Seed accounts
    const { data: accounts } = await supabase.from('accounts').insert([
      { code: 'ACC-001', name: 'Cash', type: 'asset' },
      { code: 'ACC-002', name: 'Revenue', type: 'revenue' },
      { code: 'ACC-003', name: 'Expenses', type: 'expense' },
    ]).select();

    // Seed transactions (100 transactions)
    const transactions = [];
    for (let i = 1; i <= 100; i++) {
      transactions.push({
        transaction_number: `TXN-${String(i).padStart(6, '0')}`,
        account_from_id: accounts?.[i % 2]?.id,
        account_to_id: accounts?.[2]?.id,
        amount: (Math.random() * 10000 + 100).toFixed(2),
        description: `Transaction ${i}`,
        transaction_date: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0],
      });
    }
    await supabase.from('transactions').insert(transactions);

    return new Response(
      JSON.stringify({ success: true, message: 'Mock data seeded successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
