import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertCircle, Plus, Trash2, Edit, Shield, Users } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";

const ROLES = [
  { id: "admin", label: "Administrador", description: "Acesso total ao sistema" },
  { id: "manager", label: "Gerente", description: "Gerencia vendas, estoque e clientes" },
  { id: "seller", label: "Vendedor", description: "Cria e gerencia vendas" },
  { id: "warehouse", label: "Estoquista", description: "Gerencia estoque e recebimento" },
];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: [
    "customers.create", "customers.read", "customers.update", "customers.delete",
    "products.create", "products.read", "products.update", "products.delete",
    "sales.create", "sales.read", "sales.update", "sales.delete",
    "stock.read", "stock.update",
    "users.manage", "audit.read",
  ],
  manager: [
    "customers.create", "customers.read", "customers.update",
    "products.read", "products.update",
    "sales.create", "sales.read", "sales.update",
    "stock.read", "stock.update",
    "audit.read",
  ],
  seller: [
    "customers.read",
    "products.read",
    "sales.create", "sales.read",
  ],
  warehouse: [
    "products.read",
    "stock.read", "stock.update",
  ],
};

export default function TeamManagement() {
  const [isOpen, setIsOpen] = useState(false);
  const [newMemberUserId, setNewMemberUserId] = useState("");
  const [newMemberDept, setNewMemberDept] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);

  const { data: teamMembers, refetch } = trpc.rbac.getTeamMembers.useQuery();
  const addMemberMutation = trpc.rbac.addTeamMember.useMutation();
  const removeMemberMutation = trpc.rbac.removeTeamMember.useMutation();
  const updateStatusMutation = trpc.rbac.updateTeamMemberStatus.useMutation();

  const handleAddMember = async () => {
    if (!newMemberUserId || selectedRoles.length === 0) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      await addMemberMutation.mutateAsync({
        userId: parseInt(newMemberUserId),
        department: newMemberDept || undefined,
        roles: selectedRoles as any,
      });
      toast.success("Membro adicionado com sucesso!");
      setIsOpen(false);
      setNewMemberUserId("");
      setNewMemberDept("");
      setSelectedRoles([]);
      refetch();
    } catch (error) {
      toast.error("Erro ao adicionar membro");
    }
  };

  const handleRemoveMember = async (userId: number) => {
    if (confirm("Tem certeza que deseja remover este membro?")) {
      try {
        await removeMemberMutation.mutateAsync({ userId });
        toast.success("Membro removido com sucesso!");
        refetch();
      } catch (error) {
        toast.error("Erro ao remover membro");
      }
    }
  };

  const handleUpdateStatus = async (userId: number, status: "active" | "inactive" | "suspended") => {
    try {
      await updateStatusMutation.mutateAsync({ userId, status });
      toast.success("Status atualizado com sucesso!");
      refetch();
    } catch (error) {
      toast.error("Erro ao atualizar status");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "inactive":
        return "bg-gray-100 text-gray-800";
      case "suspended":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestão de Equipe</h1>
          <p className="text-muted-foreground mt-2">Gerencie membros da equipe e suas permissões</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Membro
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Novo Membro</DialogTitle>
              <DialogDescription>
                Configure o novo membro da equipe e suas permissões
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="userId">ID do Usuário</Label>
                <Input
                  id="userId"
                  type="number"
                  placeholder="ID do usuário"
                  value={newMemberUserId}
                  onChange={(e) => setNewMemberUserId(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="department">Departamento</Label>
                <Input
                  id="department"
                  placeholder="Ex: Vendas, Estoque, etc"
                  value={newMemberDept}
                  onChange={(e) => setNewMemberDept(e.target.value)}
                />
              </div>

              <div>
                <Label>Papéis</Label>
                <div className="space-y-2 mt-2">
                  {ROLES.map((role) => (
                    <div key={role.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={role.id}
                        checked={selectedRoles.includes(role.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedRoles([...selectedRoles, role.id]);
                          } else {
                            setSelectedRoles(selectedRoles.filter(r => r !== role.id));
                          }
                        }}
                      />
                      <div className="flex-1">
                        <label htmlFor={role.id} className="text-sm font-medium cursor-pointer">
                          {role.label}
                        </label>
                        <p className="text-xs text-muted-foreground">{role.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <Button
                onClick={handleAddMember}
                disabled={addMemberMutation.isPending}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                Adicionar Membro
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {!teamMembers || teamMembers.length === 0 ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Nenhum membro</AlertTitle>
          <AlertDescription>
            Você ainda não adicionou nenhum membro à sua equipe. Clique em "Adicionar Membro" para começar.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total de Membros</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{teamMembers.length}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Ativos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {teamMembers.filter(m => m.status === "active").length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Inativos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-gray-600">
                  {teamMembers.filter(m => m.status === "inactive").length}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Suspensos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {teamMembers.filter(m => m.status === "suspended").length}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Team Members Table */}
          <Card>
            <CardHeader>
              <CardTitle>Membros da Equipe</CardTitle>
              <CardDescription>
                Gerencie os membros da sua equipe, papéis e permissões
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID do Usuário</TableHead>
                      <TableHead>Departamento</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Data de Entrada</TableHead>
                      <TableHead>Última Atividade</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {teamMembers.map((member) => (
                      <TableRow key={member.id}>
                        <TableCell className="font-medium">#{member.userId}</TableCell>
                        <TableCell>{member.department || "-"}</TableCell>
                        <TableCell>
                          <Select
                            value={member.status}
                            onValueChange={(value) =>
                              handleUpdateStatus(member.userId, value as any)
                            }
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Ativo</SelectItem>
                              <SelectItem value="inactive">Inativo</SelectItem>
                              <SelectItem value="suspended">Suspenso</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell className="text-sm">
                          {new Date(member.joinedAt).toLocaleDateString("pt-BR")}
                        </TableCell>
                        <TableCell className="text-sm">
                          {member.lastActive
                            ? new Date(member.lastActive).toLocaleDateString("pt-BR")
                            : "Nunca"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleRemoveMember(member.userId)}
                            disabled={removeMemberMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Roles & Permissions Reference */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Papéis e Permissões
              </CardTitle>
              <CardDescription>
                Referência de papéis disponíveis e suas permissões
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ROLES.map((role) => (
                  <div key={role.id} className="p-4 border rounded-lg">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Shield className="w-4 h-4" />
                      {role.label}
                    </h3>
                    <p className="text-sm text-muted-foreground mt-1 mb-3">{role.description}</p>
                    <div className="space-y-1">
                      {ROLE_PERMISSIONS[role.id]?.map((perm) => (
                        <div key={perm} className="text-xs flex items-center gap-2">
                          <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
                          {perm}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
