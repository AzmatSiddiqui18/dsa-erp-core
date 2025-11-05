import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Activity, Clock, Code } from "lucide-react";

interface DSALog {
  id: string;
  algorithm: string;
  operation: string;
  execution_time_ms: number;
  details: any;
  created_at: string;
}

const DSAProofPanel = () => {
  const [logs, setLogs] = useState<DSALog[]>([]);

  useEffect(() => {
    const fetchLogs = async () => {
      const { data, error } = await supabase
        .from('dsa_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error fetching DSA logs:', error);
        return;
      }

      setLogs(data || []);
    };

    fetchLogs();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('dsa_logs_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'dsa_logs',
        },
        () => fetchLogs()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getAlgorithmColor = (algorithm: string) => {
    const colors: Record<string, string> = {
      'Trie': 'bg-primary/10 text-primary',
      'MinHeap': 'bg-warning/10 text-warning',
      'DFS': 'bg-accent/10 text-accent',
      'FenwickTree': 'bg-success/10 text-success',
      'HashMap': 'bg-destructive/10 text-destructive',
    };
    return colors[algorithm] || 'bg-muted text-muted-foreground';
  };

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Activity className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle>DSA Execution Proof Panel</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Real-time algorithm execution tracking with performance metrics
              </p>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {logs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Code className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No DSA operations logged yet</p>
              <p className="text-sm mt-1">
                Start using the system to see algorithm executions in real-time
              </p>
            </div>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/5 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1">
                  <Badge
                    className={`${getAlgorithmColor(log.algorithm)} font-mono`}
                    variant="outline"
                  >
                    {log.algorithm}
                  </Badge>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{log.operation}</p>
                    {log.details && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {JSON.stringify(log.details).substring(0, 100)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span className="font-mono">
                      {log.execution_time_ms.toFixed(2)}ms
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {new Date(log.created_at).toLocaleTimeString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* DSA Overview */}
        <div className="mt-6 pt-6 border-t">
          <h3 className="font-semibold mb-3">Implemented Algorithms</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { name: 'HashMap', usage: 'O(1) Item Lookup' },
              { name: 'Trie', usage: 'Prefix Search' },
              { name: 'MinHeap', usage: 'Priority Reorder' },
              { name: 'DFS', usage: 'Hierarchy Traversal' },
              { name: 'FenwickTree', usage: 'Cumulative Sums' },
              { name: 'TopSort', usage: 'Cycle Detection' },
              { name: 'UnionFind', usage: 'Department Merge' },
            ].map((algo) => (
              <div key={algo.name} className="p-2 rounded border text-center">
                <p className="font-mono text-sm font-medium">{algo.name}</p>
                <p className="text-xs text-muted-foreground mt-1">{algo.usage}</p>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default DSAProofPanel;
