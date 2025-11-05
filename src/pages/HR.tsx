import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, ChevronDown, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface Employee {
  id: string;
  employee_number: string;
  full_name: string;
  email: string;
  department_id: string;
  manager_id: string | null;
  salary: number;
  join_date: string;
  status: string;
}

interface TreeNode {
  employee: Employee;
  children: TreeNode[];
  aggregatedSalary: number;
  headcount: number;
}

const HR = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [hierarchyTree, setHierarchyTree] = useState<TreeNode[]>([]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('full_name');

      if (error) throw error;
      setEmployees(data || []);
      
      // Build tree structure
      if (data) {
        const tree = buildHierarchyTree(data);
        setHierarchyTree(tree);
      }
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast.error('Failed to fetch employees');
    } finally {
      setLoading(false);
    }
  };

  // --- DSA: Tree Structure Building (O(n))
  const buildHierarchyTree = (allEmployees: Employee[]): TreeNode[] => {
    const startTime = performance.now();
    
    const employeeMap = new Map<string, TreeNode>();
    
    // Initialize all nodes
    allEmployees.forEach(emp => {
      employeeMap.set(emp.id, {
        employee: emp,
        children: [],
        aggregatedSalary: emp.salary,
        headcount: 1,
      });
    });

    const roots: TreeNode[] = [];

    // Build parent-child relationships
    allEmployees.forEach(emp => {
      const node = employeeMap.get(emp.id)!;
      if (emp.manager_id && employeeMap.has(emp.manager_id)) {
        const parentNode = employeeMap.get(emp.manager_id)!;
        parentNode.children.push(node);
      } else {
        roots.push(node);
      }
    });

    // Perform DFS to aggregate metrics
    const performDFS = (node: TreeNode) => {
      let totalSalary = node.employee.salary;
      let totalHeadcount = 1;

      for (const child of node.children) {
        performDFS(child);
        totalSalary += child.aggregatedSalary;
        totalHeadcount += child.headcount;
      }

      node.aggregatedSalary = totalSalary;
      node.headcount = totalHeadcount;
    };

    roots.forEach(root => performDFS(root));

    const endTime = performance.now();
    const executionTime = endTime - startTime;

    logDSAExecution('DFS', 'Hierarchy tree aggregation', executionTime, {
      totalEmployees: allEmployees.length,
      rootManagers: roots.length,
      maxDepth: calculateMaxDepth(roots),
    });

    return roots;
  };

  const calculateMaxDepth = (nodes: TreeNode[], depth = 0): number => {
    if (nodes.length === 0) return depth;
    const childDepths = nodes.map(node => calculateMaxDepth(node.children, depth + 1));
    return Math.max(...childDepths, depth);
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

  const toggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  const renderTreeNode = (node: TreeNode, depth = 0) => {
    const isExpanded = expandedNodes.has(node.employee.id);
    const hasChildren = node.children.length > 0;

    return (
      <div key={node.employee.id} className="mb-2">
        <div
          className={`flex items-center justify-between p-3 rounded-lg border hover:bg-accent/5 transition-colors cursor-pointer ${
            depth > 0 ? 'ml-' + (depth * 6) : ''
          }`}
          style={{ marginLeft: `${depth * 24}px` }}
          onClick={() => hasChildren && toggleNode(node.employee.id)}
        >
          <div className="flex items-center gap-3 flex-1">
            {hasChildren ? (
              isExpanded ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              )
            ) : (
              <div className="w-4" />
            )}
            <div className="flex-1">
              <p className="font-medium">{node.employee.full_name}</p>
              <p className="text-sm text-muted-foreground">
                {node.employee.email}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium">
                Headcount: {node.headcount}
              </p>
              <p className="text-sm text-muted-foreground">
                Total Salary: ${node.aggregatedSalary.toLocaleString()}
              </p>
            </div>
            <Badge variant={node.employee.status === 'active' ? 'success' : 'secondary'}>
              {node.employee.status}
            </Badge>
          </div>
        </div>
        {isExpanded && hasChildren && (
          <div>
            {node.children.map(child => renderTreeNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Users className="h-8 w-8 animate-spin text-primary" />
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
              <div className="p-2 rounded-lg bg-accent/10">
                <Users className="h-6 w-6 text-accent" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Human Resources</h1>
                <p className="text-sm text-muted-foreground">
                  DSA: Tree Structure · DFS Traversal (O(n)) · Hierarchical Aggregation
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Organizational Hierarchy (Click to expand/collapse)</CardTitle>
            <p className="text-sm text-muted-foreground mt-2">
              Tree structure with DFS aggregation showing total headcount and salaries per manager
            </p>
          </CardHeader>
          <CardContent>
            {hierarchyTree.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No employees found
              </div>
            ) : (
              <div className="space-y-2">
                {hierarchyTree.map(root => renderTreeNode(root))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default HR;
