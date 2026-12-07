# Plano de Estudos: de Analytics Engineer a Arquiteto de IA

Criado em 06/12/2026 · Duração: 12 meses + trilha contínua · Ritmo: ~10 h/semana

---

## 1. Ponto de partida

**Perfil de partida assumido** (analytics engineer com experiência em dados, e a vantagem que isso dá sobre a maioria dos candidatos a AI Engineer):

- Vários anos em dados: pipelines ETL/ELT, modelagem em BigQuery/SQL, GCP, governança e qualidade de dados. Sistemas de IA em produção são, em grande parte, problemas de dados.
- Experiência com sistemas críticos e com stakeholders: pipelines e dashboards em produção, usados por times de negócio que não toleram indisponibilidade.
- Se você vem de engenharia ou automação industrial: a cabeça de quem constrói sistemas que rodam sozinhos, falham de forma visível e são fáceis de consertar. É exatamente isso que se espera de um sistema com LLM em produção.

**Lacunas a fechar:**

1. Engenharia de software: Python de produção, testes, APIs, containers, CI/CD.
2. Fundamentos de ML e de LLMs.
3. Padrões de aplicações com IA: RAG, agentes, avaliação, observabilidade, segurança.
4. Arquitetura de sistemas e de nuvem: trade-offs, custo, escalabilidade, documentação de decisões.
5. Governança de IA: EU AI Act e GDPR, obrigatórios na UE.

**Posicionamento recomendado:** *Data & AI Architect*. Em vez de competir com quem vem de ML puro, junte arquitetura de dados (seu ponto forte) com arquitetura de IA. A maioria dos projetos de IA nas empresas falha por causa dos dados, não do modelo.

---

## 2. O que faz um Arquiteto de IA

Ele desenha como a IA entra nos sistemas e nos processos de negócio:

- decide entre ML clássico, LLM ou nenhum dos dois;
- define a arquitetura: modelos, dados, integrações, segurança, avaliação e custo;
- garante que o sistema funcione em produção com qualidade mensurável;
- responde por riscos, privacidade e conformidade;
- explica e defende as decisões para o time técnico e para a diretoria.

Ele não precisa treinar modelos do zero, mas precisa entender cada camada o bastante para tomar decisões e defendê-las.

> **Expectativa realista:** "Arquiteto" costuma ser um cargo sênior que exige ter entregado sistemas em produção. Este plano leva você ao nível de **AI Engineer com portfólio forte em 12 meses**. O título de arquiteto vem depois de 1 a 3 anos aplicando isso em projetos reais. O atalho mais curto é levar IA para o seu trabalho atual (ver seção 5).

---

## 3. Visão geral

| Fase | Período | Tema | Entregável |
|---|---|---|---|
| 0 | Semanas 1–2 | Setup e diagnóstico | Ambiente pronto, repositório no GitHub |
| 1 | Meses 1–2 | Engenharia de software com Python | API FastAPI testada, em container, com CI |
| 2 | Mês 3 | Fundamentos de ML | Modelo preditivo servido pela API |
| 3 | Meses 4–5 | LLMs na prática | **Projeto 1:** assistente text-to-SQL sobre BigQuery |
| 4 | Meses 6–7 | RAG e dados para IA | **Projeto 2:** RAG com avaliação e dashboard de qualidade |
| 5 | Meses 8–9 | Agentes e integração (MCP) | **Projeto 3:** agente de KPIs com servidor MCP |
| 6 | Meses 10–11 | LLMOps: produção, avaliação, segurança | Projetos 1 a 3 com evals, tracing, CI/CD e deploy |
| 7 | Mês 12 | Arquitetura, nuvem e governança | **Projeto final** + documento de arquitetura + certificação |

Regra de ouro: **70% prática, 30% teoria.** Curso sem projeto não conta.

---

## 4. Fases em detalhe

### Fase 0 · Setup e diagnóstico (semanas 1–2)

- Instalar: Python 3.12+ com `uv`, VS Code, Git, Docker Desktop (com WSL2 no Windows), conta no GitHub, conta no GCP (camada gratuita ou créditos) e chave de API de pelo menos um provedor de LLM.
- Diagnóstico: resolver 10 a 15 exercícios de Python intermediário (por exemplo, no exercism.org) para medir o seu nível real.
- Criar o repositório `ai-architecture-journey` com um diário de estudos: um README com o que aprendeu em cada semana.

**Critério de saída:** ambiente funcionando e primeiro commit publicado.

---

### Fase 1 · Engenharia de software com Python (meses 1–2)

**Por quê:** BI e SQL não preparam para escrever serviços. Esta é a sua maior lacuna e a base de todo o resto.

**Conteúdo:**
- Python além de scripts: type hints, Pydantic, classes e dataclasses, módulos e pacotes, tratamento de erros, logging e `async/await` (essencial para chamar LLMs).
- Qualidade de código: `pytest`, `ruff`, `mypy` ou `pyright`, `pre-commit`.
- Git no dia a dia: branches, pull requests, code review.
- APIs: HTTP, REST, FastAPI e autenticação (API keys; OAuth em nível conceitual).
- Docker: Dockerfile, `docker compose`, imagens enxutas.
- Linux e shell básicos.
- Bancos além do analítico: PostgreSQL (OLTP) e Redis (cache e filas).

**Recursos:**
- *Python Fluente* (Luciano Ramalho, 2ª ed.): capítulos selecionados sobre modelo de dados, funções, classes e concorrência.
- Tutorial oficial do FastAPI.
- *The Missing Semester of Your CS Education* (MIT, gratuito): shell, Git e ferramentas.
- Tutorial "Get started" da documentação do Docker.
- Aproveite as disciplinas da faculdade de ADS (engenharia de software, banco de dados) para reforçar esta fase.

**Prática:** uma API em FastAPI que expõe KPIs a partir de dados públicos (por exemplo, dados abertos do governo) guardados no Postgres, com testes, Docker e GitHub Actions rodando os testes a cada push.

**Critério de saída:** você cria, testa e containeriza uma API do zero sem seguir tutorial passo a passo.

---

### Fase 2 · Fundamentos de ML (mês 3)

**Por quê:** o arquiteto precisa saber quando um modelo clássico, mais barato e previsível, resolve melhor que um LLM. Previsão de demanda, classificação e detecção de anomalias raramente precisam de LLM.

**Conteúdo:**
- Matemática na medida: vetores e produto escalar (a base dos embeddings), probabilidade, estatística e a intuição do gradiente.
- Aprendizado supervisionado e não supervisionado: regressão, árvores, gradient boosting (XGBoost/LightGBM), clustering.
- Validação: divisão treino/teste, validação cruzada, vazamento de dados (*data leakage*), métricas (precision, recall, F1, AUC, MAE, RMSE).
- Redes neurais e transformers em nível conceitual.

**Recursos:**
- Google Machine Learning Crash Course (gratuito).
- *Hands-On Machine Learning* (Aurélien Géron): parte 1.
- 3Blue1Brown no YouTube: séries *Essence of Linear Algebra* e *Neural Networks*.
- StatQuest no YouTube, para estatística e ML.

**Prática:** um modelo de previsão ou de detecção de anomalias com dados tabulares de negócio (por exemplo, vendas, de um dataset público). Compare com uma baseline simples e sirva o modelo pela API da fase 1.

**Critério de saída:** você explica a alguém de negócio por que o modelo é melhor que a baseline e em que situações ele vai errar.

---

### Fase 3 · LLMs na prática (meses 4–5)

**Conteúdo:**
- Como LLMs funcionam: tokens, embeddings, atenção, janela de contexto, temperatura e amostragem, e por que alucinam.
- Panorama de modelos: proprietários (Claude, GPT, Gemini) e abertos (Llama, Qwen, Mistral e outros). Critérios de escolha: qualidade, latência, custo por token, tamanho de contexto, privacidade e hospedagem.
- Engenharia de prompt e de contexto: instruções de sistema, exemplos (*few-shot*), saídas estruturadas com JSON Schema.
- Tool use / function calling.
- Custo e latência: contagem de tokens, prompt caching, streaming, processamento em lote e roteamento entre modelos.
- Acesso por API direta e pela nuvem (Vertex AI no GCP, Bedrock na AWS, Azure AI Foundry).

**Recursos:**
- Andrej Karpathy no YouTube: *Intro to Large Language Models* e *Deep Dive into LLMs like ChatGPT*.
- Cursos gratuitos da Anthropic Academy (API do Claude, MCP) e short courses da DeepLearning.AI.
- Guias de engenharia de prompt na documentação dos provedores (Anthropic, OpenAI, Google).
- 📘 ***AI Engineering*** **(Chip Huyen, 2025): o livro-base da trilha.** Leia em paralelo às fases 3 a 6.
- Opcional, para ir fundo: *Build a Large Language Model (From Scratch)* (Sebastian Raschka).

**Projeto 1: "Pergunte aos seus dados", um assistente text-to-SQL sobre BigQuery**
- Recebe uma pergunta em linguagem natural e usa o schema e uma camada semântica (definições de métricas) para gerar o SQL.
- Valida antes de executar: só `SELECT`, dry-run no BigQuery para estimar custo, limite de linhas.
- Executa a consulta e explica o resultado em linguagem simples.
- **Por que este projeto:** junta o seu diferencial (modelagem e semântica de dados) com IA. É um caso de uso que as empresas querem de verdade, e expõe os problemas reais: alucinação, segurança e custo.

**Critério de saída:** o assistente acerta pelo menos 80% de um conjunto de 30 a 50 perguntas de teste escritas por você (com o SQL esperado), e você sabe explicar por que errou nas outras.

---

### Fase 4 · RAG e dados para IA (meses 6–7)

**Conteúdo:**
- Embeddings, similaridade e busca vetorial; índices como HNSW em nível conceitual.
- Bancos vetoriais e seus trade-offs: pgvector (Postgres), busca vetorial do BigQuery, Qdrant, Pinecone, Weaviate.
- Pipeline de ingestão: parsing de PDF e HTML, chunking, metadados, atualização incremental e deduplicação. É ETL, a sua especialidade.
- Recuperação avançada: busca híbrida (BM25 + vetorial), reranking, reescrita de consultas, *contextual retrieval* e filtros por metadados e permissões (cada usuário só vê os documentos que pode ver).
- Quando **não** usar RAG: contexto longo, fine-tuning ou busca tradicional.
- Avaliação de RAG: qualidade da recuperação (recall@k, MRR), fidelidade às fontes (*groundedness*), relevância da resposta, conjuntos de teste "dourados" e LLM-as-judge calibrado com avaliação humana.

**Recursos:**
- Capítulos de RAG e avaliação do *AI Engineering*.
- Artigo da Anthropic *Introducing Contextual Retrieval*.
- Documentação do pgvector e de um framework de avaliação (Ragas ou equivalente).

**Projeto 2: RAG sobre documentação técnica**
- Fonte: documentação pública, por exemplo manuais de CLPs e IHMs publicados pelos fabricantes ou a documentação do BigQuery.
- Respostas com citação das fontes.
- Avaliação automatizada a cada mudança no pipeline.
- Dashboard de qualidade no Power BI ou no Looker Studio, mostrando as métricas por versão do pipeline. Use o seu ponto forte para se destacar.

**Critério de saída:** você mostra, com números, se uma mudança (por exemplo, adicionar reranking) melhorou ou piorou o sistema.

---

### Fase 5 · Agentes e integração (meses 8–9)

**Conteúdo:**
- Workflows ou agentes: encadeamento de prompts, roteamento, paralelização, orquestrador com trabalhadores, avaliador-otimizador. Agente autônomo só quando for realmente necessário.
- Design de ferramentas: nomes e descrições claros, mensagens de erro úteis, idempotência, permissões mínimas.
- **Model Context Protocol (MCP):** servidores, clientes, tools, resources e prompts, e a segurança de servidores MCP. Se você já usa servidores MCP, agora vai entender e projetar a arquitetura deles.
- Memória e estado, human-in-the-loop, aprovação de ações sensíveis, limites de custo e de iterações.
- Multiagentes: quando compensam e quando são só complexidade a mais.
- Frameworks: LangGraph, Claude Agent SDK, OpenAI Agents SDK, Google ADK. Aprenda um a fundo e entenda os conceitos que todos compartilham.
- Interoperabilidade entre agentes (protocolo A2A) em nível conceitual.

**Recursos:**
- 📌 *Building effective agents* (Anthropic): leitura obrigatória.
- *Writing effective tools for agents* (Anthropic).
- Especificação e tutoriais oficiais em modelcontextprotocol.io.
- Curso de MCP da Anthropic Academy e cursos de agentes da DeepLearning.AI.

**Projeto 3: agente de monitoramento de KPIs**
- Um servidor MCP que expõe o seu data warehouse: consultas seguras, metadados e definições de métricas.
- Um agente que detecta anomalias (reaproveitando o modelo da fase 2), investiga as causas com consultas e redige um relatório.
- O relatório só é enviado depois de aprovação humana.

**Critério de saída:** o agente tem limites claros (custo, iterações, permissões) e registra cada passo, e você sabe explicar por que escolheu um agente em vez de um workflow fixo (ou o contrário).

---

### Fase 6 · LLMOps: produção, avaliação e segurança (meses 10–11)

**Conteúdo:**
- Avaliação contínua: datasets de regressão, evals no CI, avaliação online (feedback de usuários, amostragem), testes A/B de prompts e de modelos.
- Observabilidade: tracing das chamadas (OpenTelemetry, Langfuse ou similar) e métricas de latência, custo, taxa de erro e qualidade.
- Segurança: OWASP Top 10 para aplicações com LLM, prompt injection direta e indireta, vazamento de dados, permissões de ferramentas, sandboxing e red teaming.
- Guardrails: validação de entrada e saída, detecção de dados pessoais (PII), moderação.
- Confiabilidade: retries, timeouts, fallback entre modelos e provedores, rate limits, cache semântico, filas.
- Custo: roteamento por complexidade, modelos menores, processamento em lote, caching. FinOps aplicado à IA.
- Deploy: Cloud Run, conceitos de Kubernetes, infraestrutura como código com Terraform, CI/CD com GitHub Actions e gestão de segredos.
- MLOps clássico: MLflow, registro de modelos, monitoramento de drift.
- Fine-tuning e modelos abertos auto-hospedados (vLLM, Ollama): quando compensam em relação a uma API.

**Recursos:**
- *Designing Machine Learning Systems* (Chip Huyen).
- *OWASP Top 10 for LLM Applications* (gratuito).
- Documentação do Langfuse e do OpenTelemetry; tutoriais de Terraform da HashiCorp.

**Prática:** levar os projetos 1 a 3 ao nível de produção, com evals no CI, tracing, dashboard de custo e qualidade, guardrails, deploy no GCP via Terraform e um relatório de red teaming do seu próprio sistema.

**Critério de saída:** se alguém alterar um prompt e piorar a qualidade, o CI bloqueia a mudança; você sabe quanto custa cada requisição e onde está a latência.

---

### Fase 7 · Arquitetura, nuvem e governança (mês 12)

**Conteúdo:**
- Fundamentos de arquitetura de software: características (escalabilidade, disponibilidade, segurança, custo), estilos (monolito, microsserviços, orientado a eventos) e trade-offs.
- System design: estude casos e pratique desenhando sistemas de IA. Exemplos: "um assistente para 10 mil atendentes", "um chatbot com dados sensíveis de RH".
- Documentação: modelo C4, ADRs (*Architecture Decision Records*) e diagramas.
- Frameworks de nuvem: Google Cloud Architecture Framework (perspectiva de IA e ML), AWS Well-Architected (*Generative AI Lens*), Azure Well-Architected para cargas de IA.
- Governança e IA responsável: EU AI Act (classificação de risco e obrigações), GDPR e DPIA, NIST AI RMF e ISO/IEC 42001 em nível conceitual. Na UE isso é exigência, não diferencial.
- Negócio: construir ou comprar (*build vs buy*), TCO, ROI, escolha de fornecedores, lock-in e como apresentar uma arquitetura à diretoria.

**Recursos:**
- *Fundamentals of Software Architecture* (Mark Richards e Neal Ford).
- *Designing Data-Intensive Applications* (Martin Kleppmann). Você vai se sentir em casa.
- *System Design Interview*, vol. 1 (Alex Xu), para treinar o raciocínio.
- Texto oficial e resumos do EU AI Act no site da Comissão Europeia.

**Projeto final (capstone):** um documento de arquitetura completo para um caso realista (por exemplo, um assistente analítico para uma rede de varejo), usando apenas dados fictícios ou públicos, com:
- contexto e requisitos;
- diagramas C4;
- ADRs das decisões principais: modelo, RAG ou fine-tuning, provedor, hospedagem;
- estratégia de avaliação;
- modelo de ameaças e segurança;
- estimativa de custo para 1x e 10x de usuários;
- avaliação de risco segundo o EU AI Act;
- plano de rollout.

Implemente um MVP reaproveitando os projetos anteriores.

**Certificação** (escolha uma; o GCP aproveita a experiência com BigQuery):
- Google Cloud **Professional Machine Learning Engineer** ou **Professional Cloud Architect**.
- Alternativas: Microsoft Azure AI Engineer Associate ou AWS Certified Machine Learning Engineer – Associate.
- Para decidir, veja quais nuvens aparecem nas vagas de AI Engineer da sua região-alvo.
- Confira nomes e conteúdos nos sites oficiais antes de estudar, porque as certificações de IA mudam com frequência.

**Critério de saída:** você defende cada decisão do documento diante de perguntas difíceis: "por que não fine-tuning?", "e se o provedor cair?", "quanto custa com 10x mais usuários?".

---

## 5. Trilha contínua (do mês 12 em diante)

- **Leve IA para o seu trabalho atual**, com aprovação da empresa e respeitando as políticas de dados: um assistente de KPIs, automação de relatórios com LLM, documentação automática de modelos de dados. Experiência em produção vale mais que qualquer certificado.
- **Acompanhe o campo** (1 h por semana): blogs de engenharia da Anthropic, da OpenAI e do Google e newsletters como *The Batch* e *Latent Space*. Papers só quando forem úteis para um problema concreto.
- **Publique:** um post no LinkedIn por projeto e um README bem escrito em cada repositório. Explicar decisões é metade do trabalho de um arquiteto.
- **Comunidade:** meetups de IA e dados na sua cidade ou região-alvo (procure no Meetup.com), úteis também para o networking da transição.

---

## 6. Rotina semanal sugerida (~10 h)

Pensada para quem estuda à noite e nos fins de semana.

| Quando | Duração | Atividade |
|---|---|---|
| 2 noites na semana | 1h30 cada | Teoria: livro, curso ou vídeo |
| 1 noite na semana | 1h | Exercícios ou revisão de código |
| Sábado ou domingo | 4h | Projeto da fase |
| Domingo | 1h | Diário de estudos: o que aprendi, onde travei, plano da próxima semana |
| 1x por mês | 1h | Revisar os critérios de saída e ajustar o plano |

**Regras:**
- Não avance de fase sem cumprir o critério de saída.
- Se uma fase atrasar mais de 2 semanas, reduza o escopo do projeto, nunca a base teórica.
- Com mais horas por semana, o plano encolhe: com 15 h, dá para fazer em 8 a 9 meses.

---

## 7. Marcos de carreira

| Quando | Marco |
|---|---|
| Mês 5 | Atualizar CV e LinkedIn para "Analytics Engineer · AI", com o projeto 1 em destaque |
| Mês 9 | Começar a se candidatar a vagas de AI Engineer, GenAI Engineer, Applied AI Engineer e Data & AI Engineer |
| Mês 12 | Portfólio completo + certificação |
| 1 a 3 anos | AI Engineer em produção, depois AI Architect, Solutions Architect (IA) ou Data & AI Architect |

---

## 8. Checklist de progresso

- [ ] Fase 0: ambiente pronto e repositório criado
- [ ] Fase 1: API FastAPI com testes, Docker e CI
- [ ] Fase 2: modelo de ML comparado com baseline e servido pela API
- [ ] Fase 3: Projeto 1 (text-to-SQL) com ≥80% de acerto no conjunto de teste
- [ ] Fase 4: Projeto 2 (RAG) com avaliação e dashboard de qualidade
- [ ] Fase 5: Projeto 3 (agente + servidor MCP) com aprovação humana
- [ ] Fase 6: projetos em produção, com evals no CI, tracing e deploy via Terraform
- [ ] Fase 7: documento de arquitetura, MVP e certificação
- [ ] Livro *AI Engineering* lido
- [ ] 4 posts publicados no LinkedIn (um por projeto)
- [ ] Primeiro projeto de IA no trabalho atual
