import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Database } from "lucide-react";

const SeedDataButton = () => {
  const [loading, setLoading] = useState(false);

  const seedData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('seed-data');
      if (error) throw error;
      toast.success('Mock data seeded successfully! Refresh to see changes.');
      setTimeout(() => window.location.reload(), 1000);
    } catch (error: any) {
      toast.error(error.message || 'Failed to seed data');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button onClick={seedData} disabled={loading} variant="outline">
      <Database className="h-4 w-4 mr-2" />
      {loading ? 'Seeding...' : 'Seed Mock Data'}
    </Button>
  );
};

export default SeedDataButton;
