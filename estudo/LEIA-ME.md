# Material de estudo: Arquiteto de IA em 14 dias

Site estático (HTML + CSS + JavaScript, sem dependências e sem internet para funcionar).
Cada dia do plano intensivo tem uma página com teoria, exemplos, prática guiada, quiz e exercícios com gabarito.

## Como abrir

**Opção 1 (recomendada):** dê dois cliques em `iniciar.bat`. Ele sobe um servidor local em
`http://localhost:8765` e abre o navegador. Nada sai do seu computador.

**Opção 2:** abra `index.html` direto no navegador. Funciona, mas o armazenamento do progresso
pode ser menos confiável (principalmente no Firefox, que isola cada arquivo `file://`).

**Opção 3:** no terminal, dentro desta pasta: `python -m http.server 8765` e acesse `http://localhost:8765`.

## Por onde começar

1. `setup.html` (Antes de começar): contas, instalações, limites de custo. Faça antes do Dia 1.
2. `projeto.html` (O projeto): arquitetura, repositório e contratos entre os módulos.
3. `dia-01.html` até `dia-14.html`: um por dia, na ordem.
4. `glossario.html` e `recursos.html`: consulta.

## Progresso

Checkboxes, respostas de quiz e diários ficam no armazenamento local do navegador (`localStorage`,
prefixo `ia14:`). Use **Exportar progresso** na página inicial para guardar um backup em JSON.

## Estrutura

```
estudo/
├── index.html  setup.html  projeto.html  glossario.html  recursos.html
├── dia-01.html ... dia-14.html
├── css/estilo.css          estilo (tema claro/escuro)
├── js/app.js               menu, progresso, quiz, realce de código
├── js/manifesto.js         gerado: lista de dias e ids de tarefas/quizzes
├── ferramentas/
│   ├── gerar_manifesto.py  regenera js/manifesto.js
│   └── validar_site.py     confere estrutura, conteúdo mínimo, sintaxe Python e links
├── _modelo-dia.html        esqueleto com todos os componentes (para criar novas páginas)
└── iniciar.bat             servidor local + navegador
```

## Se você editar uma página

Depois de adicionar ou remover tarefas, quizzes ou exercícios, rode na pasta `estudo/`:

```
python ferramentas/gerar_manifesto.py
python ferramentas/validar_site.py
```

O primeiro atualiza o menu e a contagem de progresso. O segundo acusa tags não fechadas, ids
duplicados, links quebrados, blocos de código Python com erro de sintaxe e uso de APIs que os
modelos atuais rejeitam (`temperature`, `tool_choice` forçado, etc.).

Para criar uma página nova, copie `_modelo-dia.html`: ele mostra todos os componentes
(callouts, quiz, exercício com solução, checklist, código com botão de copiar).

## Observação sobre fatos que mudam

Preços, nomes de modelos, versões de bibliotecas e datas regulatórias (EU AI Act) mudam. O material
indica "confira" onde isso importa e aponta a fonte oficial. Em caso de dúvida, a documentação oficial vence.
