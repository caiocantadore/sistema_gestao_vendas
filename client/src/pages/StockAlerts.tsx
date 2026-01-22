import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertTriangle, AlertCircle, CheckCircle, X, RefreshCw } from "lucide-react";
import { toast } from "sonner";

export default function StockAlerts() {
  const [autoRefresh, setAutoRefresh] = useState(true);

  const { data: alerts, refetch } = trpc.stockAlerts.list.useQuery();
  const { data: stats } = trpc.stockAlerts.stats.useQuery();
  const checkMutation = trpc.stockAlerts.checkAndCreate.useMutation();
  const resolveMutation = trpc.stockAlerts.resolve.useMutation();
  const dismissMutation = trpc.stockAlerts.dismiss.useMutation();

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refetch();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh, refetch]);

  const handleCheckAlerts = async () => {
    try {
      await checkMutation.mutateAsync();
      toast.success("Verificação de estoque concluída");
      refetch();
    } catch (error) {
      toast.error("Erro ao verificar estoque");
    }
  };

  const handleResolve = async (id: number) => {
    try {
      await resolveMutation.mutateAsync({ id });
      toast.success("Alerta resolvido");
      refetch();
    } catch (error) {
      toast.error("Erro ao resolver alerta");
    }
  };

  const handleDismiss = async (id: number) => {
    try {
      await dismissMutation.mutateAsync({ id });
      toast.success("Alerta descartado");
      refetch();
    } catch (error) {
      toast.error("Erro ao descartar alerta");
    }
  };

  const activeAlerts = alerts?.filter(a => a.status === "active") || [];
  const criticalAlerts = activeAlerts.filter(a => a.alertType === "critical_stock");
  const lowAlerts = activeAlerts.filter(a => a.alertType === "low_stock");

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Alertas de Estoque</h1>
          <p className="text-muted-foreground mt-2">Monitore produtos com estoque baixo ou crítico</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={autoRefresh ? "bg-green-50" : ""}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            {autoRefresh ? "Auto-atualização ativa" : "Auto-atualização inativa"}
          </Button>
          <Button onClick={handleCheckAlerts} disabled={checkMutation.isPending}>
            Verificar Agora
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total de Alertas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">Alertas registrados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Alertas Ativos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats?.active || 0}</div>
            <p className="text-xs text-muted-foreground">Requerem atenção</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Críticos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats?.critical || 0}</div>
            <p className="text-xs text-muted-foreground">Sem estoque</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Baixo Estoque</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{stats?.low || 0}</div>
            <p className="text-xs text-muted-foreground">Abaixo do mínimo</p>
          </CardContent>
        </Card>
      </div>

      {/* Critical Alerts */}
      {criticalAlerts.length > 0 && (
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertTitle className="text-red-900">Alertas Críticos</AlertTitle>
          <AlertDescription className="text-red-800">
            {criticalAlerts.length} produto(s) com estoque zerado. Ação imediata recomendada.
          </AlertDescription>
        </Alert>
      )}

      {/* Low Stock Alerts */}
      {lowAlerts.length > 0 && (
        <Alert className="border-orange-200 bg-orange-50">
          <AlertTriangle className="h-4 w-4 text-orange-600" />
          <AlertTitle className="text-orange-900">Estoque Baixo</AlertTitle>
          <AlertDescription className="text-orange-800">
            {lowAlerts.length} produto(s) com estoque abaixo do nível mínimo.
          </AlertDescription>
        </Alert>
      )}

      {/* Alerts Table */}
      <Card>
        <CardHeader>
          <CardTitle>Alertas Ativos</CardTitle>
          <CardDescription>
            {activeAlerts.length} alerta(s) ativo(s) no momento
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeAlerts.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-2" />
              <p className="text-muted-foreground">Nenhum alerta ativo. Seu estoque está em dia!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Produto</TableHead>
                    <TableHead>Estoque Atual</TableHead>
                    <TableHead>Estoque Mínimo</TableHead>
                    <TableHead>Diferença</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activeAlerts.map((alert) => {
                    const difference = alert.minimumStock - alert.currentStock;
                    return (
                      <TableRow key={alert.id} className={alert.alertType === "critical_stock" ? "bg-red-50" : "bg-orange-50"}>
                        <TableCell>
                          <Badge className={
                            alert.alertType === "critical_stock"
                              ? "bg-red-600"
                              : "bg-orange-600"
                          }>
                            {alert.alertType === "critical_stock" ? "Crítico" : "Baixo"}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {/* Product name would come from joining with products table */}
                          Produto #{alert.productId}
                        </TableCell>
                        <TableCell>
                          <span className={alert.currentStock === 0 ? "text-red-600 font-bold" : ""}>
                            {alert.currentStock} un.
                          </span>
                        </TableCell>
                        <TableCell>{alert.minimumStock} un.</TableCell>
                        <TableCell>
                          <span className="text-red-600 font-semibold">
                            -{difference} un.
                          </span>
                        </TableCell>
                        <TableCell>
                          {new Date(alert.createdAt).toLocaleDateString("pt-BR")}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleResolve(alert.id)}
                              title="Marcar como resolvido"
                            >
                              <CheckCircle className="w-4 h-4 text-green-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDismiss(alert.id)}
                              title="Descartar alerta"
                            >
                              <X className="w-4 h-4 text-gray-600" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resolved Alerts */}
      {alerts && alerts.filter(a => a.status === "resolved").length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Alertas Resolvidos</CardTitle>
            <CardDescription>
              {alerts.filter(a => a.status === "resolved").length} alerta(s) resolvido(s)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Produto</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Resolvido em</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {alerts
                    .filter(a => a.status === "resolved")
                    .map((alert) => (
                      <TableRow key={alert.id} className="bg-green-50">
                        <TableCell>Produto #{alert.productId}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="bg-green-100">
                            {alert.alertType === "critical_stock" ? "Crítico" : "Baixo"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {alert.resolvedAt
                            ? new Date(alert.resolvedAt).toLocaleDateString("pt-BR")
                            : "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
