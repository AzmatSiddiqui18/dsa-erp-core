import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, DollarSign } from "lucide-react";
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

interface Transaction {
  id: string;
  transaction_number: string;
  amount: number;
  description: string;
  transaction_date: string;
  created_at: string;
}

const Finance = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [cumulativeSum, setCumulativeSum] = useState(0);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('transaction_date', { ascending: false });

      if (error) throw error;
      setTransactions(data || []);
      
      if (data && data.length > 0) {
        // Calculate cumulative sum using Fenwick Tree
        calculateCumulativeSum(data);
      }
    } catch (error) {
      console.error('Error fetching transactions:', error);
      toast.error('Failed to fetch transactions');
    } finally {
      setLoading(false);
    }
  };

  // --- DSA: Fenwick Tree (Binary Indexed Tree) for Cumulative Sums (O(log n))
  class FenwickTree {
    tree: number[];
    n: number;

    constructor(size: number) {
      this.n = size;
      this.tree = new Array(size + 1).fill(0);
    }

    // Update value at index (1-indexed)
    update(index: number, delta: number) {
      while (index <= this.n) {
        this.tree[index] += delta;
        index += index & -index; // Add last set bit
      }
    }

    // Query cumulative sum from 1 to index (1-indexed)
    query(index: number): number {
      let sum = 0;
      while (index > 0) {
        sum += this.tree[index];
        index -= index & -index; // Remove last set bit
      }
      return sum;
    }

    // Range sum from left to right (1-indexed)
    rangeQuery(left: number, right: number): number {
      if (left > 1) {
        return this.query(right) - this.query(left - 1);
      }
      return this.query(right);
    }
  }

  const calculateCumulativeSum = (txns: Transaction[]) => {
    const startTime = performance.now();
    
    // Build Fenwick Tree
    const fenwick = new FenwickTree(txns.length);
    
    // Insert all transactions
    txns.forEach((txn, index) => {
      fenwick.update(index + 1, txn.amount); // 1-indexed
    });

    // Query total cumulative sum
    const total = fenwick.query(txns.length);
    setCumulativeSum(total);

    const endTime = performance.now();
    const executionTime = endTime - startTime;

    logDSAExecution('FenwickTree', 'Cumulative sum calculation', executionTime, {
      totalTransactions: txns.length,
      cumulativeSum: total.toFixed(2),
    });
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

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <DollarSign className="h-8 w-8 animate-spin text-primary" />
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
              <div className="p-2 rounded-lg bg-success/10">
                <DollarSign className="h-6 w-6 text-success" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Finance & Ledger</h1>
                <p className="text-sm text-muted-foreground">
                  DSA: Fenwick Tree (O(log n)) · Binary Indexed Tree · Cumulative Sums
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Summary Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Financial Summary (Fenwick Tree Calculation)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg border bg-card">
                <p className="text-sm text-muted-foreground">Total Transactions</p>
                <p className="text-2xl font-bold mt-1">{transactions.length}</p>
              </div>
              <div className="p-4 rounded-lg border bg-card">
                <p className="text-sm text-muted-foreground">Cumulative Sum (Fenwick Tree)</p>
                <p className="text-2xl font-bold mt-1 text-success">
                  ${cumulativeSum.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
              <div className="p-4 rounded-lg border bg-card">
                <p className="text-sm text-muted-foreground">Average Transaction</p>
                <p className="text-2xl font-bold mt-1">
                  ${transactions.length > 0 ? (cumulativeSum / transactions.length).toFixed(2) : '0.00'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Transactions Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Transaction #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Type</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No transactions found
                    </TableCell>
                  </TableRow>
                ) : (
                  transactions.map((txn) => (
                    <TableRow key={txn.id}>
                      <TableCell className="font-mono text-sm">{txn.transaction_number}</TableCell>
                      <TableCell>
                        {new Date(txn.transaction_date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{txn.description || 'N/A'}</TableCell>
                      <TableCell className="text-right font-medium">
                        ${txn.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell>
                        {txn.amount >= 0 ? (
                          <Badge variant="success">Credit</Badge>
                        ) : (
                          <Badge variant="destructive">Debit</Badge>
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

export default Finance;
