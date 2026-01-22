# Sistema de Gestão Comercial - TODO

## Fase 1: Estrutura do Banco de Dados
- [x] Definir schema de clientes
- [x] Definir schema de produtos
- [x] Definir schema de estoque
- [x] Definir schema de vendas
- [x] Definir schema de compras recorrentes
- [x] Definir schema de movimentação de mercadorias
- [x] Executar migrações do banco de dados

## Fase 2: Base Cadastral de Clientes
- [x] Criar interface de cadastro de clientes
- [x] Implementar listagem de clientes
- [x] Criar formulário de edição de clientes
- [ ] Adicionar histórico de transações por cliente
- [ ] Implementar busca e filtros de clientes

## Fase 3: Sistema de Estoque
- [x] Criar interface de cadastro de produtos
- [x] Implementar controle de estoque
- [x] Criar sistema de entrada de mercadorias
- [x] Criar sistema de saída de mercadorias
- [ ] Implementar alertas de estoque baixo
- [x] Adicionar histórico de movimentação

## Fase 4: Sistema de Vendas e Compras Recorrentes
- [x] Criar interface de vendas
- [x] Implementar cálculo automático de totais
- [x] Criar sistema de compras recorrentes
- [ ] Implementar agendamento automático
- [ ] Adicionar renovação automática de compras

## Fase 5: Dashboard e Relatórios
- [x] Criar dashboard principal
- [x] Implementar gráficos de vendas
- [ ] Adicionar visão geral de estoque
- [ ] Criar relatórios de movimentação
- [ ] Implementar relatórios de histórico de vendas

## Fase 6: Testes e Refinamento
- [ ] Testar fluxos completos
- [ ] Validar integrações
- [ ] Refinar UI/UX
- [ ] Otimizar performance
- [ ] Entregar sistema completo

## Fase 7: Sistema de Alertas de Estoque Baixo
- [x] Estender schema com tabela de alertas
- [x] Implementar detecção automática de estoque baixo
- [x] Criar interface de visualização de alertas
- [x] Integrar notificações do proprietário
- [x] Testar sistema de alertas completo

## Fase 8: Configuração de Estoque Mínimo Personalizado
- [x] Adicionar campo de estoque mínimo editável na interface de produtos
- [x] Criar procedimento tRPC para atualizar estoque mínimo
- [x] Implementar modal de configuração de estoque mínimo
- [x] Adicionar validações de estoque mínimo
- [x] Testar funcionalidade completa

## Fase 9: Sugestão Automática de Estoque Mínimo
- [x] Criar helpers de análise de histórico de vendas
- [x] Implementar cálculo de consumo médio mensal
- [x] Criar procedimento tRPC para sugerir estoque mínimo
- [x] Implementar interface de sugestões
- [x] Adicionar análise visual e recomendações
- [x] Testar funcionalidade completa

## Fase 10: Gestão de Múltiplos Usuários e Permissões (RBAC)
- [x] Estender schema com tabelas de papéis e permissões
- [x] Implementar tabela de auditoria de operações
- [x] Criar helpers de RBAC no backend
- [x] Implementar procedimentos tRPC para gerenciamento de usuários
- [x] Criar interface de gestão de usuários
- [x] Implementar página de auditoria com filtros
- [x] Testar sistema RBAC completo

## Fase 11: Notificações e Alertas Inteligentes
- [x] Estender schema com tabelas de notificações
- [x] Implementar tabela de configuração de alertas
- [x] Criar helpers de notificações no backend
- [x] Implementar procedimentos tRPC para alertas
- [x] Criar interface de configuração de alertas
- [x] Implementar página de histórico de notificações
- [ ] Testar sistema de notificações completo

## Fase 12: Emissão de Notas Fiscais Eletrônicas
- [x] Estender schema com tabelas de notas fiscais
- [x] Implementar helpers de emissão de NF no backend
- [x] Criar procedimentos tRPC para gerenciar notas fiscais
- [x] Desenvolver interface de emissão de notas fiscais
- [x] Implementar geração de PDF de NF
- [x] Integrar com sistema de vendas
- [x] Testar sistema de notas fiscais completo
