import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/auth-context";
import { ShieldAlert } from "lucide-react";
import { AuthLoading } from "@/components/auth-loading";
import { EmptyState } from "@/components/ui/page-header";

export default function AuthCallback() {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("Signing you in…");
  const [sessionProcessed, setSessionProcessed] = useState(false);

  useEffect(() => {
    console.log("🔵 AuthCallback: Iniciando procesamiento de OAuth callback");
    console.log("🔵 AuthCallback: URL completa:", window.location.href);
    
    let mounted = true;
    let timeoutId: NodeJS.Timeout;

    const handleCallback = async () => {
      try {
        setStatus("Verifying your sign-in…");
        
        // Usar el método correcto de Supabase para intercambiar el código por una sesión
        console.log("🔵 Intercambiando código por sesión...");
        const { data, error } = await supabase.auth.exchangeCodeForSession(window.location.search);
        
        if (error) {
          console.error("❌ AuthCallback: Error intercambiando código:", error);
          setError(error.message);
          setStatus("Sign-in failed");
          timeoutId = setTimeout(() => {
            if (mounted) navigate("/", { replace: true });
          }, 3000);
          return;
        }

        if (data.session) {
          console.log("✅ AuthCallback: Sesión obtenida exitosamente");
          console.log("✅ Usuario:", data.session.user.email);
          setStatus("Setting up your profile…");
          setSessionProcessed(true);
          
          // No redirigir aquí, esperar a que el auth context procese el usuario
        } else {
          console.log("⚠️ AuthCallback: No se pudo obtener sesión");
          setError("We couldn’t complete your sign-in.");
          setStatus("Sign-in failed");
          timeoutId = setTimeout(() => {
            if (mounted) navigate("/", { replace: true });
          }, 3000);
        }
      } catch (err: any) {
        console.error("❌ AuthCallback: Error inesperado:", err);
        setError(err.message);
        setStatus("Something went wrong");
        timeoutId = setTimeout(() => {
          if (mounted) navigate("/", { replace: true });
        }, 3000);
      }
    };

    // Verificar si hay parámetros de OAuth en la URL
    const urlParams = new URLSearchParams(window.location.search);
    const hasOAuthParams = urlParams.has('code') || urlParams.has('access_token') || urlParams.has('error');
    
    if (hasOAuthParams) {
      console.log("🔵 Parámetros OAuth detectados, procesando...");
      handleCallback();
    } else {
      console.log("⚠️ No hay parámetros OAuth, redirigiendo a home...");
      if (mounted) navigate("/", { replace: true });
    }

    // Cleanup
    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [navigate]);

  // Efecto separado para manejar la redirección cuando el usuario esté listo
  useEffect(() => {
    if (sessionProcessed && !isLoading && user) {
      console.log("✅ AuthCallback: Usuario procesado completamente, redirigiendo...");
      setStatus("All set. Taking you back…");
      
      const redirectTimeout = setTimeout(() => {
        navigate("/", { replace: true });
      }, 1000);

      return () => clearTimeout(redirectTimeout);
    }
  }, [sessionProcessed, isLoading, user, navigate]);

  // Emergency timeout only as last resort (60 seconds)
  useEffect(() => {
    const emergencyTimeout = setTimeout(() => {
      if (!user && !error) {
        console.log("🚨 Emergency timeout after 60 seconds - redirecting...");
        navigate("/", { replace: true });
      }
    }, 60000); // 60 segundos como último recurso

    return () => clearTimeout(emergencyTimeout);
  }, [user, error, navigate]);

  // Show error state if there's an error
  if (error) {
    return (
      <div className="page flex min-h-dvh items-center justify-center">
        <EmptyState
          icon={ShieldAlert}
          tone="error"
          title="Couldn’t Sign You In"
          description={<>{error}<br />Taking you back to Discover…</>}
        />
      </div>
    );
  }

  // Show success state if user is loaded
  if (sessionProcessed && user) {
    return (
      <AuthLoading message={`Welcome, ${user.displayName || user.username}`} />
    );
  }

  // Show loading state
  return (
    <AuthLoading message={status} />
  );
}
