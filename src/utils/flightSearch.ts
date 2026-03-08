import { getFlightSearchStartUrl, getFlightSearchStreamUrl } from '../config/api';
import { httpGet } from './http';
import { StreamEvent, FlightSearchStartResponse } from '../types/flight';

export const startFlightSearch = async (from: string, to: string, travelDate: string): Promise<FlightSearchStartResponse> => {
  const response = await httpGet(getFlightSearchStartUrl(from, to, travelDate));
  return response as FlightSearchStartResponse;
};

export const streamFlightResults = (
  taskId: string,
  onProgress: (event: StreamEvent) => void,
  onComplete: () => void,
  onError: (error: Error) => void
): { close: () => void } => {
  const abortController = new AbortController();

  const startStream = async () => {
    try {
      const response = await fetch(getFlightSearchStreamUrl(taskId), {
        method: 'GET',
        headers: {
          'ngrok-skip-browser-warning': 'true',
          'Accept': 'text/event-stream',
        },
        signal: abortController.signal,
      });
      console.log(response)
      if (!response.ok) {
        throw new Error(`Stream connection failed: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No readable stream available');
      }

      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          onComplete();
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.substring(6);
            try {
              const parsed = JSON.parse(data);
              onProgress(parsed);
            } catch (error) {
              console.error('Error parsing stream data:', error);
            }
          } else if (line.startsWith('event: complete')) {
            onComplete();
            reader.cancel();
            return;
          }
        }
      }
    } catch (error) {
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Stream error:', error);
        onError(error);
      }
    }
  };

  startStream();

  return {
    close: () => {
      abortController.abort();
    }
  };
};
