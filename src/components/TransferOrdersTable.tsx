import type {
  TransferApiResponse,
  TransferStatus,
  TransferStationRef,
} from '../api/transfers';

interface TransferOrdersTableProps {
  orders: TransferApiResponse[];
  isLoading?: boolean;
}

function getStatusColor(status: TransferStatus): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    case 'PENDING':
      return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
    case 'IN_TRANSIT':
      return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
    case 'RECEIVED':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'PAUSED':
      return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
    case 'REJECTED':
      return 'bg-rose-500/20 text-rose-400 border-rose-500/30';
    default:
      return 'bg-slate-500/20 text-slate-400 border-slate-500/30';
  }
}

function projectName(t: TransferApiResponse): string {
  const p = t.project;
  if (typeof p === 'object' && p?.projectName) return p.projectName;
  if (typeof p === 'object' && p?.projectCode) return p.projectCode;
  return typeof p === 'string' ? p : '—';
}

function stationName(s: string | TransferStationRef | undefined): string {
  if (!s) return '—';
  if (typeof s === 'object' && s?.name) return s.name;
  return typeof s === 'string' ? s : '—';
}

export function TransferOrdersTable({ orders, isLoading }: TransferOrdersTableProps) {
  if (isLoading) {
    return (
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-8">
        <div className="flex items-center justify-center gap-3 text-slate-400">
          <div className="w-6 h-6 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <span>Loading transfer orders...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-700 bg-slate-900/30">
              <th className="text-left py-4 px-4 font-medium text-slate-400">Project</th>
              <th className="text-left py-4 px-4 font-medium text-slate-400">From → To</th>
              <th className="text-left py-4 px-4 font-medium text-slate-400">Quantity</th>
              <th className="text-left py-4 px-4 font-medium text-slate-400">Status</th>
              <th className="text-left py-4 px-4 font-medium text-slate-400">Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-slate-400">
                  <p>No transfer orders found</p>
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr
                  key={order._id}
                  className="border-b border-slate-700/50 hover:bg-slate-700/20 transition-colors"
                >
                  <td className="py-4 px-4 font-medium text-slate-200">
                    {projectName(order)}
                  </td>
                  <td className="py-4 px-4 text-sm text-slate-300">
                    <span className="max-w-[120px] truncate inline-block" title={stationName(order.fromStation)}>
                      {stationName(order.fromStation)}
                    </span>
                    <span className="mx-2 text-cyan-400">→</span>
                    <span className="max-w-[120px] truncate inline-block" title={stationName(order.toStation)}>
                      {stationName(order.toStation)}
                    </span>
                  </td>
                  <td className="py-4 px-4 font-semibold text-slate-200">{order.quantity}</td>
                  <td className="py-4 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border capitalize ${getStatusColor(
                        order.status
                      )}`}
                    >
                      {order.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-slate-400 text-sm">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })
                      : 'N/A'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
