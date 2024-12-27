'use client';

import { http } from '@/lib/http/fetch-client';
import { Button } from '@learnify/design-system/components/ui/button';
import { useState } from 'react';

interface HealthResponse {
  meta: {
    statusCode: number;
    timestamp: string;
  };
  status: string;
}

export const ContactForm = () => {
  const [response, setResponse] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // This will test our token refresh mechanism since health endpoint requires auth
      const data = await http.get<HealthResponse>('/api/v1/health');
      
      setResponse(data);
      // biome-ignore lint/suspicious/noConsole: <explanation>
      // biome-ignore lint/suspicious/noConsoleLog: <explanation>
      console.log('Health check response:', data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check health');
      // biome-ignore lint/suspicious/noConsole: <explanation>
      console.error('Health check failed:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full py-20 lg:py-40">
      <div className="container mx-auto max-w-6xl space-y-8">
        <h2 className='font-bold text-2xl'>API Health Test</h2>
        
        <div className="space-y-4">
          <Button 
            onClick={checkHealth}
            disabled={loading}
          >
            {loading ? 'Checking...' : 'Check Health'}
          </Button>

          {error && (
            <div className="text-red-500">
              Error: {error}
            </div>
          )}

          {response && (
            <div className='rounded-md bg-blue-500 p-4'>
              <p>Status: {response.meta.statusCode}</p>
              <p>Timestamp: {response.meta.timestamp}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
