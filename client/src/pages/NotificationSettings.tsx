import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { Bell, Mail, Phone, MessageCircle, Clock, Plus, Trash2, Edit2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function NotificationSettings() {
  const [selectedAlert, setSelectedAlert] = useState<number | null>(null);
  const [newAlertName, setNewAlertName] = useState("");
  const [newAlertType, setNewAlertType] = useState<"low_stock" | "high_sales" | "new_customer" | "payment_received" | "order_shipped" | "custom">("low_stock");
  const [newAlertChannels, setNewAlertChannels] = useState<("email" | "sms" | "whatsapp")[]>(["email"]);
  const [newAlertRecipients, setNewAlertRecipients] = useState("");
  const [newAlertThreshold, setNewAlertThreshold] = useState("");
  const [newAlertTime, setNewAlertTime] = useState("");

  const { data: configurations, isLoading: configLoading, refetch: refetchConfigs } = trpc.notifications.getAlertConfigurations.useQuery();
  const { data: preferences, isLoading: prefLoading, refetch: refetchPrefs } = trpc.notifications.getPreferences.useQuery();
  const { data: stats } = trpc.notifications.getStats.useQuery();

  const createAlertMutation = trpc.notifications.createAlertConfiguration.useMutation({
    onSuccess: () => {
      toast.success("Alerta criado com sucesso!");
      refetchConfigs();
      setNewAlertName("");
      setNewAlertChannels(["email"]);
      setNewAlertRecipients("");
      setNewAlertThreshold("");
      setNewAlertTime("");
    },
    onError: (error) => {
      toast.error(`Erro ao criar alerta: ${error.message}`);
    },
  });

  const deleteAlertMutation = trpc.notifications.deleteAlertConfiguration?.useMutation({
    onSuccess: () => {
      toast.success("Alerta deletado com sucesso!");
      refetchConfigs();
    },
    onError: (error: any) => {
      toast.error(`Erro ao deletar alerta: ${error.message}`);
    },
  });

  const updatePrefsMutation = trpc.notifications.updatePreferences.useMutation({
    onSuccess: () => {
      toast.success("Preferências atualizadas!");
      refetchPrefs();
    },
    onError: (error) => {
      toast.error(`Erro ao atualizar preferências: ${error.message}`);
    },
  });

  const handleCreateAlert = () => {
    if (!newAlertName || newAlertRecipients.trim() === "") {
      toast.error("Preencha o nome e pelo menos um destinatário");
      return;
    }

    const recipients = newAlertRecipients.split(",").map(r => r.trim()).filter(r => r);

    createAlertMutation.mutate({
      name: newAlertName,
      eventType: newAlertType,
      enabled: true,
      notificationChannels: newAlertChannels,
      recipients,
      threshold: newAlertThreshold || undefined,
      scheduleTime: newAlertTime || undefined,
    });
  };

  const handleToggleChannel = (channel: "email" | "sms" | "whatsapp") => {
    setNewAlertChannels(prev =>
      prev.includes(channel)
        ? prev.filter(c => c !== channel)
        : [...prev, channel]
    );
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">notificações</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Enviadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats?.sent || 0}</div>
            <p className="text-xs text-muted-foreground">com sucesso</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pendentes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats?.pending || 0}</div>
            <p className="text-xs text-muted-foreground">aguardando envio</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Falhadas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats?.failed || 0}</div>
            <p className="text-xs text-muted-foreground">com erro</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="alerts" className="space-y-4">
        <TabsList>
          <TabsTrigger value="alerts">Alertas Customizáveis</TabsTrigger>
          <TabsTrigger value="preferences">Preferências</TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Criar Novo Alerta</CardTitle>
              <CardDescription>Configure alertas automáticos para eventos específicos</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Nome do Alerta</Label>
                  <Input
                    placeholder="ex: Estoque Baixo de Produtos"
                    value={newAlertName}
                    onChange={(e) => setNewAlertName(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Tipo de Evento</Label>
                  <Select value={newAlertType} onValueChange={(v: any) => setNewAlertType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low_stock">Estoque Baixo</SelectItem>
                      <SelectItem value="high_sales">Vendas Altas</SelectItem>
                      <SelectItem value="new_customer">Novo Cliente</SelectItem>
                      <SelectItem value="payment_received">Pagamento Recebido</SelectItem>
                      <SelectItem value="order_shipped">Pedido Enviado</SelectItem>
                      <SelectItem value="custom">Customizado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Canais de Notificação</Label>
                <div className="flex gap-4 mt-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="email-channel"
                      checked={newAlertChannels.includes("email")}
                      onCheckedChange={() => handleToggleChannel("email")}
                    />
                    <Label htmlFor="email-channel" className="flex items-center gap-2 cursor-pointer">
                      <Mail className="w-4 h-4" />
                      Email
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="sms-channel"
                      checked={newAlertChannels.includes("sms")}
                      onCheckedChange={() => handleToggleChannel("sms")}
                    />
                    <Label htmlFor="sms-channel" className="flex items-center gap-2 cursor-pointer">
                      <Phone className="w-4 h-4" />
                      SMS
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="whatsapp-channel"
                      checked={newAlertChannels.includes("whatsapp")}
                      onCheckedChange={() => handleToggleChannel("whatsapp")}
                    />
                    <Label htmlFor="whatsapp-channel" className="flex items-center gap-2 cursor-pointer">
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                    </Label>
                  </div>
                </div>
              </div>

              <div>
                <Label>Destinatários (separados por vírgula)</Label>
                <Input
                  placeholder="email@example.com, +5511999999999"
                  value={newAlertRecipients}
                  onChange={(e) => setNewAlertRecipients(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Limiar (opcional)</Label>
                  <Input
                    placeholder="ex: 10 unidades"
                    value={newAlertThreshold}
                    onChange={(e) => setNewAlertThreshold(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Horário de Envio (opcional)</Label>
                  <Input
                    type="time"
                    value={newAlertTime}
                    onChange={(e) => setNewAlertTime(e.target.value)}
                  />
                </div>
              </div>

              <Button
                onClick={handleCreateAlert}
                disabled={createAlertMutation.isPending}
                className="w-full"
              >
                <Plus className="w-4 h-4 mr-2" />
                Criar Alerta
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-2">
            <h3 className="font-semibold">Alertas Configurados</h3>
            {configLoading ? (
              <p className="text-muted-foreground">Carregando alertas...</p>
            ) : configurations && configurations.length > 0 ? (
              <div className="grid gap-2">
                {configurations.map((config) => (
                  <Card key={config.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-semibold">{config.name}</h4>
                          <p className="text-sm text-muted-foreground">{config.eventType}</p>
                          <div className="flex gap-2 mt-2">
                            {JSON.parse(config.notificationChannels).map((ch: string) => (
                              <span key={ch} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                {ch}
                              </span>
                            ))}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteAlertMutation?.mutate({ id: config.id })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">Nenhum alerta configurado</p>
            )}
          </div>
        </TabsContent>

        <TabsContent value="preferences" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Preferências de Notificação</CardTitle>
              <CardDescription>Configure como você deseja receber notificações</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {!prefLoading && preferences && (
                <>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Mail className="w-5 h-5" />
                        <div>
                          <p className="font-semibold">Notificações por Email</p>
                          <p className="text-sm text-muted-foreground">Receba alertas via email</p>
                        </div>
                      </div>
                      <Checkbox
                        checked={preferences.emailNotifications}
                        onCheckedChange={(checked) =>
                          updatePrefsMutation.mutate({
                            emailNotifications: checked as boolean,
                          })
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Phone className="w-5 h-5" />
                        <div>
                          <p className="font-semibold">Notificações por SMS</p>
                          <p className="text-sm text-muted-foreground">Receba alertas via SMS</p>
                        </div>
                      </div>
                      <Checkbox
                        checked={preferences.smsNotifications}
                        onCheckedChange={(checked) =>
                          updatePrefsMutation.mutate({
                            smsNotifications: checked as boolean,
                          })
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MessageCircle className="w-5 h-5" />
                        <div>
                          <p className="font-semibold">Notificações por WhatsApp</p>
                          <p className="text-sm text-muted-foreground">Receba alertas via WhatsApp</p>
                        </div>
                      </div>
                      <Checkbox
                        checked={preferences.whatsappNotifications}
                        onCheckedChange={(checked) =>
                          updatePrefsMutation.mutate({
                            whatsappNotifications: checked as boolean,
                          })
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="w-5 h-5" />
                        <div>
                          <p className="font-semibold">Notificações no Sistema</p>
                          <p className="text-sm text-muted-foreground">Receba alertas dentro do sistema</p>
                        </div>
                      </div>
                      <Checkbox
                        checked={preferences.inAppNotifications}
                        onCheckedChange={(checked) =>
                          updatePrefsMutation.mutate({
                            inAppNotifications: checked as boolean,
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="border-t pt-6 space-y-4">
                    <h4 className="font-semibold">Contatos</h4>
                    <div>
                      <Label>Email</Label>
                      <Input
                        type="email"
                        placeholder="seu@email.com"
                        defaultValue={preferences.emailAddress || ""}
                        onBlur={(e) =>
                          updatePrefsMutation.mutate({
                            emailAddress: e.currentTarget.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label>Telefone (SMS)</Label>
                      <Input
                        placeholder="+5511999999999"
                        defaultValue={preferences.phoneNumber || ""}
                        onBlur={(e) =>
                          updatePrefsMutation.mutate({
                            phoneNumber: e.currentTarget.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label>WhatsApp</Label>
                      <Input
                        placeholder="+5511999999999"
                        defaultValue={preferences.whatsappNumber || ""}
                        onBlur={(e) =>
                          updatePrefsMutation.mutate({
                            whatsappNumber: e.currentTarget.value,
                          })
                        }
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
