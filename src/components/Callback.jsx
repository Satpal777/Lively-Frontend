import { useEffect, useState } from 'react';
import { Loader2, AlertCircle, ShieldCheck } from 'lucide-react';
import { config } from '../utils/config';

export default function Callback() {
  const [error, setError] = useState(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const err = urlParams.get('error');

    if (err) {
      setError(err);
      return;
    }

    if (!code) {
      setError("No authorization code provided in the URL.");
      return;
    }

    const exchangeToken = async () => {
      try {
        const configRes = await fetch(`${config.AURA_AUTH_URL}/.well-known/openid-configuration`);
        if (!configRes.ok) {
          throw new Error("Failed to fetch OIDC configuration");
        }
        const oidcConfig = await configRes.json();

        if (!oidcConfig.token_endpoint) {
          throw new Error("token_endpoint missing from well-known config");
        }

        const tokenRes = await fetch(oidcConfig.token_endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            grant_type: 'authorization_code',
            code,
            redirect_uri: config.REDIRECT_URI,
            client_id: config.CLIENT_ID,
            client_secret: config.CLIENT_SECRET,
          })
        });

        const data = await tokenRes.json();

        if (data.error) {
          setError(data.error_description || data.error);
        } else {
          // Store token securely
          localStorage.setItem('aura_token', data.id_token || data.access_token);

          // Optionally store user info if returned
          if (data.user) {
            localStorage.setItem('aura_user', JSON.stringify(data.user));
          }

          // Redirect to the main application
          window.location.href = '/';
        }
      } catch (e) {
        setError(e.message || "An error occurred while exchanging the token");
      }
    };

    exchangeToken();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0a0a] text-white p-4 font-sans">
      <div className="w-full max-w-md">
        <div className="bg-[#111] border border-white/5 rounded-3xl p-10 shadow-2xl backdrop-blur-sm text-center relative overflow-hidden">
          {/* Decorative background glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-40 bg-purple-500/10 blur-[80px] pointer-events-none" />

          {error ? (
            <div className="animate-in fade-in zoom-in duration-300">
              <div className="flex justify-center mb-6">
                <div className="bg-red-500/20 p-4 rounded-2xl">
                  <AlertCircle className="w-8 h-8 text-red-400" />
                </div>
              </div>
              <h1 className="text-2xl font-bold mb-3 text-red-400">Authentication Failed</h1>
              <p className="text-white/40 text-sm leading-relaxed mb-8">
                {error}
              </p>
              <button
                onClick={() => window.location.href = '/'}
                className="w-full py-4 px-6 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl font-semibold transition-all active:scale-[0.98]"
              >
                Return to Login
              </button>
            </div>
          ) : (
            <div className="animate-in fade-in duration-300">
              <div className="flex justify-center mb-8 relative">
                <div className="absolute inset-0 bg-purple-500 blur-3xl opacity-20 animate-pulse" />
                <div className="relative">
                  <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
                </div>
              </div>
              <div className="flex items-center justify-center gap-2 mb-3">
                <ShieldCheck className="w-4 h-4 text-purple-400" />
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-purple-400">Security Check</span>
              </div>
              <h1 className="text-2xl font-bold mb-2">Authenticating</h1>
              <p className="text-white/40 text-sm">
                Exchanging code for secure tokens...
              </p>

              <div className="mt-10 flex justify-center gap-1">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="w-1.5 h-1.5 bg-purple-500/30 rounded-full animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
