import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ArrowUp, ArrowDown } from "lucide-react";
import { toast } from "sonner";

export default function Stock() {
  const [openEntry, setOpenEntry] = useState(false);
  const [openExit, setOpenExit] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");

  const { data: products } = trpc.products.list.useQuery();
  const { data: movements, refetch: refetchMovements } = trpc.stock.movements.useQuery({ productId: selectedProduct || undefined });
  const addEntryMutation = trpc.stock.addEntry.useMutation();
  const addExitMutation = trpc.stock.addExit.useMutation();
  const checkAlertsMutation = trpc.stockAlerts.checkAndCreate.useMutation();

  const handleAddEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !quantity || !reason) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      await addEntryMutation.mutateAsync({
        productId: selectedProduct,
        quantity: parseInt(quantity),
        reason,
        notes,
      });
      toast.success("Entrada registrada com sucesso");
      setQuantity("");
      setReason("");
      setNotes("");
      setOpenEntry(false);
      refetchMovements();
    } catch (error) {
      toast.error("Erro ao registrar entrada");
    }
  };

  const handleAddExit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !quantity || !reason) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      await addExitMutation.mutateAsync({
        productId: selectedProduct,
        quantity: parseInt(quantity),
        reason,
        notes,
      });
      toast.success("Saída registrada com sucesso");
      setQuantity("");
      setReason("");
      setNotes("");
      setOpenExit(false);
      refetchMovements();
      
      // Check for low stock alerts
      try {
        await checkAlertsMutation.mutateAsync();
      } catch (error) {
        console.error("Erro ao verificar alertas", error);
      }
    } catch (error) {
      toast.error("Erro ao registrar saída");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Controle de Estoque</h1>
          <p className="text-muted-foreground mt-2">Gerencie entradas e saídas de mercadorias</p>
        </div>
        <div className="flex gap-2">
          <Dialog open={openEntry} onOpenChange={setOpenEntry}>
            <DialogTrigger asChild>
              <Button className="bg-green-600 hover:bg-green-700">
                <ArrowUp className="w-4 h-4 mr-2" />
                Entrada de Mercadoria
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Registrar Entrada</DialogTitle>
                <DialogDescription>
                  Registre uma entrada de mercadoria no estoque
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleAddEntry} className="space-y-4">
                <div>
                  <Label htmlFor="product">Produto *</Label>
                  <Select value={selectedProduct?.toString()} onValueChange={(v) => setSelectedProduct(parseInt(v))}>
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
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="reason">Motivo *</Label>
                  <Select value={reason} onValueChange={setReason}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o motivo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="compra">Compra</SelectItem>
                      <SelectItem value="devolucao">Devolução</SelectItem>
                      <SelectItem value="ajuste">Ajuste</SelectItem>
                      <SelectItem value="outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="notes">Observações</Label>
                  <Input
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setOpenEntry(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={addEntryMutation.isPending}>
                    Registrar Entrada
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={openExit} onOpenChange={setOpenExit}>
            <DialogTrigger asChild>
              <Button className="bg-red-600 hover:bg-red-700">
                <ArrowDown className="w-4 h-4 mr-2" />
                Saída de Mercadoria
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Registrar Saída</DialogTitle>
                <DialogDescription>
                  Registre uma saída de mercadoria do estoque
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleAddExit} className="space-y-4">
                <div>
                  <Label htmlFor="product">Produto *</Label>
                  <Select value={selectedProduct?.toString()} onValueChange={(v) => setSelectedProduct(parseInt(v))}>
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
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="reason">Motivo *</Label>
                  <Select value={reason} onValueChange={setReason}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o motivo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="venda">Venda</SelectItem>
                      <SelectItem value="devolucao">Devolução</SelectItem>
                      <SelectItem value="perda">Perda</SelectItem>
                      <SelectItem value="ajuste">Ajuste</SelectItem>
                      <SelectItem value="outro">Outro</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="notes">Observações</Label>
                  <Input
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setOpenExit(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={addExitMutation.isPending}>
                    Registrar Saída
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Movimentações de Estoque</CardTitle>
          <CardDescription>
            {selectedProduct ? "Movimentações do produto selecionado" : "Selecione um produto para ver as movimentações"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {selectedProduct && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Quantidade</TableHead>
                    <TableHead>Motivo</TableHead>
                    <TableHead>Observações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements?.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell>{new Date(movement.createdAt).toLocaleDateString("pt-BR")}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          movement.type === "entry"
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}>
                          {movement.type === "entry" ? "Entrada" : "Saída"}
                        </span>
                      </TableCell>
                      <TableCell>{movement.quantity}</TableCell>
                      <TableCell>{movement.reason}</TableCell>
                      <TableCell>{movement.notes || "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
