import { useQuery } from '@tanstack/react-query';
import { apiClient } from './client.js';
import { ApiResponse, HealthCheckData } from '../types/index.js';

export const fetchHealthCheck = async (): Promise<ApiResponse<HealthCheckData>> => {
  const response = await apiClient.get<ApiResponse<HealthCheckData>>('/health');
  return response.data;
};

export const useHealthCheck = () => {
  return useQuery({
    queryKey: ['system-health'],
    queryFn: fetchHealthCheck,
    refetchInterval: 5000, // Poll every 5 seconds for live status
    retry: 2,
    staleTime: 4000,
  });
};
