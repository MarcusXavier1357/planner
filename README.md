# Planner

Aplicação de planeamento de tarefas em formato Kanban, desenvolvida com Electron, React e SQLite.

## Funcionalidades

- **Planos e listas**: Criação de planos com listas (buckets) personalizáveis
- **Tarefas**: Tarefas com título, descrição, prioridade, data de vencimento e checklist
- **Aba Geral**: Vista agregada de todas as tarefas de todos os planos em 3 colunas fixas (Pendente, Em andamento, Concluído)
- **Drag-and-drop**: Arrastar tarefas entre listas e listas entre si
- **Iniciar com o Windows**: Opção para abrir a app automaticamente ao iniciar sessão
- **Modo escuro/claro**: Alternância de tema

## Tecnologias

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Radix UI
- **Backend**: Electron, better-sqlite3
- **Empacotamento**: electron-builder (instalador Windows NSIS)

## Instalação

### Pré-requisitos

- Node.js 18+
- npm

### Desenvolvimento

```bash
npm install
npm run electron:dev
```

### Build para Windows

```bash
npm run electron:build
```

O instalador e o executável são gerados em `release/`:
- `release/Planner Setup 0.0.0.exe` – instalador
- `release/win-unpacked/Planner.exe` – executável (portátil)

## Estrutura do projeto

```
├── electron/          # Processo principal (main, preload, repositórios)
├── src/               # Frontend React (Vite)
│   ├── components/    # Componentes UI reutilizáveis
│   ├── features/      # Board, planos, tarefas
│   └── shared/        # Tipos e utilitários
├── dist/              # Build do Vite (gerado)
├── dist-electron/     # Build do Electron (gerado)
└── release/           # Instaladores (gerado pelo electron-builder)
```

## Dados

A base de dados SQLite é guardada em:
- **Windows (instalado)**: `%APPDATA%/Planner/planner.db`
- **Desenvolvimento**: `planner.db` na raiz do projeto

## Licença

Private.
