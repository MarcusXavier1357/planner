1. Plano (Plan)

O que é:
É o container principal. No Planner, tudo existe dentro de um plano.

Função conceitual:

Representa um contexto de trabalho

Ex.: “Trabalho”, “Vida pessoal”, “Estudos”, “Projeto X”

Na sua implementação:

Entidade de mais alto nível

Deve agrupar buckets, tarefas e metadados

Normalmente possui:

id

nome

descrição

data_criação

2. Buckets (Colunas / Listas)

O que é:
São as colunas do quadro Kanban.

Função conceitual:

Organizar tarefas por estado, categoria ou fase

Ex.: “A fazer”, “Em andamento”, “Concluído”

Ou: “Financeiro”, “Pessoal”, “Estudos”

Características importantes:

Uma tarefa pertence a um bucket por vez

A ordem dos buckets importa (fluxo visual)

Na sua implementação:

Entidade intermediária

Campos típicos:

id

plan_id

nome

ordem

3. Tarefa (Task)

O que é:
É o núcleo do sistema. Tudo gira em torno da tarefa.

Função conceitual:

Unidade mínima de trabalho

Algo que pode ser iniciado, acompanhado e concluído

Elementos essenciais no Planner:

Título

Status (implícito pelo bucket)

Data de início

Data de vencimento

Progresso (não iniciado / em andamento / concluído)

Na sua implementação (mínimo viável):

Task
- id
- bucket_id
- titulo
- descricao
- status
- data_inicio
- data_vencimento
- concluida (bool)

4. Progresso (Progress)

O que é:
No Planner, o progresso não é percentual — é estado discreto.

Estados padrão:

Não iniciado

Em andamento

Concluído

Função conceitual:

Permite filtros e visualizações rápidas

Evita microgerenciamento

Na sua implementação:

Enum simples

Pode ser derivado automaticamente:

Se concluida = true → concluído

Se data_inicio < hoje → em andamento

5. Datas (Scheduling)

O que é:
Planner trabalha fortemente com tempo, mas sem complexidade excessiva.

Tipos de data:

Data de início

Data de vencimento

Função conceitual:

Permitir visão de:

O que está atrasado

O que vence hoje

O que vem depois

Na sua implementação:

Datas devem ser indexáveis

Importantes para filtros e alertas

6. Etiquetas (Labels)

O que é:
São tags coloridas configuráveis por plano.

Função conceitual:

Classificação transversal

Ex.: “Urgente”, “Baixa energia”, “Rápido”

Importante:
Uma tarefa pode ter várias etiquetas.

Na sua implementação:

Relação N:N

Task_Label
- task_id
- label_id

7. Checklist (Subtarefas)

O que é:
Lista de itens dentro de uma tarefa.

Função conceitual:

Quebrar tarefas grandes

Gerar sensação de progresso

Características:

Cada item pode ser marcado como feito

Não vira tarefa independente

Na sua implementação:

ChecklistItem
- id
- task_id
- titulo
- concluido

8. Anotações / Descrição

O que é:
Campo livre para contexto.

Função conceitual:

Guardar decisões, links, observações

Evitar dependência de memória

Na sua implementação:

Texto longo

Pode evoluir para Markdown depois

9. Visualizações (Views)

O que é:
O Planner muda a forma de enxergar os mesmos dados.

Principais visões:

Quadro (Kanban)

Lista

Agenda (por datas)

Gráficos (status, atrasos)

Função conceitual:

A visualização não muda os dados

Só muda o recorte

Na sua implementação:

Views = queries + ordenação + filtros

Ex.:

WHERE concluida = false

ORDER BY data_vencimento

10. Filtros

O que é:
Camada de refinamento.

Exemplos:

Por status

Por data

Por etiqueta

Função conceitual:

Reduz carga cognitiva

Mostra só o que importa agora

Arquitetura mental do Planner (resumo)
Plano
 ├── Buckets
 │    ├── Tarefas
 │    │    ├── Checklist
 │    │    ├── Etiquetas
 │    │    └── Datas
 │
 └── Visualizações (derivadas)
