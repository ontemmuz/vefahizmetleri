import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export const useAdminCheck = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [shouldRedirectToLogin, setShouldRedirectToLogin] = useState(false);

  useEffect(() => {
    checkAdminStatus();
  }, []);

  useEffect(() => {
    if (shouldRedirectToLogin) {
      navigate("/login", { replace: true });
    }
  }, [shouldRedirectToLogin, navigate]);

  const checkAdminStatus = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        setShouldRedirectToLogin(true);
        setIsLoading(false);
        return;
      }

      // Check if user has admin role
      const { data: roleData, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (error) {
        console.error("Error checking admin role:", error);
        toast({
          title: "Hata",
          description: "Yetki kontrolü yapılırken bir hata oluştu.",
          variant: "destructive",
        });
        navigate("/", { replace: true });
        return;
      }

      if (!roleData) {
        toast({
          title: "Yetkisiz Erişim",
          description: "Bu sayfaya erişim yetkiniz bulunmamaktadır.",
          variant: "destructive",
        });
        navigate("/", { replace: true });
        return;
      }

      setIsAdmin(true);
    } catch (error) {
      console.error("Error:", error);
      navigate("/", { replace: true });
    } finally {
      setIsLoading(false);
    }
  };

  return { isAdmin, isLoading, shouldRedirectToLogin };
};
