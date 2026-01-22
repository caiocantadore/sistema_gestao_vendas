import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { FileText, Plus, Download, Settings, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function Invoices() {
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);
  const [showNewInvoice, setShowNewInvoice] = useState(false);
  const [invoiceItems, setInvoiceItems] = useState<any[]>([]);
  const [newItem, setNewItem] = useState({
    productId: "",
    description: "",
    quantity: "",
    unitPrice: "",
    ncm: "",
    cfop: "",
  });

  const { data: invoices, isLoading: invoicesLoading, refetch: refetchInvoices } = trpc.invoices.list.useQuery();
  const { data: configuration } = trpc.invoices.getConfiguration.useQuery();
  const { data: customers } = trpc.customers.list.useQuery();
  const { data: stats } = trpc.invoices.getStats.useQuery();

  const createInvoiceMutation = trpc.invoices.create.useMutation({
    onSuccess: () => {
      toast.success("Nota fiscal criada com sucesso!");
      refetchInvoices();
      setShowNewInvoice(false);
      setInvoiceItems([]);
      setSelectedCustomer(null);
    },
    onError: (error) => {
      toast.error(`Erro ao criar nota fiscal: ${error.message}`);
    },
  });

  const updateConfigMutation = trpc.invoices.updateConfiguration.useMutation({
    onSuccess: () => {
      toast.success("Configuração atualizada!");
    },
    onError: (error) => {
      toast.error(`Erro: ${error.message}`);
    },
  });

  const handleAddItem = () => {
    if (!newItem.productId || !newItem.description || !newItem.quantity || !newItem.unitPrice) {
      toast.error("Preencha todos os campos obrigatórios do item");
      return;
    }

    setInvoiceItems([...invoiceItems, newItem]);
    setNewItem({
      productId: "",
      description: "",
      quantity: "",
      unitPrice: "",
      ncm: "",
      cfop: "",
    });
  };

  const handleRemoveItem = (index: number) => {
    setInvoiceItems(invoiceItems.filter((_, i) => i !== index));
  };

  const handleCreateInvoice = () => {
    if (!selectedCustomer || invoiceItems.length === 0) {
      toast.error("Selecione um cliente e adicione itens");
      return;
    }

    createInvoiceMutation.mutate({
      customerId: selectedCustomer,
      items: invoiceItems,
    });
  };

  const calculateTotal = () => {
    return invoiceItems.reduce((sum, item) => {
      return sum + (parseFloat(item.unitPrice) * parseFloat(item.quantity));
    }, 0).toFixed(2);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total de NF</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">notas fiscais</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Emitidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats?.issued || 0}</div>
            <p className="text-xs text-muted-foreground">autorizadas</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Rascunhos</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats?.draft || 0}</div>
            <p className="text-xs text-muted-foreground">em edição</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Valor Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {stats?.totalAmount || "0,00"}</div>
            <p className="text-xs text-muted-foreground">faturado</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="invoices" className="space-y-4">
        <TabsList>
          <TabsTrigger value="invoices">Notas Fiscais</TabsTrigger>
          <TabsTrigger value="settings">Configurações</TabsTrigger>
        </TabsList>

        <TabsContent value="invoices" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Minhas Notas Fiscais</h3>
            <Dialog open={showNewInvoice} onOpenChange={setShowNewInvoice}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Nova Nota Fiscal
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Criar Nota Fiscal</DialogTitle>
                  <DialogDescription>Preencha os dados para criar uma nova nota fiscal</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div>
                    <Label>Cliente</Label>
                    <Select value={selectedCustomer?.toString() || ""} onValueChange={(v) => setSelectedCustomer(parseInt(v))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione um cliente" />
                      </SelectTrigger>
                      <SelectContent>
                        {customers?.map((customer) => (
                          <SelectItem key={customer.id} value={customer.id.toString()}>
                            {customer.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="border rounded-lg p-4 space-y-4">
                    <h4 className="font-semibold">Adicionar Itens</h4>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>ID do Produto</Label>
                        <Input
                          type="number"
                          placeholder="ID"
                          value={newItem.productId}
                          onChange={(e) => setNewItem({ ...newItem, productId: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Descrição</Label>
                        <Input
                          placeholder="Descrição do produto"
                          value={newItem.description}
                          onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Quantidade</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0,00"
                          value={newItem.quantity}
                          onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>Preço Unitário</Label>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0,00"
                          value={newItem.unitPrice}
                          onChange={(e) => setNewItem({ ...newItem, unitPrice: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>NCM (opcional)</Label>
                        <Input
                          placeholder="00000000"
                          value={newItem.ncm}
                          onChange={(e) => setNewItem({ ...newItem, ncm: e.target.value })}
                        />
                      </div>
                      <div>
                        <Label>CFOP (opcional)</Label>
                        <Input
                          placeholder="5102"
                          value={newItem.cfop}
                          onChange={(e) => setNewItem({ ...newItem, cfop: e.target.value })}
                        />
                      </div>
                    </div>

                    <Button onClick={handleAddItem} variant="outline" className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Adicionar Item
                    </Button>
                  </div>

                  {invoiceItems.length > 0 && (
                    <div className="border rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Descrição</TableHead>
                            <TableHead className="text-right">Qtd</TableHead>
                            <TableHead className="text-right">Preço</TableHead>
                            <TableHead className="text-right">Subtotal</TableHead>
                            <TableHead></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {invoiceItems.map((item, index) => (
                            <TableRow key={index}>
                              <TableCell>{item.description}</TableCell>
                              <TableCell className="text-right">{item.quantity}</TableCell>
                              <TableCell className="text-right">R$ {parseFloat(item.unitPrice).toFixed(2)}</TableCell>
                              <TableCell className="text-right">
                                R$ {(parseFloat(item.unitPrice) * parseFloat(item.quantity)).toFixed(2)}
                              </TableCell>
                              <TableCell>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveItem(index)}
                                >
                                  ✕
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                          <TableRow className="font-semibold bg-muted">
                            <TableCell colSpan={3}>Total</TableCell>
                            <TableCell className="text-right">R$ {calculateTotal()}</TableCell>
                            <TableCell></TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </div>
                  )}

                  <Button onClick={handleCreateInvoice} disabled={createInvoiceMutation.isPending} className="w-full">
                    <FileText className="w-4 h-4 mr-2" />
                    Criar Nota Fiscal
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {invoicesLoading ? (
            <p className="text-muted-foreground">Carregando notas fiscais...</p>
          ) : invoices && invoices.length > 0 ? (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>NF</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-semibold">{invoice.invoiceNumber}</TableCell>
                      <TableCell>{invoice.customerId}</TableCell>
                      <TableCell>
                        {format(new Date(invoice.issueDate), "dd/MM/yyyy", { locale: ptBR })}
                      </TableCell>
                      <TableCell>R$ {parseFloat(invoice.totalAmount).toFixed(2)}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                          invoice.status === "issued" ? "bg-green-100 text-green-800" :
                          invoice.status === "draft" ? "bg-yellow-100 text-yellow-800" :
                          invoice.status === "cancelled" ? "bg-red-100 text-red-800" :
                          "bg-gray-100 text-gray-800"
                        }`}>
                          {invoice.status}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-muted-foreground">Nenhuma nota fiscal criada</p>
          )}
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuração de Emissão</CardTitle>
              <CardDescription>Configure os dados da sua empresa para emissão de notas fiscais</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {configuration && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Razão Social</Label>
                      <Input
                        defaultValue={configuration.companyName}
                        onBlur={(e) => updateConfigMutation.mutate({ companyName: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>CNPJ</Label>
                      <Input
                        defaultValue={configuration.companyTaxId}
                        onBlur={(e) => updateConfigMutation.mutate({ companyTaxId: e.target.value })}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label>Endereço</Label>
                      <Input
                        defaultValue={configuration.companyAddress}
                        onBlur={(e) => updateConfigMutation.mutate({ companyAddress: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Cidade</Label>
                      <Input
                        defaultValue={configuration.companyCity}
                        onBlur={(e) => updateConfigMutation.mutate({ companyCity: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Estado</Label>
                      <Input
                        maxLength={2}
                        defaultValue={configuration.companyState}
                        onBlur={(e) => updateConfigMutation.mutate({ companyState: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>CEP</Label>
                      <Input
                        defaultValue={configuration.companyZipCode}
                        onBlur={(e) => updateConfigMutation.mutate({ companyZipCode: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Telefone</Label>
                      <Input
                        defaultValue={configuration.companyPhone || ""}
                        onBlur={(e) => updateConfigMutation.mutate({ companyPhone: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Email</Label>
                      <Input
                        type="email"
                        defaultValue={configuration.companyEmail || ""}
                        onBlur={(e) => updateConfigMutation.mutate({ companyEmail: e.target.value })}
                      />
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
