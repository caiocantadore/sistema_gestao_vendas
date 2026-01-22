import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit2, Pause, Play } from "lucide-react";
import { toast } from "sonner";

export default function RecurringPurchases() {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    customerId: "",
    productId: "",
    quantity: "",
    frequency: "monthly" as "daily" | "weekly" | "biweekly" | "monthly" | "quarterly" | "yearly",
    notes: "",
  });

  const { data: customers } = trpc.customers.list.useQuery();
  const { data: products } = trpc.products.list.useQuery();
  const { data: purchases, refetch } = trpc.recurringPurchases.list.useQuery();
  const createMutation = trpc.recurringPurchases.create.useMutation();
  const updateMutation = trpc.recurringPurchases.update.useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingId) {
        await updateMutation.mutateAsync({
          id: editingId,
          quantity: parseInt(formData.quantity),
          frequency: formData.frequency,
          notes: formData.notes,
        });
        toast.success("Compra recorrente atualizada com sucesso");
      } else {
        await createMutation.mutateAsync({
          customerId: parseInt(formData.customerId),
          productId: parseInt(formData.productId),
          quantity: parseInt(formData.quantity),
          frequency: formData.frequency,
          notes: formData.notes,
        });
        toast.success("Compra recorrente criada com sucesso");
      }

      setFormData({
        customerId: "",
        productId: "",
        quantity: "",
        frequency: "monthly",
        notes: "",
      });
      setEditingId(null);
      setOpen(false);
      refetch();
    } catch (error) {
      toast.error("Erro ao salvar compra recorrente");
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: string) => {
    try {
      await updateMutation.mutateAsync({
        id,
        status: currentStatus === "active" ? "paused" : "active",
      });
      toast.success("Status atualizado com sucesso");
      refetch();
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const frequencyLabels = {
    daily: "Diário",
    weekly: "Semanal",
    biweekly: "Quinzenal",
    monthly: "Mensal",
    quarterly: "Trimestral",
    yearly: "Anual",
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Compras Recorrentes</h1>
          <p className="text-muted-foreground mt-2">Configure compras automáticas e agendadas</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditingId(null)}>
              <Plus className="w-4 h-4 mr-2" />
              Nova Compra Recorrente
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingId ? "Editar Compra Recorrente" : "Nova Compra Recorrente"}</DialogTitle>
              <DialogDescription>
                Configure uma compra que se repete automaticamente
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="customer">Cliente *</Label>
                  <Select value={formData.customerId} onValueChange={(v) => setFormData({ ...formData, customerId: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers?.map((c) => (
                        <SelectItem key={c.id} value={c.id.toString()}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="product">Produto *</Label>
                  <Select value={formData.productId} onValueChange={(v) => setFormData({ ...formData, productId: v })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um produto" />
                    </SelectTrigger>
                    <SelectContent>
                      {products?.map((p) => (
                        <SelectItem key={p.id} value={p.id.toString()}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="quantity">Quantidade *</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="frequency">Frequência *</Label>
                  <Select value={formData.frequency} onValueChange={(v) => setFormData({ ...formData, frequency: v as "daily" | "weekly" | "biweekly" | "monthly" | "quarterly" | "yearly" })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Diário</SelectItem>
                      <SelectItem value="weekly">Semanal</SelectItem>
                      <SelectItem value="biweekly">Quinzenal</SelectItem>
                      <SelectItem value="monthly">Mensal</SelectItem>
                      <SelectItem value="quarterly">Trimestral</SelectItem>
                      <SelectItem value="yearly">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="col-span-2">
                  <Label htmlFor="notes">Observações</Label>
                  <Input
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingId ? "Atualizar" : "Criar"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Compras Recorrentes Configuradas</CardTitle>
          <CardDescription>Total de {purchases?.length || 0} compras recorrentes</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Produto</TableHead>
                  <TableHead>Quantidade</TableHead>
                  <TableHead>Frequência</TableHead>
                  <TableHead>Próxima Execução</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchases?.map((purchase) => {
                  const customer = customers?.find(c => c.id === purchase.customerId);
                  const product = products?.find(p => p.id === purchase.productId);
                  return (
                    <TableRow key={purchase.id}>
                      <TableCell className="font-medium">{customer?.name}</TableCell>
                      <TableCell>{product?.name}</TableCell>
                      <TableCell>{purchase.quantity}</TableCell>
                      <TableCell>{frequencyLabels[purchase.frequency as keyof typeof frequencyLabels]}</TableCell>
                      <TableCell>{new Date(purchase.nextExecutionDate).toLocaleDateString("pt-BR")}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          purchase.status === "active"
                            ? "bg-green-100 text-green-800"
                            : purchase.status === "paused"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-red-100 text-red-800"
                        }`}>
                          {purchase.status === "active" ? "Ativa" : purchase.status === "paused" ? "Pausada" : "Cancelada"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleStatus(purchase.id, purchase.status)}
                          >
                            {purchase.status === "active" ? (
                              <Pause className="w-4 h-4" />
                            ) : (
                              <Play className="w-4 h-4" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setFormData({
                                customerId: purchase.customerId.toString(),
                                productId: purchase.productId.toString(),
                                quantity: purchase.quantity.toString(),
                                frequency: purchase.frequency,
                                notes: purchase.notes || "",
                              });
                              setEditingId(purchase.id);
                              setOpen(true);
                            }}
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
