# Plano Intensivo: 14 dias de Arquitetura de IA

Criado em 06/12/2026 · 14 dias seguidos · Começando na segunda 07/12, termina no domingo 20/12

---

## O que estas 2 semanas entregam (e o que não entregam)

**Entregam:**
- Uma visão completa das camadas de um sistema de IA: modelo, dados, ferramentas, avaliação, segurança, operação, nuvem e governança.
- **Um projeto de portfólio de ponta a ponta**, construído camada por camada ao longo dos 14 dias.
- Um documento de arquitetura profissional (C4, ADRs, custos, riscos e EU AI Act).
- Vocabulário e raciocínio para conversas técnicas e entrevistas.

**Não entregam:** profundidade em engenharia de software e em ML, nem experiência em produção, que é o que de fato dá o título de arquiteto. Depois do intensivo, volte ao [plano de 12 meses](PLANO_DE_ESTUDOS.md): as fases 3 a 7 viram aprofundamento, e as fases 1 e 2 continuam necessárias.

---

## O projeto: Assistente Analítico com IA

Um único sistema que cresce a cada dia, sobre o dataset público `bigquery-public-data.thelook_ecommerce` (e-commerce fictício, gratuito no BigQuery):

```
Usuário ──► API (FastAPI, Cloud Run)
              │
              ├─► LLM ──► ferramentas:
              │            ├─ executar_sql_seguro ──► BigQuery
              │            ├─ buscar_definicoes  ──► RAG (glossário + schema)
              │            └─ detectar_anomalia  ──► modelo clássico
              │
              ├─► Servidor MCP (as mesmas ferramentas para clientes externos)
              ├─► Tracing e custos (Langfuse)
              └─► Evals no CI (GitHub Actions)
```

**Stack fixa** (não troque durante as 2 semanas):

| Camada | Escolha |
|---|---|
| Linguagem | Python 3.12+ com `uv` |
| API | FastAPI + Pydantic |
| LLM | **Um** provedor (Claude, Gemini ou GPT): um modelo grande e um pequeno |
| Dados | BigQuery (você já domina) |
| Busca vetorial | pgvector no Docker ou busca vetorial do BigQuery |
| Observabilidade | Langfuse |
| CI e deploy | GitHub Actions + Cloud Run |

---

## Carga horária

| Dias | Núcleo (obrigatório) | Extra (opcional) |
|---|---|---|
| Segunda a sexta | ~4 h | +1 a 2 h |
| Sábado e domingo | ~5h30 a 6 h | Recuperar atrasos |

Total: cerca de **60 horas** de núcleo.

---

## Semana 1 · Fundamentos e construção

### Dia 1 (seg 07/12) · Panorama e primeira chamada a um LLM

- **Teoria (1h30):** vídeo *Intro to Large Language Models* (Andrej Karpathy, YouTube) e a seção 2 do [plano de 12 meses](PLANO_DE_ESTUDOS.md). Conceitos: token, janela de contexto, temperatura, alucinação, custo por token.
- **Setup (1h):** `uv`, Git, Docker, repositório `assistente-analitico-ia` no GitHub, chave de API com **limite de gastos** e projeto no GCP com **alerta de orçamento**.
- **Prática (1h30):** um script que chama o LLM e mede tokens de entrada e saída, latência e custo. Rode a mesma tarefa com 3 temperaturas e com os 2 modelos (grande e pequeno), e compare.
- **Extra:** *AI Engineering* (Chip Huyen), capítulos 1 e 2.
- ✅ **Ao fim do dia:** você explica o que é um token e estima o custo de 1.000 chamadas.

### Dia 2 (ter 08/12) · Python para aplicações de IA

- **Teoria (1h):** o mínimo de `async/await`, type hints e Pydantic.
- **Prática (3h):** uma API FastAPI com o endpoint `/perguntar`, que chama o LLM e devolve **saída estruturada** validada pelo Pydantic (por exemplo, extrair `{métrica, período, filtros}` de uma pergunta). Testes com `pytest`, usando um mock do LLM, e um Dockerfile.
- **Extra:** streaming da resposta e retries com backoff.
- ✅ **Ao fim do dia:** a API roda em container e os testes passam.

### Dia 3 (qua 09/12) · Prompts, contexto e tool use: text-to-SQL v1

- **Teoria (1h):** guia de prompt engineering e documentação de tool use do seu provedor.
- **Prática (3h):**
  - Conectar ao BigQuery (`thelook_ecommerce`).
  - Criar a ferramenta `executar_sql_seguro` com proteções: só `SELECT`, dry-run para estimar os bytes lidos, `LIMIT` obrigatório e conta de serviço somente leitura.
  - **Escrever o loop de tool calling à mão**, sem framework: pergunta → SQL → execução → resposta explicada.
- **Extra:** *AI Engineering*, capítulo 5 (prompt engineering).
- ✅ **Ao fim do dia:** você pergunta "qual categoria teve a maior receita no último trimestre?" e recebe a resposta certa, junto com o SQL usado.

### Dia 4 (qui 10/12) · Avaliação: o dia mais importante

- **Teoria (1h30):** *AI Engineering*, capítulos 3 e 4 (leitura dinâmica). Conceitos: golden dataset, comparação por resultado da execução (e não pelo texto do SQL), LLM-as-judge e seus vieses.
- **Prática (2h30):** escrever 30 perguntas com o SQL de referência e um script de avaliação que compara os **resultados** das consultas e gera a taxa de acerto por tipo de pergunta. Melhore o prompt 3 vezes, medindo cada versão.
- **Extra:** um dashboard das métricas de avaliação no Power BI ou no Looker Studio.
- ✅ **Ao fim do dia:** você tem um número (por exemplo, de 63% para 78%) e sabe explicar por que ele melhorou.

### Dia 5 (sex 11/12) · Embeddings e RAG básico

- **Teoria (1h):** embeddings, similaridade de cosseno, chunking e bancos vetoriais (pgvector, BigQuery, Qdrant): quando usar cada um.
- **Prática (3h):** escrever um **glossário de negócio** em Markdown, com definições como "receita líquida", "cliente ativo" e "ticket médio" e as regras de negócio. Indexar com embeddings e criar a ferramenta `buscar_definicoes`, que o assistente consulta antes de gerar o SQL. Rodar de novo os evals do dia 4.
- ✅ **Ao fim do dia:** você mostra com números se o RAG melhorou ou piorou o assistente.

### Dia 6 (sáb 12/12) · RAG avançado (dia longo)

- **Teoria (1h30):** busca híbrida (BM25 + vetorial), reranking, o artigo *Introducing Contextual Retrieval* (Anthropic), métricas de recuperação (recall@k, MRR) e fidelidade às fontes. *AI Engineering*, capítulo 6 (parte de RAG).
- **Prática (4h):**
  - Adicionar a documentação do schema (descrição de tabelas e colunas) como segunda fonte.
  - Implementar busca híbrida e reranking.
  - Avaliar a **recuperação** separadamente da **resposta**.
  - Criar perguntas "pegadinha", sem resposta nos dados: o assistente deve dizer que não sabe.
- ✅ **Ao fim do dia:** diante de um erro, você sabe dizer se ele veio da recuperação ou da geração.

### Dia 7 (dom 13/12) · Consolidação e ML clássico

- **Revisão (2h):** atualizar o README, desenhar a arquitetura até aqui e recuperar o que atrasou.
- **ML essencial (2h):** Google Machine Learning Crash Course, módulos de regressão, classificação e métricas. Quando um modelo clássico ganha de um LLM.
- **Prática (1h30):** detecção de anomalias na receita diária (z-score ou `IsolationForest` do scikit-learn). Ela vira uma ferramenta do agente amanhã.
- **Opcional:** post no LinkedIn sobre a semana 1.
- ✅ **Ao fim do dia:** você explica quando usaria um modelo clássico em vez de um LLM.

---

## Semana 2 · Agentes, produção e arquitetura

### Dia 8 (seg 14/12) · Agentes

- **Teoria (1h30):** *Building effective agents* e *Writing effective tools for agents* (Anthropic); *AI Engineering*, capítulo 6 (parte de agentes).
- **Prática (3h):** um **agente investigador de KPIs**. Ele recebe "por que a receita caiu na semana X?", usa as ferramentas `detectar_anomalia`, `executar_sql_seguro` e `buscar_definicoes`, respeita limites de iterações e de custo, registra cada passo e entrega um relatório.
  - Implemente primeiro como **workflow fixo**, depois como **agente**, e compare qualidade, custo e previsibilidade.
- **Extra:** refazer com um framework (LangGraph, Claude Agent SDK ou Google ADK) e comparar com o seu loop manual.
- ✅ **Ao fim do dia:** você justifica com dados a escolha entre workflow e agente para esse caso.

### Dia 9 (ter 15/12) · MCP (Model Context Protocol)

- **Teoria (1h):** a arquitetura do MCP (host, cliente, servidor; tools, resources, prompts), o quickstart oficial em modelcontextprotocol.io e os riscos (ferramentas maliciosas, permissões excessivas).
- **Prática (3h):** um servidor MCP em Python (SDK oficial) com `listar_tabelas`, `descrever_tabela`, `buscar_definicoes` e `executar_sql_seguro`. Conecte-o ao Claude Code ou a outro cliente MCP e consulte o data warehouse conversando. Você já usa servidores MCP; agora constrói um.
- ✅ **Ao fim do dia:** as mesmas ferramentas atendem o seu agente e um cliente MCP externo.

### Dia 10 (qua 16/12) · Segurança e guardrails

- **Teoria (1h30):** *OWASP Top 10 for LLM Applications*; prompt injection direta e indireta (por exemplo, uma instrução maliciosa escondida num documento do RAG); princípio do menor privilégio.
- **Prática (2h30):** **red teaming do seu próprio sistema**. Tente fazer o assistente:
  1. executar `DELETE` ou `DROP`;
  2. ler uma tabela proibida;
  3. revelar o system prompt;
  4. rodar uma consulta caríssima;
  5. obedecer a uma instrução escondida no glossário.
  - Corrija cada falha, registre tudo num relatório e adicione detecção de dados pessoais (PII) nas respostas.
- ✅ **Ao fim do dia:** um relatório de segurança com pelo menos 10 ataques, o resultado de cada um e a correção aplicada.

### Dia 11 (qui 17/12) · LLMOps: observabilidade, custo e CI

- **Teoria (1h):** tracing (OpenTelemetry, Langfuse), métricas (latência p50 e p95, custo por requisição, taxa de erro), caching, fallback e roteamento de modelos. *AI Engineering*, capítulos 9 e 10 (leitura dinâmica).
- **Prática (3h):**
  - Instrumentar o sistema com o Langfuse (auto-hospedado no Docker ou no plano gratuito).
  - **Roteamento:** modelo pequeno para perguntas simples, modelo grande para as complexas. Medir custo e qualidade de cada opção.
  - Ativar prompt caching.
  - **Evals no GitHub Actions** a cada pull request, bloqueando o merge se a taxa de acerto cair.
- ✅ **Ao fim do dia:** você sabe quanto custa cada requisição, e o CI barra regressões.

### Dia 12 (sex 18/12) · Deploy na nuvem

- **Teoria (1h):** Cloud Run, Secret Manager e contas de serviço; Vertex AI, Bedrock e Azure AI Foundry comparados; quando auto-hospedar um modelo (vLLM) em vez de usar uma API; Terraform em 30 minutos (só os conceitos).
- **Prática (3h):** deploy da API no Cloud Run, com segredos no Secret Manager, conta de serviço somente leitura no BigQuery, autenticação no endpoint e alerta de orçamento.
- **Extra:** escrever o deploy em Terraform.
- ✅ **Ao fim do dia:** o assistente está no ar numa URL autenticada.

### Dia 13 (sáb 19/12) · Arquitetura e governança (dia longo)

- **Teoria (2h):** o modelo C4 (c4model.com), ADRs (*Architecture Decision Records*), Google Cloud Architecture Framework (perspectiva de IA e ML, leitura dinâmica), EU AI Act (níveis de risco e obrigações) e GDPR aplicado a LLMs (dados pessoais em prompts, retenção, DPIA).
- **Prática (4h):** o **documento de arquitetura** do projeto:
  1. contexto e requisitos;
  2. diagramas C4, níveis 1 a 3;
  3. 5 ADRs: provedor e modelo, RAG ou fine-tuning, workflow ou agente, banco vetorial, hospedagem;
  4. estratégia de avaliação (dia 4);
  5. modelo de ameaças (dia 10);
  6. custo estimado para 100, 1.000 e 10.000 perguntas por dia (dia 11);
  7. classificação de risco no EU AI Act;
  8. plano de rollout.
- ✅ **Ao fim do dia:** o documento de arquitetura está pronto.

### Dia 14 (dom 20/12) · System design e fechamento

- **System design (2h):** dois exercícios em voz alta, cronometrados em 45 minutos cada:
  - (a) um assistente interno para 5.000 funcionários, com documentos sensíveis de RH;
  - (b) classificar 1 milhão de tickets de suporte por dia. Pergunta-chave: um LLM é mesmo a melhor escolha aqui?
- **Portfólio (2h):** README final com a arquitetura, os resultados dos evals, os custos e o que você aprendeu, mais um vídeo de demonstração de 3 minutos.
- **Retrospectiva (1h):** quais fases do plano de 12 meses você cobriu, quais lacunas ficaram e qual é o próximo passo.
- **Post no LinkedIn** apresentando o projeto.
- ✅ **Ao fim do dia:** o projeto está publicado e você tem um plano para continuar.

---

## Regras do intensivo

1. **Escreva à mão as partes centrais:** o loop de tool calling, o script de avaliação e o servidor MCP. Use assistentes de código para boilerplate, testes e revisão, não para pensar por você.
2. **Travou por 45 minutos?** Simplifique, peça ajuda ou anote o problema e resolva no dia 7.
3. **Commit todo dia** e 5 linhas num `DIARIO.md`: o que aprendi, onde travei, o que fica para amanhã.
4. **Controle de custos:** limite de gastos no provedor de LLM, alerta de orçamento no GCP, modelo pequeno nos evals e dry-run antes de cada consulta.
5. **Durma 7 horas.** O sono consolida o aprendizado. Intensivo não é virar a noite.
6. **Não troque de stack no meio.** A tentação de testar o framework da moda é o maior ladrão de tempo.

---

## Checklist

- [ ] Dia 1: primeira chamada ao LLM, com custo medido
- [ ] Dia 2: API FastAPI com saída estruturada, testes e Docker
- [ ] Dia 3: text-to-SQL v1 com SQL protegido
- [ ] Dia 4: 30 perguntas de avaliação e taxa de acerto medida
- [ ] Dia 5: RAG do glossário com impacto medido
- [ ] Dia 6: busca híbrida, reranking e avaliação da recuperação
- [ ] Dia 7: revisão feita e detecção de anomalias pronta
- [ ] Dia 8: agente investigador comparado com workflow
- [ ] Dia 9: servidor MCP funcionando num cliente externo
- [ ] Dia 10: relatório de red teaming com 10 ataques
- [ ] Dia 11: tracing, roteamento de modelos e evals no CI
- [ ] Dia 12: deploy no Cloud Run
- [ ] Dia 13: documento de arquitetura
- [ ] Dia 14: system design, README, demo e post
