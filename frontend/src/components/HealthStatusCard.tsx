import React from 'react';
import { motion } from 'framer-motion';
import { Server, Database, Clock, Cpu, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useHealthCheck } from '../api/health.js';

export const HealthStatusCard: React.FC = () => {
  const { data, isLoading, isError, error, refetch, isFetching } = useHealthCheck();

  const health = data?.data;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="bg-slate-900/90 border border-slate-800/80 rounded-2xl p-6 shadow-2xl backdrop-blur-xl relative overflow-hidden"
    >
      <div className="absolute -top-24 -right-24 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-100">Live API Health & System Diagnostics</h2>
            <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
              /api/v1/health
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Real-time status check between React TanStack Query frontend and Node.js Express backend
          </p>
        </div>

        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="flex items-center gap-2 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 transition disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          {isFetching ? 'Refreshing...' : 'Re-check Health'}
        </button>
      </div>

      {/* State View */}
      {isLoading ? (
        <div className="py-12 flex flex-col items-center justify-center">
          <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin"></div>
          <p className="text-sm text-slate-400 mt-4">Connecting to backend service...</p>
        </div>
      ) : isError ? (
        <div className="py-8">
          <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">Failed to connect to backend service</p>
              <p className="text-xs text-rose-400/90 mt-1 font-mono">
                {error instanceof Error ? error.message : 'Connection refused. Ensure backend is running.'}
              </p>
            </div>
          </div>
        </div>
      ) : health ? (
        <div className="mt-6 space-y-6">
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Metric 1: Status */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
              <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
                <span>System Status</span>
                <Server className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="flex items-center gap-2 mt-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                <span className="text-lg font-bold text-white tracking-wide">{health.status}</span>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">Service: {health.service}</span>
            </div>

            {/* Metric 2: Uptime */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
              <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
                <span>Backend Uptime</span>
                <Clock className="w-4 h-4 text-teal-400" />
              </div>
              <div className="text-lg font-bold text-white tracking-wide mt-2">
                {health.uptimeFormatted}
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">({health.uptime} seconds)</span>
            </div>

            {/* Metric 3: Memory */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
              <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
                <span>Memory Heap Used</span>
                <Cpu className="w-4 h-4 text-sky-400" />
              </div>
              <div className="text-lg font-bold text-white tracking-wide mt-2">
                {health.memoryUsage.heapUsedMB} <span className="text-xs text-slate-400 font-normal">MB</span>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Total: {health.memoryUsage.heapTotalMB} MB | RSS: {health.memoryUsage.rssMB} MB
              </span>
            </div>

            {/* Metric 4: Database */}
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4">
              <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-1">
                <span>MongoDB Status</span>
                <Database className="w-4 h-4 text-indigo-400" />
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    health.database.status === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
                  }`}
                />
                <span className="text-lg font-bold text-white capitalize">
                  {health.database.status}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                {health.database.host ? `Host: ${health.database.host}` : 'Standby / Graceful fallback'}
              </span>
            </div>
          </div>

          {/* Raw JSON Payload Accordion / View */}
          <div className="border border-slate-800/80 rounded-xl overflow-hidden bg-slate-950/40">
            <div className="px-4 py-2.5 bg-slate-850 text-xs font-semibold text-slate-400 flex items-center justify-between">
              <span>Raw JSON Response from /api/v1/health</span>
              <span className="font-mono text-emerald-400">HTTP 200 OK</span>
            </div>
            <pre className="p-4 text-xs font-mono text-emerald-300/90 overflow-x-auto">
              {JSON.stringify(data, null, 2)}
            </pre>
          </div>
        </div>
      ) : null}
    </motion.div>
  );
};
