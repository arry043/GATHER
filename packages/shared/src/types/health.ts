export type ServiceHealthStatus = 'ok' | 'degraded';

export type DatabaseConnectionStatus = 'connected' | 'disconnected';

export interface HealthCheckResponse {
  status: ServiceHealthStatus;
  service: string;
  version: string;
  database: DatabaseConnectionStatus;
  timestamp: string;
}
