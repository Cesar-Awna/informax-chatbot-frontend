import { useQuery } from '@tanstack/react-query';
import api from './client.js';

/** Config del chatbot + catálogo de features. Compartido por todo el panel. */
export function useChatbot() {
  return useQuery({
    queryKey: ['chatbot'],
    queryFn: async () => (await api.get('/api/chatbot')).data,
  });
}
