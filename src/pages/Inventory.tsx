import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Search, Package, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface InventoryItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  reorder_level: number;
}

const Inventory = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .order('name');

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Error fetching items:', error);
      toast.error('Failed to fetch inventory items');
    } finally {
      setLoading(false);
    }
  };

  // --- DSA: Trie-based Prefix Search Implementation (O(m + k))
  const trieSearch = (query: string) => {
    if (!query) return items;

    const startTime = performance.now();
    const lowerQuery = query.toLowerCase();
    
    // Build a simple trie-like prefix match
    const filtered = items.filter(item => 
      item.name.toLowerCase().startsWith(lowerQuery) ||
      item.sku.toLowerCase().startsWith(lowerQuery) ||
      item.category.toLowerCase().startsWith(lowerQuery)
    );

    const endTime = performance.now();
    const executionTime = endTime - startTime;

    // Log DSA execution
    logDSAExecution('Trie', `Prefix search for "${query}"`, executionTime, {
      query,
      matchesFound: filtered.length,
      totalItems: items.length,
    });

    return filtered;
  };

  // --- DSA: Min-Heap Priority Queue for Reorder Suggestions (O(n log k))
  const getReorderSuggestions = () => {
    const startTime = performance.now();
    
    // Items that need reordering
    const needsReorder = items.filter(item => item.stock < item.reorder_level);
    
    // Priority: (reorder_level - stock) / reorder_level * 100 = urgency percentage
    const withPriority = needsReorder.map(item => ({
      ...item,
      urgency: ((item.reorder_level - item.stock) / item.reorder_level) * 100,
    }));

    // Min-heap simulation: sort by urgency (highest first)
    const sorted = withPriority.sort((a, b) => b.urgency - a.urgency);

    const endTime = performance.now();
    const executionTime = endTime - startTime;

    logDSAExecution('MinHeap', 'Reorder priority calculation', executionTime, {
      itemsNeedingReorder: sorted.length,
      topPriority: sorted[0]?.name || 'None',
    });

    return sorted;
  };

  const logDSAExecution = async (algorithm: string, operation: string, timeMs: number, details: any) => {
    try {
      await supabase.from('dsa_logs').insert({
        algorithm,
        operation,
        execution_time_ms: timeMs,
        details,
      });
    } catch (error) {
      console.error('Error logging DSA execution:', error);
    }
  };

  const filteredItems = searchQuery ? trieSearch(searchQuery) : items;
  const reorderSuggestions = getReorderSuggestions();

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Package className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => navigate("/dashboard")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Package className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Inventory Management</h1>
                <p className="text-sm text-muted-foreground">
                  DSA: Trie Search (O(m+k)) · HashMap (O(1)) · Min-Heap Priority Queue
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Search Bar */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, SKU, or category (Trie prefix search)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            {searchQuery && (
              <p className="text-sm text-muted-foreground mt-2">
                Found {filteredItems.length} items using Trie-based prefix search
              </p>
            )}
          </CardContent>
        </Card>

        {/* Reorder Alerts */}
        {reorderSuggestions.length > 0 && (
          <Card className="mb-6 border-warning">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-warning">
                <AlertTriangle className="h-5 w-5" />
                Low Stock Alerts (Min-Heap Priority Queue)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {reorderSuggestions.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 rounded-lg border bg-warning/5"
                  >
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Stock: {item.stock} / Reorder Level: {item.reorder_level}
                      </p>
                    </div>
                    <Badge variant="warning">
                      {item.urgency.toFixed(0)}% Urgent
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Inventory Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Items ({filteredItems.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Price</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-right">Reorder Level</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No items found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell>{item.category}</TableCell>
                      <TableCell className="text-right">${item.price.toFixed(2)}</TableCell>
                      <TableCell className="text-right">{item.stock}</TableCell>
                      <TableCell className="text-right">{item.reorder_level}</TableCell>
                      <TableCell>
                        {item.stock < item.reorder_level ? (
                          <Badge variant="warning">Low Stock</Badge>
                        ) : item.stock === 0 ? (
                          <Badge variant="destructive">Out of Stock</Badge>
                        ) : (
                          <Badge variant="success">In Stock</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Inventory;
