import { useQuery } from '@tanstack/react-query';
import { Truck, RefreshCw, MapPin, ArrowRightLeft } from 'lucide-react';
import { fetchTransfers } from '../api/transfers';
import { TransferOrdersTable } from '../components/TransferOrdersTable';
import { StatsCard } from '../components/StatsCard';
import { useMemo } from 'react';
import { useAuthStore } from '../store/authStore';
import { Box, Text } from '@chakra-ui/react';

export function TransferOrdersPage() {
  const token = useAuthStore((s) => s.token);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['transfers', token],
    queryFn: () => fetchTransfers(undefined, token ?? undefined),
    enabled: !!token,
  });

  const orders = data?.transfers ?? [];

  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const totalQuantity = orders.reduce((acc, o) => acc + o.quantity, 0);
    const fromStations = new Set(
      orders.map((o) =>
        typeof o.fromStation === 'object' && o.fromStation?.name
          ? o.fromStation.name
          : String(o.fromStation ?? '')
      ).filter(Boolean)
    ).size;
    const toStations = new Set(
      orders.map((o) =>
        typeof o.toStation === 'object' && o.toStation?.name
          ? o.toStation.name
          : String(o.toStation ?? '')
      ).filter(Boolean)
    ).size;
    const completedCount = orders.filter((o) => o.status === 'COMPLETED').length;

    return {
      totalOrders,
      totalQuantity,
      uniqueFromStations: fromStations,
      uniqueToStations: toStations,
      completedCount,
    };
  }, [orders]);

  return (
    <Box p={5} bg="white" minH="100vh">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                <Truck className="w-5 h-5 text-cyan-400" />
              </div>
              <h1 className="text-3xl font-bold text-slate-800">Transfer Orders</h1>
            </div>
            <Text color="slate.500">
              Track transfers between stations ({orders.length} total)
            </Text>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2 px-4 py-2.5 bg-cyan-500/20 text-cyan-600 border border-cyan-500/30 rounded-lg hover:bg-cyan-500/30 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Orders"
            value={stats.totalOrders}
            icon={<Truck className="w-6 h-6" />}
            color="cyan"
          />
          <StatsCard
            title="Total Qty Moved"
            value={stats.totalQuantity}
            icon={<ArrowRightLeft className="w-6 h-6" />}
            color="emerald"
          />
          <StatsCard
            title="Source Stations"
            value={stats.uniqueFromStations}
            icon={<MapPin className="w-6 h-6" />}
            color="amber"
          />
          <StatsCard
            title="Destination Stations"
            value={stats.uniqueToStations}
            icon={<MapPin className="w-6 h-6" />}
            color="violet"
          />
        </div>

        <TransferOrdersTable orders={orders} isLoading={isLoading} />
      </div>
    </Box>
  );
}
