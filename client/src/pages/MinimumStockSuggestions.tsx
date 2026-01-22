import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from "recharts";
import { TrendingUp, AlertCircle, CheckCircle, Zap } from "lucide-react";
import { toast } from "sonner";

export default function MinimumStockSuggestions() {
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);

  const { data: suggestions, refetch } = trpc.products.getSuggestions.useQuery();
  const { data: selectedAnalysis } = trpc.products.suggestMinimumStock.useQuery(
    { productId: selectedProductId || 0 },
    { enabled: selectedProductId !== null }
  );
  const applySuggestionMutation = trpc.products.applySuggestion.useMutation();

  const handleApplySuggestion = async (productId: number) => {
    try {
      await applySuggestionMutation.mutateAsync({ productId });
      toast.success("Sugestão aplicada com sucesso!");
      refetch();
    } catch (error) {
      toast.error("Erro ao aplicar sugestão");
    }
  };

  const getRecommendationLevel = (current: number, recommended: number) => {
    const difference = recommended - current;
    const percentChange = (difference / Math.max(current, 1)) * 100;

    if (percentChange > 50) return "critical";
    if (percentChange > 20) return "high";
    if (percentChange > 0) return "moderate";
    return "optimal";
  };

  const chartData = selectedAnalysis ? [
    {
      name: "Consumo Mínimo",
      value: selectedAnalysis.minDailyConsumption,
    },
    {
      name: "Consumo Médio",
      value: Math.round(selectedAnalysis.averageMonthlySales / 30),
    },
    {
      name: "Consumo Máximo",
      value: selectedAnalysis.maxDailyConsumption,
    },
    {
      name: "Estoque Recomendado",
      value: selectedAnalysis.recommendedMinimumStock,
    },
  ] : [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sugestões de Estoque Mínimo</h1>
          <p className="text-muted-foreground mt-2">Recomendações baseadas no histórico de vendas</p>
        </div>
      </div>

      {!suggestions || suggestions.length === 0 ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Sem dados de vendas</AlertTitle>
          <AlertDescription>
            Nenhum produto com histórico de vendas foi encontrado. Registre algumas vendas para receber recomendações.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Produtos Analisados</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{suggestions.length}</div>
                <p className="text-xs text-muted-foreground">Com histórico de vendas</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Recomendações Críticas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {suggestions.filter(s => getRecommendationLevel(0, s.recommendedMinimumStock) === "critical").length}
                </div>
                <p className="text-xs text-muted-foreground">Ajustes urgentes</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Média de Consumo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {Math.round(
                    suggestions.reduce((sum, s) => sum + s.averageMonthlySales, 0) / suggestions.length
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Unidades/mês</p>
              </CardContent>
            </Card>
          </div>

          {/* Detailed Analysis */}
          {selectedAnalysis && (
            <Card>
              <CardHeader>
                <CardTitle>Análise Detalhada - {selectedAnalysis.productName}</CardTitle>
                <CardDescription>
                  Baseado em {selectedAnalysis.totalSales} vendas nos últimos 6 meses
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Key Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Consumo Médio Diário</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {Math.round(selectedAnalysis.averageMonthlySales / 30)}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">unidades/dia</p>
                  </div>

                  <div className="p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Consumo Mínimo</p>
                    <p className="text-2xl font-bold text-green-600">
                      {selectedAnalysis.minDailyConsumption}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">unidades/dia</p>
                  </div>

                  <div className="p-4 bg-orange-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Consumo Máximo</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {selectedAnalysis.maxDailyConsumption}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">unidades/dia</p>
                  </div>

                  <div className="p-4 bg-purple-50 rounded-lg">
                    <p className="text-sm text-muted-foreground">Desvio Padrão</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {selectedAnalysis.standardDeviation}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">variabilidade</p>
                  </div>
                </div>

                {/* Recommendation */}
                <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-200">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Estoque Mínimo Recomendado</p>
                      <p className="text-4xl font-bold text-blue-600 mt-2">
                        {selectedAnalysis.recommendedMinimumStock}
                      </p>
                      <p className="text-sm text-muted-foreground mt-2">
                        Baseado em {selectedAnalysis.leadTimeDays} dias de prazo de entrega
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Fator de segurança: {selectedAnalysis.safetyFactor}x desvio padrão
                      </p>
                    </div>
                    <Zap className="w-12 h-12 text-yellow-500" />
                  </div>
                </div>

                {/* Chart */}
                <div className="mt-6">
                  <h3 className="font-semibold mb-4">Comparação de Consumo</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Suggestions Table */}
          <Card>
            <CardHeader>
              <CardTitle>Recomendações por Produto</CardTitle>
              <CardDescription>
                Clique em um produto para ver análise detalhada
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Produto</TableHead>
                      <TableHead>Consumo Médio</TableHead>
                      <TableHead>Estoque Atual</TableHead>
                      <TableHead>Recomendado</TableHead>
                      <TableHead>Diferença</TableHead>
                      <TableHead>Nível</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {suggestions.map((suggestion) => {
                      const level = getRecommendationLevel(0, suggestion.recommendedMinimumStock);
                      const levelColors = {
                        critical: "bg-red-100 text-red-800",
                        high: "bg-orange-100 text-orange-800",
                        moderate: "bg-yellow-100 text-yellow-800",
                        optimal: "bg-green-100 text-green-800",
                      };
                      const levelLabels = {
                        critical: "Crítico",
                        high: "Alto",
                        moderate: "Moderado",
                        optimal: "Ótimo",
                      };

                      return (
                        <TableRow
                          key={suggestion.productId}
                          className={selectedProductId === suggestion.productId ? "bg-blue-50" : ""}
                          onClick={() => setSelectedProductId(suggestion.productId)}
                          style={{ cursor: "pointer" }}
                        >
                          <TableCell className="font-medium">{suggestion.productName}</TableCell>
                          <TableCell>{Math.round(suggestion.averageMonthlySales / 30)}/dia</TableCell>
                          <TableCell>-</TableCell>
                          <TableCell className="font-bold">{suggestion.recommendedMinimumStock}</TableCell>
                          <TableCell>
                            <span className="text-blue-600 font-semibold">
                              +{suggestion.recommendedMinimumStock}
                            </span>
                          </TableCell>
                          <TableCell>
                            <Badge className={levelColors[level]}>
                              {levelLabels[level]}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleApplySuggestion(suggestion.productId);
                              }}
                              disabled={applySuggestionMutation.isPending}
                              className="bg-blue-600 hover:bg-blue-700"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Aplicar
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
