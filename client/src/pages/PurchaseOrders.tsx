import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Eye, CheckCircle } from "lucide-react";
import { toast } from "sonner";

export default function PurchaseOrders() {
  const [open, setOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);
  const [items, setItems] = useState<Array<{ productId: number; quantity: number; unitPrice: string }>>([]);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState("");
  const [notes, setNotes] = useState("");

  const { data: customers } = trpc.customers.list.useQuery();
  const { data: products } = trpc.products.list.useQuery();
  const { data: orders, refetch } = trpc.purchaseOrders.list.useQuery();
  const createMutation = trpc.purchaseOrders.create.useMutation();
  const receiveMutation = trpc.purchaseOrders.receiveOrder.useMutation();

  const handleAddItem = () => {
    setItems([...items, { productId: 0, quantity: 1, unitPrice: "" }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCustomer || items.length === 0) {
      toast.error("Selecione um cliente e adicione itens");
      return;
    }

    try {
      await createMutation.mutateAsync({
        customerId: selectedCustomer,
        items: items.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
        expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : undefined,
        notes,
      });

      toast.success("Pedido de compra criado com sucesso");
      setSelectedCustomer(null);
      setItems([]);
      setExpectedDeliveryDate("");
      setNotes("");
      setOpen(false);
      refetch();
    } catch (error) {
      toast.error("Erro ao criar pedido de compra");
    }
  };

  const handleReceiveOrder = async (id: number) => {
    try {
      await receiveMutation.mutateAsync({
        id,
        actualDeliveryDate: new Date(),
      });
      toast.success("Pedido recebido com sucesso");
      refetch();
    } catch (error) {
      toast.error("Erro ao receber pedido");
    }
  };

  const totalAmount = items.reduce((sum, item) => sum + (parseFloat(item.unitPrice || "0") * item.quantity), 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Pedidos de Compra</h1>
          <p className="text-muted-foreground mt-2">Gerencie seus pedidos de compra</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Novo Pedido
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Criar Novo Pedido de Compra</DialogTitle>
              <DialogDescription>
                Preencha os dados do pedido
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="customer">Cliente/Fornecedor *</Label>
                <Select value={selectedCustomer?.toString()} onValueChange={(v) => setSelectedCustomer(parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um cliente/fornecedor" />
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
                <div className="flex justify-between items-center mb-2">
                  <Label>Itens do Pedido *</Label>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddItem}>
                    <Plus className="w-4 h-4 mr-1" />
                    Adicionar Item
                  </Button>
                </div>

                <div className="space-y-2 border rounded-lg p-4">
                  {items.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-end">
                      <Select value={item.productId?.toString()} onValueChange={(v) => {
                        const newItems = [...items];
                        newItems[index].productId = parseInt(v);
                        const product = products?.find(p => p.id === parseInt(v));
                        if (product) {
                          newItems[index].unitPrice = product.unitPrice;
                        }
                        setItems(newItems);
                      }}>
                        <SelectTrigger className="col-span-5">
                          <SelectValue placeholder="Produto" />
                        </SelectTrigger>
                        <SelectContent>
                          {products?.map((p) => (
                            <SelectItem key={p.id} value={p.id.toString()}>
                              {p.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => {
                          const newItems = [...items];
                          newItems[index].quantity = parseInt(e.target.value);
                          setItems(newItems);
                        }}
                        placeholder="Qtd"
                        className="col-span-2"
                      />

                      <Input
                        type="number"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => {
                          const newItems = [...items];
                          newItems[index].unitPrice = e.target.value;
                          setItems(newItems);
                        }}
                        placeholder="Preço"
                        className="col-span-3"
                      />

                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => handleRemoveItem(index)}
                        className="col-span-2"
                      >
                        Remover
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="expectedDeliveryDate">Data Esperada de Entrega</Label>
                  <Input
                    id="expectedDeliveryDate"
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Observações</Label>
                  <Input
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>

              <div className="bg-muted p-4 rounded-lg">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total:</span>
                  <span>R$ {totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={createMutation.isPending}>
                  Criar Pedido
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pedidos de Compra</CardTitle>
          <CardDescription>Total de {orders?.length || 0} pedidos registrados</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Número</TableHead>
                  <TableHead>Cliente/Fornecedor</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Data Esperada</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Data de Criação</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders?.map((order) => {
                  const customer = customers?.find(c => c.id === order.customerId);
                  return (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.orderNumber}</TableCell>
                      <TableCell>{customer?.name}</TableCell>
                      <TableCell>R$ {parseFloat(order.totalAmount).toFixed(2)}</TableCell>
                      <TableCell>
                        {order.expectedDeliveryDate
                          ? new Date(order.expectedDeliveryDate).toLocaleDateString("pt-BR")
                          : "-"}
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          order.status === "received"
                            ? "bg-green-100 text-green-800"
                            : order.status === "confirmed"
                            ? "bg-blue-100 text-blue-800"
                            : order.status === "pending"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-red-100 text-red-800"
                        }`}>
                          {order.status === "received"
                            ? "Recebido"
                            : order.status === "confirmed"
                            ? "Confirmado"
                            : order.status === "pending"
                            ? "Pendente"
                            : "Cancelado"}
                        </span>
                      </TableCell>
                      <TableCell>{new Date(order.createdAt).toLocaleDateString("pt-BR")}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm">
                            <Eye className="w-4 h-4" />
                          </Button>
                          {order.status !== "received" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleReceiveOrder(order.id)}
                            >
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                          )}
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
