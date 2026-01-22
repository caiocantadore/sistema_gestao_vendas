import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, Download, Filter, LogIn } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const ACTION_LABELS: Record<string, string> = {
  "create_customer": "Criar Cliente",
  "update_customer": "Atualizar Cliente",
  "delete_customer": "Deletar Cliente",
  "create_product": "Criar Produto",
  "update_product": "Atualizar Produto",
  "delete_product": "Deletar Produto",
  "create_sale": "Criar Venda",
  "update_sale": "Atualizar Venda",
  "delete_sale": "Deletar Venda",
  "update_stock": "Atualizar Estoque",
  "add_team_member": "Adicionar Membro",
  "remove_team_member": "Remover Membro",
  "update_team_member_status": "Atualizar Status",
  "assign_role": "Atribuir Papel",
  "remove_role": "Remover Papel",
};

const MODULE_LABELS: Record<string, string> = {
  "customers": "Clientes",
  "products": "Produtos",
  "sales": "Vendas",
  "stock": "Estoque",
  "users": "Usuários",
  "audit": "Auditoria",
};

const getActionColor = (status: string) => {
  switch (status) {
    case "success":
      return "bg-green-100 text-green-800";
    case "failed":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

const getModuleColor = (module: string) => {
  const colors: Record<string, string> = {
    customers: "bg-blue-100 text-blue-800",
    products: "bg-purple-100 text-purple-800",
    sales: "bg-green-100 text-green-800",
    stock: "bg-orange-100 text-orange-800",
    users: "bg-pink-100 text-pink-800",
    audit: "bg-gray-100 text-gray-800",
  };
  return colors[module] || "bg-gray-100 text-gray-800";
};

export default function AuditLog() {
  const [filterModule, setFilterModule] = useState<string>("");
  const [filterAction, setFilterAction] = useState<string>("");
  const [limit, setLimit] = useState(50);

  const { data: logs, isLoading } = trpc.audit.getLogs.useQuery({
    limit,
    offset: 0,
  });

  const filteredLogs = logs?.filter((log) => {
    if (filterModule && log.module !== filterModule) return false;
    if (filterAction && log.action !== filterAction) return false;
    return true;
  }) || [];

  const handleExport = () => {
    const csv = [
      ["Data", "Usuário", "Ação", "Módulo", "Entidade", "Status", "Mensagem de Erro"],
      ...filteredLogs.map((log) => [
        new Date(log.createdAt).toLocaleString("pt-BR"),
        log.userId,
        ACTION_LABELS[log.action] || log.action,
        MODULE_LABELS[log.module] || log.module,
        log.entityType ? `${log.entityType}#${log.entityId}` : "-",
        log.status,
        log.errorMessage || "-",
      ]),
    ]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `auditoria-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Log de Auditoria</h1>
          <p className="text-muted-foreground mt-2">Rastreie todas as operações do sistema</p>
        </div>
        <Button onClick={handleExport} variant="outline">
          <Download className="w-4 h-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="module-filter">Módulo</Label>
              <Select value={filterModule} onValueChange={setFilterModule}>
                <SelectTrigger id="module-filter">
                  <SelectValue placeholder="Todos os módulos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todos os módulos</SelectItem>
                  {Object.entries(MODULE_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="action-filter">Ação</Label>
              <Select value={filterAction} onValueChange={setFilterAction}>
                <SelectTrigger id="action-filter">
                  <SelectValue placeholder="Todas as ações" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todas as ações</SelectItem>
                  {Object.entries(ACTION_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="limit">Registros por página</Label>
              <Select value={limit.toString()} onValueChange={(v) => setLimit(parseInt(v))}>
                <SelectTrigger id="limit">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                  <SelectItem value="250">250</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total de Operações</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredLogs.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Bem-sucedidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {filteredLogs.filter((l) => l.status === "success").length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Falhadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {filteredLogs.filter((l) => l.status === "failed").length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Taxa de Sucesso</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {filteredLogs.length > 0
                ? Math.round(
                    (filteredLogs.filter((l) => l.status === "success").length /
                      filteredLogs.length) *
                      100
                  )
                : 0}
              %
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Audit Log Table */}
      {isLoading ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">Carregando...</p>
          </CardContent>
        </Card>
      ) : filteredLogs.length === 0 ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Nenhum registro</AlertTitle>
          <AlertDescription>
            Nenhum registro de auditoria foi encontrado com os filtros selecionados.
          </AlertDescription>
        </Alert>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Registros de Auditoria</CardTitle>
            <CardDescription>
              Mostrando {filteredLogs.length} de {logs?.length || 0} registros
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data/Hora</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Ação</TableHead>
                    <TableHead>Módulo</TableHead>
                    <TableHead>Entidade</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Detalhes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-sm">
                        {new Date(log.createdAt).toLocaleString("pt-BR")}
                      </TableCell>
                      <TableCell className="font-medium">#{log.userId}</TableCell>
                      <TableCell>
                        <span className="text-sm">
                          {ACTION_LABELS[log.action] || log.action}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge className={getModuleColor(log.module)}>
                          {MODULE_LABELS[log.module] || log.module}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        {log.entityType ? `${log.entityType}#${log.entityId}` : "-"}
                      </TableCell>
                      <TableCell>
                        <Badge className={getActionColor(log.status)}>
                          {log.status === "success" ? "✓ Sucesso" : "✗ Falha"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm">
                        {log.errorMessage ? (
                          <span className="text-red-600 truncate">{log.errorMessage}</span>
                        ) : log.changes ? (
                          <span className="text-gray-600 truncate">{log.changes}</span>
                        ) : (
                          "-"
                        )}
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
